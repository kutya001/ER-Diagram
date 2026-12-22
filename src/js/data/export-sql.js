/* ================= SQL generator ================= */
function genSQL(o){
  const excl=(o.excl||'').split(',').map(s=>s.trim()).filter(Boolean).map(s=>"N'"+s.replace(/'/g,"''")+"'").join(', ')||"N'tSQLt'";
  const types=o.views?"'U','V'":"'U'";
  const sCTE=o.stats?`
part AS (
  SELECT object_id, SUM(rows) AS rws FROM sys.partitions WHERE index_id IN (0,1) GROUP BY object_id
),
size AS (
  SELECT p.object_id, SUM(a.total_pages)*8 AS kb
  FROM sys.partitions p JOIN sys.allocation_units a ON (a.type IN (1,3) AND a.container_id=p.hobt_id) OR (a.type=2 AND a.container_id=p.partition_id)
  WHERE p.index_id IN (0,1) GROUP BY p.object_id
),`:'';
  const sSel=o.stats?`\n    ISNULL(p.rws,0) AS [rows], ISNULL(z.kb,0) AS [kb],`:'';
  const sJoin=o.stats?`\n  LEFT JOIN part p ON p.object_id=o.object_id\n  LEFT JOIN size z ON z.object_id=o.object_id`:'';
  const uCTE=o.usage?`usg AS (
  SELECT u.object_id, MAX(v.x) AS lu FROM sys.dm_db_index_usage_stats u
  CROSS APPLY (VALUES(u.last_user_seek),(u.last_user_scan),(u.last_user_lookup),(u.last_user_update)) v(x)
  WHERE u.database_id=DB_ID() GROUP BY u.object_id
),
`:'';
  const uSel=o.usage?`\n    z2.lu AS [lu],`:'',uJoin=o.usage?`\n  LEFT JOIN usg z2 ON z2.object_id=o.object_id`:'';
  const depSql=o.deps?`,
JSON_QUERY((
  SELECT rs.name AS [s], rt.name AS [t], COUNT(DISTINCT d.referencing_id) AS [m],
    STUFF((SELECT TOP 12 ','+OBJECT_SCHEMA_NAME(d2.referencing_id)+'.'+OBJECT_NAME(d2.referencing_id)+' ('+RTRIM(o2.type)+')'
           FROM sys.sql_expression_dependencies d2 JOIN sys.objects o2 ON o2.object_id=d2.referencing_id
           WHERE d2.referenced_id=rt.object_id AND o2.type IN ('V','P','FN','IF','TF','TR')
           GROUP BY d2.referencing_id, o2.type FOR XML PATH('')),1,1,'') AS [n]
  FROM sys.sql_expression_dependencies d
  JOIN sys.objects ro ON ro.object_id=d.referencing_id AND ro.type IN ('V','P','FN','IF','TF','TR')
  JOIN sys.objects rt ON rt.object_id=d.referenced_id AND rt.type='U'
  JOIN sys.schemas rs ON rs.schema_id=rt.schema_id
  WHERE rt.is_ms_shipped=0
  GROUP BY rs.name, rt.name, rt.object_id
  FOR JSON PATH
)) AS [deps]`:'';
  const modSql=o.mods?`,
JSON_QUERY((
  /* процедуры, функции, триггеры, view: параметры, зависимости, текст (сжатый) */
  SELECT s.name AS [s], o.name AS [n], RTRIM(o.type) AS [y],
    CONVERT(VARCHAR(16), o.create_date, 120) AS [cr], CONVERT(VARCHAR(16), o.modify_date, 120) AS [md],
    CAST(ep.value AS NVARCHAR(1000)) AS [d],
    CASE WHEN m.object_id IS NOT NULL AND m.definition IS NULL THEN 1 END AS [enc],
    CASE WHEN o.type='TR' THEN OBJECT_SCHEMA_NAME(tr.parent_id)+N'.'+OBJECT_NAME(tr.parent_id) END AS [pt],
    CASE WHEN o.type='TR' THEN STUFF((SELECT ','+te.type_desc FROM sys.trigger_events te
         WHERE te.object_id=o.object_id FOR XML PATH('')),1,1,'') END AS [ev],
    CASE WHEN tr.is_instead_of_trigger=1 THEN 1 END AS [io],
    CASE WHEN tr.is_disabled=1 THEN 1 END AS [dis],
    LEN(m.definition) AS [ln],${o.defs?`
    COMPRESS(m.definition) AS [z],            /* gzip -> base64; распаковывается в браузере */`:''}
    JSON_QUERY((
      SELECT p.parameter_id AS [i], p.name AS [n], TYPE_NAME(p.user_type_id) AS [y],
        CASE WHEN p.max_length=-1 THEN -1
             WHEN TYPE_NAME(p.system_type_id) IN ('nchar','nvarchar') THEN p.max_length/2
             WHEN TYPE_NAME(p.system_type_id) IN ('char','varchar','binary','varbinary') THEN p.max_length END AS [len],
        CASE WHEN TYPE_NAME(p.system_type_id) IN ('decimal','numeric') THEN p.precision END AS [prec],
        CASE WHEN TYPE_NAME(p.system_type_id) IN ('decimal','numeric') THEN p.scale END AS [scale],
        CASE WHEN p.is_output=1 THEN 1 END AS [out],
        CASE WHEN p.is_readonly=1 THEN 1 END AS [ro]
      FROM sys.parameters p WHERE p.object_id=o.object_id
      ORDER BY p.parameter_id
      FOR JSON PATH
    )) AS [prm],
    STUFF((
      SELECT DISTINCT N'|'+ISNULL(d.referenced_database_name+N'.',N'')
           +COALESCE(OBJECT_SCHEMA_NAME(d.referenced_id),d.referenced_schema_name,N'?')+N'.'+d.referenced_entity_name
      FROM sys.sql_expression_dependencies d
      WHERE d.referencing_id=o.object_id AND d.referenced_class=1 AND d.referenced_entity_name IS NOT NULL
      FOR XML PATH(''),TYPE).value('.','NVARCHAR(MAX)'),1,1,N'') AS [r]
  FROM sys.objects o
  JOIN sys.schemas s ON s.schema_id=o.schema_id
  LEFT JOIN sys.sql_modules m ON m.object_id=o.object_id
  LEFT JOIN sys.triggers tr ON tr.object_id=o.object_id
  LEFT JOIN sys.extended_properties ep ON ep.class=1 AND ep.major_id=o.object_id
       AND ep.minor_id=0 AND ep.name=N'MS_Description'
  WHERE o.type IN ('P','PC','FN','FS','IF','TF','FT','TR','V') AND o.is_ms_shipped=0
    AND s.name NOT IN (${excl})
  ORDER BY s.name, o.name
  FOR JSON PATH
)) AS [mods]`:'';
  return `/* ================================================================
   ERD Studio - сбор метаданных SQL Server (формат v2, read-only)
   ВАЖНО: в SSMS включите вывод в файл:
          Query -> Results To -> File  (Ctrl+Shift+F)
   Затем выполните запрос, сохраните результат как .json
   и загрузите его в ERD Studio.  Размер ~1-3 КБ на таблицу.
   ================================================================ */
SET NOCOUNT ON;
SET TRANSACTION ISOLATION LEVEL READ UNCOMMITTED;

DECLARE @db NVARCHAR(128) = DB_NAME();

;WITH${sCTE}
${uCTE}pkc AS (
  SELECT ic.object_id, ic.column_id
  FROM sys.indexes i
  JOIN sys.index_columns ic ON ic.object_id=i.object_id AND ic.index_id=i.index_id
  WHERE i.is_primary_key=1
),
uqc AS (
  SELECT ic.object_id, ic.column_id
  FROM sys.indexes i
  JOIN sys.index_columns ic ON ic.object_id=i.object_id AND ic.index_id=i.index_id
  WHERE i.is_unique=1 AND i.is_primary_key=0 AND i.has_filter=0 AND ic.is_included_column=0
    AND 1=(SELECT COUNT(*) FROM sys.index_columns k WHERE k.object_id=i.object_id AND k.index_id=i.index_id AND k.is_included_column=0)
)
SELECT JSON_QUERY((
  SELECT CAST(SERVERPROPERTY('ServerName') AS NVARCHAR(128)) AS [server],
         @db AS [db], GETDATE() AS [generated], 2 AS [format]
  FOR JSON PATH, WITHOUT_ARRAY_WRAPPER
)) AS [meta],
JSON_QUERY((
  SELECT s.name AS [n] FROM sys.schemas s
  WHERE EXISTS(SELECT 1 FROM sys.objects o WHERE o.schema_id=s.schema_id
               AND o.type IN (${types}) AND o.is_ms_shipped=0)
  FOR JSON PATH
)) AS [schemas],
JSON_QUERY((
  SELECT
    s.name AS [s], o.name AS [t], o.type AS [y],${sSel}${uSel}
    (SELECT COUNT(*) FROM sys.indexes ix WHERE ix.object_id=o.object_id AND ix.index_id>0) AS [ixc],
    CAST(ep.value AS NVARCHAR(1000)) AS [d],
    JSON_QUERY((
      SELECT c.column_id AS [i], c.name AS [n], TYPE_NAME(c.user_type_id) AS [y],
        CASE WHEN c.is_nullable=1 THEN 1 END AS [nul],
        CASE WHEN c.is_identity=1 THEN 1 END AS [idn],
        CASE WHEN c.max_length>0 AND TYPE_NAME(c.system_type_id) IN ('nchar','nvarchar') THEN c.max_length/2 ELSE c.max_length END AS [len],
        c.precision AS [prec], c.scale AS [scale],
        CASE WHEN k.column_id IS NOT NULL THEN 1 END AS [pk],
        CASE WHEN u.column_id IS NOT NULL THEN 1 END AS [uq],
        dc.definition AS [def],
        CAST(cep.value AS NVARCHAR(1000)) AS [d]
      FROM sys.columns c
      LEFT JOIN pkc k ON k.object_id=c.object_id AND k.column_id=c.column_id
      LEFT JOIN uqc u ON u.object_id=c.object_id AND u.column_id=c.column_id
      LEFT JOIN sys.default_constraints dc ON dc.object_id=c.default_object_id
      LEFT JOIN sys.extended_properties cep ON cep.class=1 AND cep.major_id=c.object_id
           AND cep.minor_id=c.column_id AND cep.name=N'MS_Description'
      WHERE c.object_id=o.object_id
      ORDER BY c.column_id
      FOR JSON PATH
    )) AS [cols]
  FROM sys.objects o
  JOIN sys.schemas s ON s.schema_id=o.schema_id${sJoin}${uJoin}
  LEFT JOIN sys.extended_properties ep ON ep.class=1 AND ep.major_id=o.object_id
       AND ep.minor_id=0 AND ep.name=N'MS_Description'
  WHERE o.type IN (${types}) AND o.is_ms_shipped=0
    AND s.name NOT IN (${excl})            /* <-- схемы-исключения */
    /* ИЛИ раскомментируйте для белого списка:
       AND s.name IN (N'dbo', N'sales')    */
  ORDER BY s.name, o.name
  FOR JSON PATH
)) AS [tables],
JSON_QUERY((
  SELECT fk.name AS [name],
    ps.name AS [ps], pt.name AS [pt], pc.name AS [pc],
    cs.name AS [cs], ct.name AS [ct], cc.name AS [cc],
    CASE WHEN fk.is_disabled=1 THEN 1 END AS [dis],
    fk.delete_referential_action_desc AS [del],
    fk.update_referential_action_desc AS [upd]
  FROM sys.foreign_keys fk
  JOIN sys.foreign_key_columns m ON m.constraint_object_id=fk.object_id
  JOIN sys.tables pt ON pt.object_id=m.referenced_object_id
  JOIN sys.schemas ps ON ps.schema_id=pt.schema_id
  JOIN sys.tables ct ON ct.object_id=m.parent_object_id
  JOIN sys.schemas cs ON cs.schema_id=ct.schema_id
  JOIN sys.columns pc ON pc.object_id=m.referenced_object_id AND pc.column_id=m.referenced_column_id
  JOIN sys.columns cc ON cc.object_id=m.parent_object_id AND cc.column_id=m.parent_column_id
  FOR JSON PATH
)) AS [fks],
JSON_QUERY((
  SELECT OBJECT_SCHEMA_NAME(i.object_id) AS [s], OBJECT_NAME(i.object_id) AS [t],
         i.name AS [n], i.type_desc AS [k],
         CASE WHEN i.is_unique=1 THEN 1 ELSE 0 END AS [u],
         CASE WHEN i.is_primary_key=1 THEN 1 END AS [pk],
         CASE WHEN i.has_filter=1 THEN 1 END AS [flt],
         STUFF((SELECT ','+c.name FROM sys.index_columns ic
                JOIN sys.columns c ON c.object_id=ic.object_id AND c.column_id=ic.column_id
                WHERE ic.object_id=i.object_id AND ic.index_id=i.index_id AND ic.key_ordinal>0
                ORDER BY ic.key_ordinal FOR XML PATH('')),1,1,'') AS [cols]
  FROM sys.indexes i
  WHERE i.index_id>0 AND i.is_hypothetical=0 AND i.is_disabled=0
    AND OBJECTPROPERTY(i.object_id,'IsMsShipped')=0
  FOR JSON PATH
)) AS [idx]${depSql}${modSql}
FOR JSON PATH, WITHOUT_ARRAY_WRAPPER;`;
}

