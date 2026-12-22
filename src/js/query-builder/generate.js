/* --- вывод производных данных --- */
const qbWords=s=>s.replace(/(\p{Ll}|\d)(\p{Lu})/gu,'$1_$2').split(/[^\p{L}\p{N}]+/u).filter(Boolean);
function qbAlias(n,k,used){
  let base;
  if(QB.o.alias==='t')base='t'+k;
  else if(QB.o.alias==='full')base=n.t.replace(/[^\p{L}\p{N}_]/gu,'_');
  else{const w=qbWords(n.t);base=w.length>1?w.map(x=>x[0]).join('').toLowerCase():(w[0]||'t').slice(0,3).toLowerCase();if(!/^[\p{L}_]/u.test(base))base='t'+base}
  if(QB_RES.has(base.toLowerCase())||QB_ALIAS_BAD.has(base.toLowerCase()))base+='_';
  let a=base,c=2;while(used.has(a))a=base+(c++);return a}
function qbDerive(){
  const D={byId:new Map(),list:[],al:new Map()},used=new Set(),AL=new Map();
  for(const t of QB.tabs)if(t.alias&&!used.has(t.alias)&&/^[\p{L}_][\p{L}\p{N}_]*$/u.test(t.alias)){used.add(t.alias);AL.set(t.id,t.alias)}
  for(const t of (QB.o.alias==='t'?QB.tabs:[...QB.tabs].sort((x,y)=>x.id-y.id)))if(!AL.has(t.id)){const a=qbAlias(S.nodes[t.i],QB.tabs.indexOf(t),used);used.add(a);AL.set(t.id,a)}
  QB.tabs.forEach((t,k)=>{
    const n=S.nodes[t.i],a=AL.get(t.id);
    const it={t,n,a,j:null,card:'',k,eff:'INNER'};
    if(t.from!=null){
      const f=D.byId.get(t.from),opts=qbJoinOpts(f.n.i,n.i);
      if(t.on&&t.on.length)opts.unshift({id:'on',name:'по полю',dir:qbUniq(n,t.on.map(p=>p[1]))?'up':'down',virt:true,manual:true,pairs:t.on});
      const opt=opts.find(o=>o.id===t.fk)||opts[0]||null;
      if(opt){const ac=opt.pairs.map(p=>p[0]),bc=opt.pairs.map(p=>p[1]);
        it.card=opt.dir==='up'?(qbUniq(f.n,ac)?'1:1':'N:1'):(qbUniq(n,bc)?'1:1':'1:N')}
      it.j={from:f,opts,opt,type:t.type||'INNER'};
      it.eff=(f.eff==='LEFT'||t.type==='LEFT'||t.type==='FULL')?'LEFT':'INNER';
    }
    D.byId.set(t.id,it);D.list.push(it);D.al.set(a,it)});
  return D}
function qbEst(D){if(!D.list.length)return 0;let e=D.list[0].n.rows||0;
  for(const it of D.list)if(it.card==='1:N'){const ra=Math.max(1,it.j.from.n.rows||0),rb=it.n.rows||0;e*=Math.max(1,rb/ra)}
  return Math.round(e)}
const QB_OPS=[['=','равно'],['<>','не равно'],['>','больше'],['>=','больше или равно'],['<','меньше'],['<=','меньше или равно'],['BETWEEN','между'],['PRESET','за период'],
  ['CONTAINS','содержит'],['STARTS','начинается с'],['ENDS','заканчивается на'],['LIKE','по шаблону LIKE'],['NOT LIKE','не по шаблону'],['IN','в списке'],['NOT IN','не в списке'],
  ['IS NULL','пусто (NULL)'],['IS NOT NULL','не пусто (NOT NULL)'],['EMPTY','пустая строка или NULL']];
const QB_PRE=[['today','сегодня'],['yest','вчера'],['d7','последние 7 дней'],['d30','последние 30 дней'],['d90','последние 90 дней'],['mon','этот месяц'],['pmon','прошлый месяц'],['year','этот год'],['pyear','прошлый год']];
function qbPreset(k){const T='CAST(GETDATE() AS date)',M='DATEFROMPARTS(YEAR(GETDATE()), MONTH(GETDATE()), 1)';
  switch(k){case 'yest':return [`DATEADD(day, -1, ${T})`,T];case 'd7':case 'd30':case 'd90':return [`DATEADD(day, -${k.slice(1)}, ${T})`,`DATEADD(day, 1, ${T})`];
    case 'mon':return [M,`DATEADD(month, 1, ${M})`];case 'pmon':return [`DATEADD(month, -1, ${M})`,M];
    case 'year':return ['DATEFROMPARTS(YEAR(GETDATE()), 1, 1)','DATEFROMPARTS(YEAR(GETDATE()) + 1, 1, 1)'];case 'pyear':return ['DATEFROMPARTS(YEAR(GETDATE()) - 1, 1, 1)','DATEFROMPARTS(YEAR(GETDATE()), 1, 1)'];
    default:return [T,`DATEADD(day, 1, ${T})`]}}
/* операции, уместные для типа столбца */
function qbOpsFor(col){const cat=col?typeCat(col.y):'other',bit=col&&(col.y||'').toLowerCase()==='bit';
  return QB_OPS.filter(([op])=>{if(bit)return ['=','<>','IS NULL','IS NOT NULL'].includes(op);
    if(op==='PRESET')return cat==='dt';if(['CONTAINS','STARTS','ENDS','LIKE','NOT LIKE','EMPTY'].includes(op))return cat==='str'||cat==='other';
    if(['>','>=','<','<=','BETWEEN'].includes(op))return cat!=='guid'&&cat!=='bin';return true})}
/* значение-ссылка на поле другой таблицы: alias.col */
function qbRefVal(v,D){const m=/^([\p{L}_][\p{L}\p{N}_]*)\.(\[[^\]]+\]|[\p{L}_][\p{L}\p{N}_]*)$/u.exec(v);if(!m||!D||!D.al)return null;const it=D.al.get(m[1]);if(!it)return null;
  const col=edColOf(it.n,m[2].replace(/^\[|\]$/g,''));return col?it.a+'.'+qbQ(col.n):null}
function qbCondX(x,col,w,D,inOr){
  const v=(w.v||'').trim(),lit=s=>qbRefVal(s,D)||qbLit(col,s),day=qbDateCond(x,col,w,lit,inOr);if(day!==undefined)return day;
  switch(w.op){
    case 'IS NULL':case 'IS NOT NULL':return x+' '+w.op;
    case 'EMPTY':return '('+x+" IS NULL OR "+x+" = '')";
    case 'PRESET':{const [a,b]=qbPreset(v||'today'),s=x+' >= '+a+' AND '+x+' < '+b;return inOr?'('+s+')':s}
    case 'IN':case 'NOT IN':{const no=w.op==='NOT IN',p=qbSplit(v).map(lit),nn=p.filter(s=>s!=='NULL'),nul=x+(no?' IS NOT NULL':' IS NULL');if(!p.length)return null;if(!nn.length)return nul;
      const s=x+' '+w.op+' ('+nn.join(', ')+')';return nn.length===p.length?s:'('+s+(no?' AND ':' OR ')+nul+')'}/* NULL внутри NOT IN обнулил бы весь результат */
    case 'BETWEEN':{const v2=(w.v2||'').trim();return v&&v2?x+' BETWEEN '+lit(v)+' AND '+lit(v2):null}
    case 'CONTAINS':return v?x+' LIKE '+qbLike(col,v,true,true):null;
    case 'STARTS':return v?x+' LIKE '+qbLike(col,v,false,true):null;
    case 'ENDS':return v?x+' LIKE '+qbLike(col,v,true,false):null;
    default:{if(!v)return null;const s=lit(v);return s==='NULL'&&(w.op==='='||w.op==='<>')?x+(w.op==='='?' IS NULL':' IS NOT NULL'):x+' '+w.op+' '+s}}}
function qbCond(w,D,inOr){const it=D.byId.get(w.t);if(!it)return null;const col=qbCol(it.n,w.c);if(!col)return null;return qbCondX(it.a+'.'+qbQ(w.c),col,w,D,inOr)}
/* выражения: внутри хранится {idТаблицы.Колонка}, показывается и вводится как псевдоним.Колонка */
function qbExprSql(e,D){return String(e||'').replace(/\{(\d+)\.([^}]+)\}/g,(m,t,c)=>{const it=D.byId.get(+t);return it?it.a+'.'+qbQ(c):'NULL /* таблица убрана из запроса */'})}
function qbExprShow(e,D){return String(e||'').replace(/\{(\d+)\.([^}]+)\}/g,(m,t,c)=>{const it=D.byId.get(+t);return (it?it.a:'?')+'.'+(/^[\p{L}_][\p{L}\p{N}_]*$/u.test(c)?c:'['+c+']')})}
function qbExprParse(txt,D){const T=edLex(txt);let out='',i=0;const al=new Map([...D.al].map(([a,it])=>[a.toLowerCase(),it]));
  while(i<T.length){const t=T[i],v=txt.slice(t.s,t.e),d=T[i+1],c=T[i+2];
    if(t.t==='id'&&d&&txt.slice(d.s,d.e)==='.'&&c&&(c.t==='id'||c.t==='qid')&&!(i>0&&txt.slice(T[i-1].s,T[i-1].e)==='.')){const it=al.get(v.toLowerCase());
      if(it){const col=edColOf(it.n,edUnq(txt.slice(c.s,c.e)));if(col){out+='{'+it.t.id+'.'+col.n+'}';i+=3;continue}}}
    out+=v;i++}
  return out}
const QB_AGGF=new Set(['COUNT','SUM','AVG','MIN','MAX','STRING_AGG','COUNT_BIG','STDEV','VAR']),qbEK=new Map();
function qbExprKind(e){let r=qbEK.get(e);if(r!=null)return r;const T=edLex(e).filter(t=>t.t!=='ws'&&t.t!=='cm'),V=t=>e.slice(t.s,t.e);let agg=false,win=false;
  for(let i=0;i<T.length;i++){if(T[i].t!=='id')continue;const u=V(T[i]).toUpperCase();if(u==='OVER'){win=true;continue}
    if(QB_AGGF.has(u)&&T[i+1]&&V(T[i+1])==='('){let d=0,j=i+1;for(;j<T.length;j++){const v=V(T[j]);if(v==='(')d++;else if(v===')'){d--;if(!d)break}}
      if(!(T[j+1]&&T[j+1].t==='id'&&V(T[j+1]).toUpperCase()==='OVER'))agg=true}}
  r=agg?'agg':win?'win':'';if(qbEK.size>500)qbEK.clear();qbEK.set(e,r);return r}
/* выражение без столбцов ('итог', 1, GETDATE()): в GROUP BY SQL Server его не принимает, да оно там и не нужно */
const QB_WORDS=new Set(('year yy yyyy quarter qq q month mm m dayofyear dy day dd d week wk ww weekday dw hour hh minute mi n second ss s millisecond ms microsecond mcs nanosecond ns iso_week max '+Object.keys(CAT_BY).join(' ')).split(' '));
function qbNoCols(e){const x=String(e||'');if(/\{\d+\./.test(x))return false;const T=edLex(x).filter(t=>t.t!=='ws'&&t.t!=='cm'),V=t=>t?x.slice(t.s,t.e):'';
  return !T.some((t,i)=>t.t==='qid'||(t.t==='id'&&V(T[i+1])!=='('&&!ED_KW.has(V(t).toUpperCase())&&!QB_WORDS.has(V(t).toLowerCase())))}
/* комментарий до конца строки внутри условия съел бы остаток SQL: превращаем в блочный */
function qbInline(x){if(!x.includes('--'))return x;return edLex(x).map(t=>{const v=x.slice(t.s,t.e);return t.t==='cm'&&v.startsWith('--')?'/* '+v.slice(2).trim().replace(/\*\//g,'* /')+' */':v}).join('')}
/* проверка выражения: скобки, кавычки, неизвестные псевдонимы */
function qbExprCheck(e,D){const s=qbExprShow(e,D),T=edLex(s);if(T.uns!=null)return 'не закрыта кавычка';if(T.unc!=null)return 'не закрыт комментарий /*';let d=0;
  for(let i=0;i<T.length;i++){const t=T[i],v=s.slice(t.s,t.e);if(t.t==='op'){if(v==='(')d++;else if(v===')'){d--;if(d<0)return 'лишняя закрывающая скобка'}}
    if(t.t==='id'&&T[i+1]&&s.slice(T[i+1].s,T[i+1].e)==='.'&&T[i+2]&&(T[i+2].t==='id'||T[i+2].t==='qid')&&!(i>0&&s.slice(T[i-1].s,T[i-1].e)==='.')){
      const it=[...D.al].find(([a])=>a.toLowerCase()===v.toLowerCase());if(!it){if(!edIx().sch.has(normS(v)))return 'нет таблицы с псевдонимом «'+v+'» в запросе'}
      else if(!edColOf(it[1].n,edUnq(s.slice(T[i+2].s,T[i+2].e))))return 'в '+it[1].n.t+' нет поля «'+edUnq(s.slice(T[i+2].s,T[i+2].e))+'»'}}
  return d>0?'не закрыта скобка':''}
/* подзапросы */
const qbNl=()=>QB.o.nolock?' WITH (NOLOCK)':'';
function qbSubAl(D,n){return qbAlias(n,0,new Set(D.al.keys()))}
function qbSubConds(n,al,list){const D2={byId:new Map([[0,{a:al,n}]]),al:new Map()};return (list||[]).map(w=>qbCond(Object.assign({},w,{t:0}),D2,false)).filter(Boolean)}
function qbExSql(ex,D){const n=S.nodeByKey.get(ex.key),f=D.byId.get(ex.from);if(!n||!f||!ex.pairs.length)return null;const al=qbSubAl(D,n);
  return (ex.not?'NOT ':'')+'EXISTS (SELECT 1 FROM '+qbTbl(n)+' AS '+al+qbNl()+' WHERE '+ex.pairs.map(p=>al+'.'+qbQ(p[1])+' = '+f.a+'.'+qbQ(p[0])).concat(qbSubConds(n,al,ex.w)).join(' AND ')+')'}
function qbSqSql(sq,D){const n=S.nodeByKey.get(sq.key),f=D.byId.get(sq.from);if(!n||!f)return 'NULL';const al=qbSubAl(D,n),c=sq.c&&qbCol(n,sq.c)?al+'.'+qbQ(sq.c):null;
  const wh=' WHERE '+sq.pairs.map(p=>al+'.'+qbQ(p[1])+' = '+f.a+'.'+qbQ(p[0])).concat(qbSubConds(n,al,sq.w)).join(' AND ');
  if(sq.fn==='TOP1'){const pk=n.cols.find(x=>x.pk)||n.cols[0],oc=sq.o&&qbCol(n,sq.o)?sq.o:pk.n;return '(SELECT TOP 1 '+(c||al+'.'+qbQ(pk.n))+' FROM '+qbTbl(n)+' AS '+al+qbNl()+wh+' ORDER BY '+al+'.'+qbQ(oc)+' DESC)'}
  const fn=sq.fn==='COUNT'||!c?'COUNT(*)':sq.fn==='COUNT DISTINCT'?'COUNT(DISTINCT '+c+')':sq.fn+'('+c+')';
  return '(SELECT '+fn+' FROM '+qbTbl(n)+' AS '+al+qbNl()+wh+')'}
const qbIsStar=c=>c.c==='*'&&c.e==null&&!c.sq;
const qbIsPlain=c=>c.e==null&&!c.sq&&c.c!=='*';
const qbIsAgg=c=>!!(qbIsStar(c)||(!c.sq&&c.agg)||(c.e!=null&&qbExprKind(c.e)==='agg'));
/* столбец, по которому запрос с итогами группируется */
const qbIsGrp=c=>!qbIsAgg(c)&&!c.sq&&!(c.e!=null&&(qbExprKind(c.e)==='win'||qbNoCols(c.e)));
/* тип столбца результата: нужен условиям на итоги и внешнему фильтру */
function qbOutType(c,D){
  if(qbIsStar(c))return {y:'int'};
  if(c.sq){const n=S.nodeByKey.get(c.sq.key),x=n&&qbCol(n,c.sq.c);return /^COUNT/.test(c.sq.fn||'COUNT')?{y:'int'}:/^(SUM|AVG)$/.test(c.sq.fn)?{y:'decimal'}:x||{y:'?'}}
  if(c.e!=null)return /^COUNT/.test(c.agg||'')?{y:'int'}:{y:'?'};
  const it=D.byId.get(c.t),x=it&&qbCol(it.n,c.c)||{y:'?'};return !c.agg||/^(MIN|MAX)$/.test(c.agg)?x:/^COUNT/.test(c.agg)?{y:'int'}:{y:'decimal'}}
function qbSel(D){return QB.cols.filter(c=>c.sq?QB.o.sub&&D.byId.has(c.sq.from)&&S.nodeByKey.has(c.sq.key):c.e!=null?c.e.trim()!=='':c.c==='*'||D.byId.has(c.t))}
function qbExpr(c,D){
  if(qbIsStar(c))return 'COUNT(*)';
  if(c.sq)return qbSqSql(c.sq,D);
  const x=c.e!=null?qbInline(qbExprSql(c.e,D).trim()):D.byId.get(c.t).a+'.'+qbQ(c.c);
  return c.agg?(c.agg==='COUNT DISTINCT'?'COUNT(DISTINCT '+x+')':c.agg+'('+x+')'):x}
function qbOutName(c,D){
  if(c.as)return c.as;
  if(qbIsStar(c))return 'cnt';
  if(c.sq){const n=S.nodeByKey.get(c.sq.key);return ((c.sq.fn||'COUNT')==='COUNT'?'cnt_':c.sq.fn==='TOP1'?'last_':c.sq.fn.replace(' DISTINCT','_d').toLowerCase()+'_')+(n?n.t:'sub')}
  if(c.e!=null)return '';
  if(c.agg)return c.agg.replace(' DISTINCT','_d').toLowerCase()+'_'+c.c;
  return QB.o.qn?D.byId.get(c.t).a+'_'+c.c:''}
/* итоговые имена столбцов (uniq — для внешнего запроса имена обязаны быть уникальными) */
function qbNames(sel,D,uniq){const out=[],seen=new Set();
  sel.forEach((c,k)=>{const nm=qbOutName(c,D);let base=nm||(qbIsPlain(c)?c.c:'expr'+(k+1)),emit=nm;
    if(uniq){let u=base,i=2;if(seen.has(u.toLowerCase())&&qbIsPlain(c)&&D.byId.get(c.t))u=D.byId.get(c.t).a+'_'+base;while(seen.has(u.toLowerCase()))u=base+'_'+(i++);seen.add(u.toLowerCase());
      emit=qbIsPlain(c)&&!c.agg&&u===c.c?'':u;base=u}
    out.push({name:base,emit})});return out}
function qbWhereSql(items,conn,D,top){const parts=[];
  for(const w of items){let s=null;
    if(w.g){const r=qbWhereSql(w.items,w.g,D,false);if(r)s=r.n>1?'('+r.s+')':r.s}
    else if(w.x!=null){const x=qbInline(qbExprSql(w.x,D).trim());if(x)s=/\bOR\b/i.test(x)||(conn==='OR'&&/\bAND\b/i.test(x))?'('+x+')':x}
    else if(w.ex){if(QB.o.sub)s=qbExSql(w.ex,D)}
    else s=qbCond(w,D,conn==='OR');
    if(s)parts.push(s)}
  return parts.length?{s:parts.join(top?(conn==='OR'?'\n   OR ':'\n  AND '):' '+conn+' '),n:parts.length}:null}
function qbLeaves(a,out){out=out||[];for(const w of a||QB.where){if(w.g)qbLeaves(w.items,out);else if(w.x==null&&!w.ex)out.push(w)}return out}
function qbUsesTab(id){const tk='{'+id+'.';return QB.cols.some(c=>c.sq?c.sq.from===id:c.e!=null?c.e.includes(tk):c.t===id&&c.c!=='*')||JSON.stringify(QB.where).includes(tk)||qbLeaves().some(w=>w.t===id)||
  (function f(a){return a.some(w=>w.g?f(w.items):w.ex&&w.ex.from===id)})(QB.where)||QB.order.some(o=>o.col==null&&o.t===id)}
function qbGen(D){
  const o=QB.o;if(!D.list.length)return '-- Добавьте таблицу: поле «＋ добавить таблицу» слева';
  const wrap=!!(o.sub&&QB.outer&&QB.outer.on);let sel=qbSel(D);
  /* во внешнем запросе имена обязаны быть уникальными, SELECT * по нескольким таблицам этого не даёт */
  if(wrap&&!sel.length&&(D.list.length>1||QB.order.length))sel=D.list.flatMap(it=>it.n.cols.map(c=>({t:it.t.id,c:c.n,as:'',agg:''})));
  const hasAgg=sel.some(qbIsAgg),names=qbNames(sel,D,wrap),L=[];
  L.push('SELECT'+(o.distinct?' DISTINCT':'')+(!wrap&&o.top>0?' TOP '+(o.top|0):''));
  if(!sel.length)L[0]+=' *';
  else{
    const rows=sel.map((c,k)=>{const nm=names[k].emit;let s=qbExpr(c,D)+(nm?' AS '+qbQ(nm):''),cm='';
      if(o.cmt&&qbIsPlain(c)){const it=D.byId.get(c.t),col=qbCol(it.n,c.c),d=col?qbDesc(it.n,col):'',td=descOf(it.n);cm=it.n.t+(d?' · '+d:(td?' · '+td:''))}
      else if(o.cmt&&qbIsStar(c))cm='число строк';
      else if(o.cmt&&c.sq){const n=S.nodeByKey.get(c.sq.key);cm='подзапрос по '+(n?n.t:'')}
      return {s,cm:cm.replace(/\s+/g,' ')}});
    const w=Math.min(36,Math.max(...rows.filter(r=>r.cm).map((r,i)=>r.s.length+1),0));
    rows.forEach((r,i)=>{const t=r.s+(i<rows.length-1?',':'');L.push('    '+(o.cmt&&r.cm?t.padEnd(w)+'  -- '+r.cm:t))})}
  const nl=qbNl();
  L.push('FROM '+qbTbl(D.list[0].n)+' AS '+D.list[0].a+nl);
  for(const it of D.list.slice(1)){const j=it.j;
    if(!j.opt||!j.opt.pairs.length){L.push('CROSS JOIN '+qbTbl(it.n)+' AS '+it.a+nl+'  -- ⚠ не задано условие соединения');continue}
    L.push((j.type==='INNER'?'INNER JOIN':j.type+' JOIN')+' '+qbTbl(it.n)+' AS '+it.a+nl);
    L.push('    ON '+j.opt.pairs.map(p=>it.a+'.'+qbQ(p[1])+' = '+j.from.a+'.'+qbQ(p[0])).join('\n   AND ')+(j.opt.virt&&!j.opt.manual?'  -- предполагаемая связь (нет FK в БД)':''))}
  const W=qbWhereSql(QB.where,o.wg,D,true);if(W)L.push('WHERE '+W.s);
  if(hasAgg){const g=[...new Set(sel.filter(qbIsGrp).map(c=>qbExpr(c,D)))];if(g.length)L.push('GROUP BY '+g.join(', '));
    const hv=QB.having.map(h=>{const c=sel.find(x=>x.id===h.col);return c&&qbIsAgg(c)?qbCondX(qbExpr(c,D),qbOutType(c,D),h,D,o.hg==='OR'):null}).filter(Boolean);
    if(hv.length)L.push('HAVING '+hv.join(o.hg==='OR'?'\n    OR ':'\n   AND '))}
  const ord=[],ordOut=[],lost=[];
  for(const x of QB.order){const k=x.col!=null?sel.findIndex(c=>c.id===x.col):sel.findIndex(c=>c.t===x.t&&c.c===x.c&&qbIsPlain(c)),d=x.d==='DESC'?' DESC':'';
    if(x.col!=null){if(k<0)continue;ord.push((names[k].emit?qbQ(names[k].emit):qbExpr(sel[k],D))+d);ordOut.push('q.'+qbQ(names[k].name)+d);continue}
    const it=D.byId.get(x.t);if(!it)continue;const agg=sel.find(c=>c.t===x.t&&c.c===x.c&&qbIsPlain(c)&&c.agg);
    ord.push((agg?qbExpr(agg,D):it.a+'.'+qbQ(x.c))+d);if(k>=0)ordOut.push('q.'+qbQ(names[k].name)+d);else lost.push(it.a+'.'+x.c)}
  if(!wrap){if(ord.length)L.push('ORDER BY '+ord.join(', '));return L.join('\n')+';'}
  /* внешний запрос: фильтр и сортировка по итоговым столбцам */
  const oc=(QB.outer.w||[]).map(w=>{const k=names.findIndex(n=>n.name===w.name);if(k<0)return null;return qbCondX('q.'+qbQ(w.name),qbOutType(sel[k],D),w,D,false)}).filter(Boolean);
  const inner=L.join('\n').split('\n').map(l=>'    '+l).join('\n'),top=o.top>0?' TOP '+(o.top|0):'';
  const tail=(oc.length?'\nWHERE '+oc.join('\n  AND '):'')+(ordOut.length?'\nORDER BY '+ordOut.join(', '):'')+(lost.length?'\n-- сортировка по '+lost.join(', ')+' пропущена: этих полей нет в результате':'')+';';
  return o.cte?'WITH q AS (\n'+inner+'\n)\nSELECT'+top+' *\nFROM q'+tail:'SELECT'+top+' *\nFROM (\n'+inner+'\n) AS q'+tail}
function qbHl(sql,D){
  const al=new Map();for(const it of D.list)al.set(it.a,it);
  const re=/(--[^\n]*|\/\*[\s\S]*?\*\/)|(N?'(?:[^']|'')*')|(\[(?:[^\]]|\]\])*\])|(@\w+)|(\b\d+(?:\.\d+)?\b)|([\p{L}_][\p{L}\p{N}_$#]*)|([=<>!]+|[(),.;*+\-\/%])/gu;
  let out='',last=0,m,pw='';const E=escapeHtml;
  while((m=re.exec(sql))){
    if(m.index>last)out+=E(sql.slice(last,m.index));
    last=re.lastIndex;const t=m[0];
    if(m[1])out+='<span class="sc">'+E(t)+'</span>';
    else if(m[2])out+='<span class="ss">'+E(t)+'</span>';
    else if(m[3])out+='<span class="si">'+E(t)+'</span>';
    else if(m[4])out+='<span class="sv">'+E(t)+'</span>';
    else if(m[5])out+='<span class="sn">'+E(t)+'</span>';
    else if(m[6]){const u=t.toUpperCase(),nx=sql[last];
      if(QB_KW.has(u))out+='<span class="sk">'+E(t)+'</span>';
      else if(al.has(t)&&(nx==='.'||pw==='AS')){const it=al.get(t);out+='<span class="sa" style="color:'+(S.schemaColor[it.n.s]||'#9fe0e2')+'" title="'+E(it.n.key+(descOf(it.n)?' — '+descOf(it.n):''))+'">'+E(t)+'</span>'}
      else if(nx==='(')out+='<span class="sf">'+E(t)+'</span>';
      else out+=E(t);
      pw=u}
    else out+='<span class="so">'+E(t)+'</span>';
  }
  return out+E(sql.slice(last))}

