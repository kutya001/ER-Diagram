/* ================= SQL-РЕДАКТОР ================= */
const SE={tabs:[],act:0,seq:1,loaded:false,ix:null,ana:null,acOn:false,acL:[],acSel:0,acFrom:0,acTo:0,acMode:'',prog:false,dragOwn:false,cw:7.8,ctx:null,
  find:{on:false,hits:[],cur:-1,len:0},hov:-1,obj:null,rt:'obj',exp:new Set(),schOpen:new Set(),saveT:0,raw:null,lines:1,ls:[0],curLine:0,gN:-1,gC:-1,obRows:[],obVL:null,closeArm:-1,wsC:new Map()};
const edTa=$('#edTa'),edHl=$('#edHl'),edGut=$('#edGut'),edScroll=$('#edScroll'),edAcEl=$('#edAc');
const ED_LH=20,ED_PT=10,ED_PL=14,ED_IND='    ';
const edIsOpen=()=>$('#edDlg').classList.contains('on');
const ED_WORD=/[\p{L}\p{N}_@#$]/u;
const ED_KW=new Set([...SQL_KW2,...[...QB_RES].map(x=>x.toUpperCase()),'TIES','ROLLUP','CUBE','MAXDOP','RETURNS','INSTEAD','CATCH','TRY','THROW','NOLOCK','READPAST','UPDLOCK','ROWLOCK','HOLDLOCK','TABLOCK','LOOP','HASH','CONCAT_NULL_YIELDS_NULL','ANSI_NULLS','QUOTED_IDENTIFIER','XACT_ABORT','NOCOUNT','IMPLICIT_TRANSACTIONS','DEADLOCK_PRIORITY','LOCK_TIMEOUT','FORMAT']);
/* ключевые слова, которые форматтер переводит в верхний регистр (без «мягких» слов, похожих на имена колонок) */
const ED_KWU=new Set([...[...QB_RES].map(x=>x.toUpperCase()),'TRY','CATCH','THROW','NOLOCK','READPAST','UPDLOCK','ROWLOCK','APPLY','NOCOUNT','XACT_ABORT','RETURNS','READONLY','MATCHED','RECOMPILE','INSTEAD','PARTITION','OFFSET','ROWS','ONLY','TIES','ROLLUP','OUTPUT','USING','AFTER']);
const ED_FNS={COUNT:['COUNT(*) / COUNT(expr)','число строк / непустых значений'],COUNT_BIG:['COUNT_BIG(*)','число строк (bigint)'],SUM:['SUM(expr)','сумма'],AVG:['AVG(expr)','среднее'],MIN:['MIN(expr)','минимум'],MAX:['MAX(expr)','максимум'],
  ISNULL:['ISNULL(expr, замена)','замена NULL'],COALESCE:['COALESCE(a, b, …)','первое не-NULL значение'],NULLIF:['NULLIF(a, b)','NULL, если a = b'],IIF:['IIF(условие, да, нет)','условие в одну строку'],CHOOSE:['CHOOSE(i, a, b, …)','значение по индексу'],
  CAST:['CAST(expr AS тип)','приведение типа'],CONVERT:['CONVERT(тип, expr [, стиль])','приведение типа со стилем (даты: 104 — дд.мм.гггг, 120 — ISO)'],TRY_CAST:['TRY_CAST(expr AS тип)','приведение без ошибки (NULL при неудаче)'],TRY_CONVERT:['TRY_CONVERT(тип, expr)','приведение без ошибки'],
  GETDATE:['GETDATE()','текущие дата и время'],SYSDATETIME:['SYSDATETIME()','текущие дата и время (datetime2)'],GETUTCDATE:['GETUTCDATE()','текущее время UTC'],DATEADD:['DATEADD(day, n, дата)','прибавить интервал'],DATEDIFF:['DATEDIFF(day, начало, конец)','разница дат'],
  DATEPART:['DATEPART(month, дата)','часть даты числом'],DATENAME:['DATENAME(month, дата)','часть даты строкой'],EOMONTH:['EOMONTH(дата)','последний день месяца'],DATEFROMPARTS:['DATEFROMPARTS(г, м, д)','дата из частей'],YEAR:['YEAR(дата)','год'],MONTH:['MONTH(дата)','месяц'],DAY:['DAY(дата)','день'],
  FORMAT:['FORMAT(значение, \'dd.MM.yyyy\')','форматирование (медленно на больших объёмах)'],LEN:['LEN(строка)','длина без хвостовых пробелов'],DATALENGTH:['DATALENGTH(expr)','размер в байтах'],LEFT:['LEFT(строка, n)','n символов слева'],RIGHT:['RIGHT(строка, n)','n символов справа'],
  SUBSTRING:['SUBSTRING(строка, start, len)','подстрока'],CHARINDEX:['CHARINDEX(что, где)','позиция подстроки'],PATINDEX:['PATINDEX(\'%шаблон%\', где)','позиция по шаблону'],REPLACE:['REPLACE(строка, что, на_что)','замена'],
  LTRIM:['LTRIM(строка)','убрать пробелы слева'],RTRIM:['RTRIM(строка)','убрать пробелы справа'],TRIM:['TRIM(строка)','убрать пробелы'],UPPER:['UPPER(строка)','верхний регистр'],LOWER:['LOWER(строка)','нижний регистр'],
  CONCAT:['CONCAT(a, b, …)','склейка строк (NULL → пусто)'],CONCAT_WS:['CONCAT_WS(разд, a, b, …)','склейка через разделитель'],STRING_AGG:['STRING_AGG(expr, \', \')','склейка значений группы'],STRING_SPLIT:['STRING_SPLIT(строка, \',\')','разбить строку в таблицу'],
  STUFF:['STUFF(строка, start, len, вставка)','вставка/удаление'],REPLICATE:['REPLICATE(строка, n)','повтор строки'],ROW_NUMBER:['ROW_NUMBER() OVER (ORDER BY …)','номер строки'],RANK:['RANK() OVER (ORDER BY …)','ранг с пропусками'],DENSE_RANK:['DENSE_RANK() OVER (ORDER BY …)','ранг без пропусков'],
  NTILE:['NTILE(n) OVER (ORDER BY …)','разбиение на n групп'],LAG:['LAG(expr, 1) OVER (ORDER BY …)','значение из предыдущей строки'],LEAD:['LEAD(expr, 1) OVER (ORDER BY …)','значение из следующей строки'],
  FIRST_VALUE:['FIRST_VALUE(expr) OVER (…)','первое значение окна'],LAST_VALUE:['LAST_VALUE(expr) OVER (…)','последнее значение окна'],ABS:['ABS(x)','модуль'],ROUND:['ROUND(x, знаков)','округление'],CEILING:['CEILING(x)','вверх'],FLOOR:['FLOOR(x)','вниз'],
  NEWID:['NEWID()','новый GUID'],SCOPE_IDENTITY:['SCOPE_IDENTITY()','последний IDENTITY в области'],OBJECT_ID:['OBJECT_ID(\'schema.name\')','id объекта'],DB_NAME:['DB_NAME()','имя базы'],
  JSON_VALUE:['JSON_VALUE(json, \'$.path\')','скаляр из JSON'],JSON_QUERY:['JSON_QUERY(json, \'$.path\')','объект/массив из JSON'],OPENJSON:['OPENJSON(json)','JSON в строки'],ISJSON:['ISJSON(строка)','это JSON?'],
  ERROR_MESSAGE:['ERROR_MESSAGE()','текст ошибки в CATCH'],ERROR_NUMBER:['ERROR_NUMBER()','номер ошибки в CATCH'],ISNUMERIC:['ISNUMERIC(expr)','похоже на число?'],EXISTS:['EXISTS (SELECT 1 …)','есть ли строки']};
const ED_KWFN=new Set(['CONVERT','COALESCE','LEFT','RIGHT','NULLIF','TRY_CONVERT','CONTAINS','FREETEXT','CONTAINSTABLE','FREETEXTTABLE','OPENQUERY','OPENROWSET','OPENJSON','FORMAT']);
const ED_SNIP=[
  ['sel','SELECT TOP (100) *\nFROM \u0001','SELECT TOP 100 … FROM'],['selw','SELECT *\nFROM \u0001\nWHERE ','SELECT … WHERE'],['cnt','SELECT COUNT(*)\nFROM \u0001','COUNT(*)'],
  ['grp','SELECT \u0001, COUNT(*) AS cnt\nFROM \nGROUP BY \nORDER BY cnt DESC','группировка с подсчётом'],['dup','SELECT \u0001, COUNT(*) AS cnt\nFROM \nGROUP BY \nHAVING COUNT(*) > 1','поиск дублей'],
  ['ins','INSERT INTO \u0001 ()\nVALUES ()','INSERT … VALUES'],['upd','UPDATE \u0001\nSET \nWHERE ','UPDATE … WHERE'],['del','DELETE FROM \u0001\nWHERE ','DELETE … WHERE'],
  ['cte','WITH cte AS (\n    SELECT \u0001\n)\nSELECT *\nFROM cte;','общее табличное выражение'],['tmp','IF OBJECT_ID(\'tempdb..#tmp\') IS NOT NULL DROP TABLE #tmp;\nSELECT \u0001\nINTO #tmp\nFROM ','временная таблица'],
  ['tran','BEGIN TRAN;\n\u0001\n-- COMMIT;\nROLLBACK;','транзакция с откатом'],['try','BEGIN TRY\n    \u0001\nEND TRY\nBEGIN CATCH\n    SELECT ERROR_NUMBER() AS ErrNo, ERROR_MESSAGE() AS ErrMsg;\nEND CATCH','обработка ошибок'],
  ['exists','EXISTS (SELECT 1 FROM \u0001 WHERE )','EXISTS (подзапрос)'],['rn','ROW_NUMBER() OVER (PARTITION BY \u0001 ORDER BY )','нумерация в группе'],['case','CASE WHEN \u0001 THEN  ELSE  END','CASE'],
  ['decl','DECLARE @\u0001 int;','переменная'],['page','ORDER BY \u0001\nOFFSET 0 ROWS FETCH NEXT 50 ROWS ONLY','постраничная выборка'],['top1','SELECT TOP (1) *\nFROM \u0001\nORDER BY  DESC','последняя запись']];
const ED_KC={tbl:['TBL','#e0452c'],col:['COL','#0f8b8d'],join:['JOIN','#2a9d4e'],on:['ON','#2a9d4e'],kw:['KW','#5b6b7b'],fn:['FN','#7a4fd0'],snip:['⚡','#d97a12'],proc:['PROC','#3f6fd8'],view:['VIEW','#0f8b8d'],
  tvf:['TVF','#9a5bd6'],sfn:['FN','#9a5bd6'],alias:['AS','#c8316e'],var:['@','#c8316e'],sch:['SCH','#46586a'],cte:['CTE','#a8651a'],star:['*','#5b6b7b']};
const ED_WELCOME='-- SQL-редактор ERD Studio\n-- Ctrl+Space — подсказки. После FROM / JOIN — таблицы (по имени или описанию),\n--   после JOIN — готовые соединения по внешним ключам, после «псевдоним.» — колонки.\n-- sel + Tab — шаблон SELECT · Ctrl+Shift+F — формат · Ctrl+/ — комментарий · Ctrl+F — поиск\n\n';

/* ---------- индекс имён ---------- */
function edIx(){const nodes=S.nodes||[],mods=S.mods||[],v=(S.dbVer||0)+':'+nodes.length+':'+mods.length;if(SE.ix&&SE.ix.v===v)return SE.ix;
  const byName=new Map(),byKey=new Map(),sch=new Map(),mByName=new Map(),mByKey=new Map();
  for(const n of nodes){const k=normS(n.t);(byName.get(k)||byName.set(k,[]).get(k)).push(n);byKey.set(normS(n.key),n);const s=normS(n.s);if(!sch.has(s))sch.set(s,n.s)}
  for(const m of mods){if(m.node>=0)continue;const k=normS(m.n);(mByName.get(k)||mByName.set(k,[]).get(k)).push(m);mByKey.set(normS(m.key),m);const s=normS(m.s);if(!sch.has(s))sch.set(s,m.s)}
  SE.wsC.clear();return SE.ix={v,byName,byKey,sch,mByName,mByKey}}
const edPick=a=>!a||!a.length?null:a.length===1?a[0]:(a.find(x=>x.s==='dbo')||a[0]);
function edResolve(parts){const X=edIx();parts=parts.filter(p=>p!=null);if(!parts.length)return null;const nm=normS(parts[parts.length-1]);
  if(parts.length>=2){const k=normS(parts[parts.length-2])+'.'+nm;if(!parts[parts.length-2]){const n=edPick(X.byName.get(nm));return n?{n}:null}
    const n=X.byKey.get(k);if(n)return {n};const m=X.mByKey.get(k);if(m)return {m};return null}
  const n=edPick(X.byName.get(nm));if(n)return {n};const m=edPick(X.mByName.get(nm));if(m)return {m};return null}
const edColOf=(n,name)=>{if(!n._edCM){n._edCM=new Map();for(const c of n.cols){const l=normS(c.n);if(!n._edCM.has(l))n._edCM.set(l,c)}}return n._edCM.get(normS(name))||null};
const edQN=n=>qbQ(n.s)+'.'+qbQ(n.t);

