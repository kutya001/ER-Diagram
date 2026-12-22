/* ================= значения условий → литералы T-SQL ================= */
/* типы, где вместе с датой хранится время: «31 января» для них — это весь день */
const QB_DTIME=/^(datetime|smalldatetime|datetime2|datetimeoffset)$/i;
/* 2026-01-31, 31.01.2026, 20260131, можно со временем → {y,m,d,t}; иначе null */
function qbDate(v){
  const m=/^(?:(\d{4})-(\d{1,2})-(\d{1,2})|(\d{1,2})[.\/](\d{1,2})[.\/](\d{4})|(\d{4})(\d{2})(\d{2}))(?:[T\s]+(\d{1,2}):(\d{2})(?::(\d{2})(\.\d{1,7})?)?)?$/i.exec(String(v).trim());if(!m)return null;
  const y=+(m[1]||m[6]||m[7]),mo=+(m[2]||m[5]||m[8]),d=+(m[3]||m[4]||m[9]),t=new Date(Date.UTC(y,mo-1,d));
  if(y<1753||t.getUTCMonth()!==mo-1||t.getUTCDate()!==d||+(m[10]||0)>23||+(m[11]||0)>59||+(m[12]||0)>59)return null;
  const p=n=>String(n).padStart(2,'0');return {y,m:mo,d,t:m[10]==null?'':p(m[10])+':'+m[11]+':'+(m[12]||'00')+(m[13]||'')}}
/* для datetime и smalldatetime 'ГГГГ-ММ-ДД' читается по-разному в зависимости от языка входа, поэтому ГГГГММДД */
function qbDateLit(col,D,addDays){
  const t=new Date(Date.UTC(D.y,D.m-1,D.d+(addDays||0))),p=n=>String(n).padStart(2,'0'),y=t.getUTCFullYear(),m=p(t.getUTCMonth()+1),d=p(t.getUTCDate());
  if(D.t)return `'${y}-${m}-${d}T${/^(datetime|smalldatetime)$/i.test(col.y||'')?D.t.replace(/(\.\d{3})\d+$/,'$1'):D.t}'`;
  return /^(datetime|smalldatetime)$/i.test(col.y||'')?`'${y}${m}${d}'`:`'${y}-${m}-${d}'`}
const QB_NUM=/^[-+]?(\d+([.,]\d*)?|[.,]\d+)(e[-+]?\d+)?$/i;
const qbNum=v=>v.replace(/[\s\u00a0\u202f](?=\d{3}(\D|$))/g,'').replace(',','.');
const qbIsNum=col=>['int','dec','float'].includes(typeCat(col.y));
/* функции, которые в условии по текстовому полю пишут без кавычек; остальное вида «Visa (Gold)» — обычный текст */
const QB_STRF=new Set(['SUSER_SNAME','SUSER_NAME','USER_NAME','HOST_NAME','APP_NAME','ORIGINAL_LOGIN','CHAR','NCHAR','STR','SPACE','REVERSE','QUOTENAME','SESSION_CONTEXT']);
const qbIsVar=v=>/^@{1,2}[\p{L}_][\p{L}\p{N}_]*$/u.test(v),qbIsQuoted=v=>/^N?'(?:[^']|'')*'$/i.test(v);
function qbIsCode(col,v){
  if(qbIsNum(col)||typeCat(col.y)==='dt')return /^[A-Za-z_@][\w.@]*\s*\(.*\)(\s*[-+*\/]\s*[\w.@() ,']+)?$/s.test(v);
  const f=/^([A-Za-z_]\w*)\(.*\)$/s.exec(v);return !!f&&(f[1].toUpperCase() in ED_FNS||QB_STRF.has(f[1].toUpperCase()))}
function qbLit(col,v,forceStr){
  const cat=typeCat(col.y);
  if(!forceStr){
    if(/^NULL$/i.test(v))return 'NULL';
    if(qbIsVar(v)||qbIsQuoted(v)||qbIsCode(col,v))return v;
    if((col.y||'').toLowerCase()==='bit'){if(/^(true|1|да)$/i.test(v))return '1';if(/^(false|0|нет)$/i.test(v))return '0'}
    if(qbIsNum(col)&&QB_NUM.test(qbNum(v)))return qbNum(v);
    if(col.y==='?'&&/^[-+]?\d+(\.\d+)?$/.test(v))return v;
    if(cat==='dt'){const d=qbDate(v);if(d)return qbDateLit(col,d)}}
  /* N нужен полям nvarchar, а при неизвестном типе — любому тексту не из ASCII: иначе кириллица может стать «????» */
  const u=/^(nchar|nvarchar|ntext|sysname|xml)$/i.test(col.y||'')||(cat==='other'&&/[^\x00-\x7f]/.test(v));
  return (u?'N':'')+"'"+v.replace(/'/g,"''")+"'"}
/* список для IN: запятая внутри кавычек не делит значение */
function qbSplit(v){const out=[];let i=0;const L=v.length;
  while(i<L){while(i<L&&/[\s,;]/.test(v[i]))i++;if(i>=L)break;
    const q=/^N?'(?:[^']|'')*'(?=\s*([,;\n]|$))/i.exec(v.slice(i));
    if(q){out.push(q[0]);i+=q[0].length;continue}
    let j=i;while(j<L&&!/[,;\n]/.test(v[j]))j++;out.push(v.slice(i,j).trim());i=j}
  return out.filter(Boolean)}
/* шаблон LIKE: %, _ и [ в тексте пользователя — обычные символы */
function qbLike(col,v,pre,post){if(qbIsVar(v))return (pre?"'%' + ":'')+v+(post?" + '%'":'');
  return qbLit(col,(pre?'%':'')+v.replace(/[[%_]/g,'[$&]')+(post?'%':''),true)}
/* даты у полей со временем: границы — целые сутки, без CAST по столбцу, чтобы работал индекс. undefined — правило не подошло */
function qbDateCond(x,col,w,lit,inOr){
  if(!QB_DTIME.test(col.y||''))return undefined;
  const v=(w.v||'').trim(),a=qbDate(v),and=(p,q)=>inOr?`(${p} AND ${q})`:`${p} AND ${q}`,L=(d,n)=>qbDateLit(col,d,n);
  if(w.op==='BETWEEN'){const b=qbDate((w.v2||'').trim());return v&&b&&!b.t?and(x+' >= '+lit(v),x+' < '+L(b,1)):undefined}
  if(w.op==='IN'||w.op==='NOT IN'){const D=qbSplit(v).map(qbDate);return D.length&&D.every(d=>d&&!d.t)?`CAST(${x} AS date) ${w.op} (${D.map(d=>L(d)).join(', ')})`:undefined}
  if(!a||a.t)return undefined;
  switch(w.op){
    case '=':return and(x+' >= '+L(a),x+' < '+L(a,1));
    case '<>':return `(${x} < ${L(a)} OR ${x} >= ${L(a,1)})`;
    case '>':return x+' >= '+L(a,1);
    case '<=':return x+' < '+L(a,1)}
  return undefined}
/* подходит ли введённое значение типу поля; '' — да */
function qbValMsg(col,w,D){
  if(!w||['IS NULL','IS NOT NULL','EMPTY','PRESET','CONTAINS','STARTS','ENDS','LIKE','NOT LIKE'].includes(w.op))return '';
  const cat=typeCat(col.y),num=qbIsNum(col)&&(col.y||'').toLowerCase()!=='bit',dt=cat==='dt'&&!/^time$/i.test(col.y);if(!num&&!dt)return '';
  const one=s=>{s=String(s||'').trim();if(!s||/^NULL$/i.test(s)||qbIsVar(s)||qbIsQuoted(s)||qbIsCode(col,s)||(D&&qbRefVal(s,D)))return '';
    if(num)return QB_NUM.test(qbNum(s))?(cat==='int'&&/[.,]/.test(s)?'«'+s+'» — не целое число':''):'«'+s+'» — не число';
    return qbDate(s)?'':'«'+s+'» — не дата (нужно 2026-01-31 или 31.01.2026)'};
  for(const s of w.op==='IN'||w.op==='NOT IN'?qbSplit(w.v||''):w.op==='BETWEEN'?[w.v,w.v2]:[w.v]){const m=one(s);if(m)return m}
  return ''}
