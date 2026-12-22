/* ================= КОНСТРУКТОР ЗАПРОСОВ ================= */
const QB={tabs:[],cols:[],where:[],having:[],order:[],outer:null,name:'',o:{top:100,distinct:false,alias:'short',cmt:true,nolock:false,sch:true,brk:true,qn:false,wg:'AND',hg:'AND',sub:false,cte:true},seq:1,key:null,cf:'',D:null,sql:'',fixes:[]};
const QB_ALIAS_BAD=new Set(['go','do','at','no','dbo','sys']);
const QB_RES=new Set((''+'add all alter and any as asc authorization backup begin between break browse bulk by cascade case check checkpoint close clustered coalesce collate column commit compute constraint contains containstable continue convert create cross current current_date current_time current_timestamp current_user cursor database dbcc deallocate declare default delete deny desc disk distinct distributed double drop dump else end errlvl escape except exec execute exists exit external fetch file fillfactor for foreign freetext freetexttable from full function goto grant group having holdlock identity identity_insert identitycol if in index inner insert intersect into is join key kill left like lineno load merge national nocheck nonclustered not null nullif of off offsets on open opendatasource openquery openrowset openxml option or order outer over percent pivot plan precision primary print proc procedure public raiserror read readtext reconfigure references replication restore restrict return revert revoke right rollback rowcount rowguidcol rule save schema securityaudit select session_user set setuser shutdown some statistics system_user table tablesample textsize then to top tran transaction trigger truncate try_convert tsequal union unique unpivot update updatetext use user values varying view waitfor when where while with within writetext').split(' '));
const QB_KW=new Set('SELECT DISTINCT TOP FROM WHERE JOIN INNER LEFT RIGHT FULL OUTER CROSS ON AS AND OR NOT IN IS NULL LIKE BETWEEN GROUP BY ORDER HAVING ASC DESC WITH UNION ALL EXISTS CASE WHEN THEN ELSE END CREATE NONCLUSTERED CLUSTERED INDEX INCLUDE UNIQUE DECLARE SET OVER PARTITION APPLY INSERT INTO UPDATE DELETE VALUES TABLE VIEW NOLOCK OPTION RECOMPILE'.split(' '));
const isLob=c=>/^(text|ntext|image|xml)$/i.test(c.y||'')||(/^(varchar|nvarchar|varbinary)$/i.test(c.y||'')&&c.len===-1);
const qbCol=(n,name)=>n.cols.find(c=>c.n===name);
const qbDesc=(n,c)=>S.notes.cols[n.key+'|'+c.n]||c.d||'';
/* квадратные скобки: общая настройка для всех генерируемых запросов; без скобок имя остаётся «голым»,
   кроме случаев, когда иначе SQL сломается (пробелы, спецсимволы, цифра в начале, зарезервированное слово) */
const SQLF={brk:(()=>{try{return localStorage.getItem('erdq.nobrk')!=='1'}catch(e){return true}})()};
const qbQ=id=>{id=String(id);return (SQLF.brk||!/^[\p{L}_][\p{L}\p{N}_@#$]*$/u.test(id)||QB_RES.has(id.toLowerCase()))?'['+id.replace(/]/g,']]')+']':id};
const qbBq=qbQ;
$('#pNoBrk').checked=!SQLF.brk;
function setBrk(v){SQLF.brk=!!v;try{localStorage.setItem('erdq.nobrk',v?'0':'1')}catch(e){}
  for(const el of document.querySelectorAll('[data-o="nobrk"],#jpNoBrk,#pNoBrk'))el.checked=!v;
  if(qbIsOpen())qbOut();if($('#jpDlg').classList.contains('on'))jpRefreshSql();
  if(S.path&&$('#pSql').style.display==='block')$('#pSql').value=pathSql(S.path)}
const qbTbl=n=>(QB.o.sch?qbQ(n.s)+'.':'')+qbQ(n.t);
const qbTab=id=>QB.tabs.find(t=>t.id===id);
const qbKey=()=>(S.noteKey||'erdq.notes::?').replace('notes','qb');
const qbIsOpen=()=>$('#qbDlg').classList.contains('on');

/* --- сохранение, история, сохранённые запросы --- */
const QB_O_DEF={top:100,distinct:false,alias:'short',cmt:true,nolock:false,sch:true,brk:true,qn:false,wg:'AND',hg:'AND',sub:false,cte:true};
const QBH={u:[],r:[],cur:null,t:0};
function qbState(){return {tabs:QB.tabs.map(t=>({id:t.id,key:t.key,from:t.from,fk:t.fk,on:t.on||null,type:t.type,open:t.open,alias:t.alias||''})),cols:QB.cols,where:QB.where,having:QB.having,order:QB.order,outer:QB.outer,o:QB.o,seq:QB.seq,cf:QB.cf,name:QB.name||''}}
function qbSave(soft){const js=JSON.stringify(qbState());lsSave(qbKey(),js);
  if(js!==QBH.cur){const now=Date.now();if(QBH.cur!=null&&!(soft&&QBH.soft&&now-QBH.t<1500)){QBH.u.push(QBH.cur);if(QBH.u.length>80)QBH.u.shift()}QBH.t=now;QBH.soft=!!soft;QBH.cur=js;QBH.r=[];qbHistUI()}}
function qbHistUI(){const u=$('#qbUndo'),r=$('#qbRedo');if(u){u.disabled=!QBH.u.length;r.disabled=!QBH.r.length}}
function qbHistGo(redo){const from=redo?QBH.r:QBH.u,to=redo?QBH.u:QBH.r;if(!from.length)return toast(redo?'Нечего повторять':'Нечего отменять');
  to.push(QBH.cur);QBH.cur=from.pop();QBH.t=0;qbSetState(JSON.parse(QBH.cur));lsSave(qbKey(),QBH.cur);qbHistUI();qbPopHide();qbRender()}
function qbBackup(){}
function qbReset(){QB.tabs=[];QB.cols=[];QB.where=[];QB.having=[];QB.order=[];QB.outer=null;QB.seq=1;QB.name='';QB.o.wg='AND';QB.o.hg='AND'}
function qbSetState(d){
  qbReset();if(!d)return;const ok=new Set();
  /* в новой выгрузке столбцов могло не стать: такие пары, условия и сортировки убираем, иначе SQL сломается */
  const pairOk=(t,n,p)=>!!t&&Array.isArray(p)&&!!qbCol(S.nodeByKey.get(t.key),p[0])&&!!qbCol(n,p[1]);
  for(const t of d.tabs||[]){const n=S.nodeByKey.get(t.key);if(!n||(t.from!=null&&!ok.has(t.from)))continue;ok.add(t.id);QB.tabs.push({id:t.id,key:t.key,i:n.i,from:t.from,fk:t.fk,on:Array.isArray(t.on)?t.on.filter(p=>pairOk(qbTab(t.from),n,p)):null,type:t.type||'INNER',open:t.open!==false,alias:t.alias||''})}
  Object.assign(QB.o,QB_O_DEF,d.o||{});
  QB.seq=Math.max(d.seq||1,...QB.tabs.map(t=>t.id+1),...(d.cols||[]).map(c=>(c.id||0)+1),1);
  const subOk=x=>x&&ok.has(x.from)&&S.nodeByKey.has(x.key)&&Array.isArray(x.pairs)&&x.pairs.every(p=>pairOk(qbTab(x.from),S.nodeByKey.get(x.key),p));
  QB.cols=(d.cols||[]).filter(c=>c&&(c.sq?subOk(c.sq):c.e!=null?true:c.c==='*'||(ok.has(c.t)&&qbCol(S.nodeByKey.get(qbTab(c.t).key),c.c)))).map(c=>Object.assign({as:'',agg:''},c,{id:c.id||QB.seq++}));
  let W=d.where||[];
  if(W.some(w=>w&&w.conn==='OR')){const gs=[[]];W.forEach((w,i)=>{if(i>0&&w.conn==='OR')gs.push([]);gs[gs.length-1].push(w)});W=gs.map(g=>g.length>1?{g:'AND',items:g}:g[0]);QB.o.wg='OR'}
  const fixW=a=>(a||[]).map(w=>w&&w.g?{g:w.g==='OR'?'OR':'AND',items:fixW(w.items)}:w).filter(w=>w&&(w.g?w.items.length:w.x!=null?true:w.ex?subOk(w.ex):ok.has(w.t)&&qbCol(S.nodeByKey.get(qbTab(w.t).key),w.c)));
  QB.where=fixW(W);const ids=new Set(QB.cols.map(c=>c.id));
  QB.having=(d.having||[]).filter(h=>h&&ids.has(h.col));
  QB.order=(d.order||[]).filter(x=>x&&(x.col!=null?ids.has(x.col):ok.has(x.t)&&qbCol(S.nodeByKey.get(qbTab(x.t).key),x.c)));
  QB.outer=d.outer&&typeof d.outer==='object'?{on:!!d.outer.on,w:Array.isArray(d.outer.w)?d.outer.w:[]}:null;QB.name=d.name||''}
function qbLoad(){QB.key=qbKey();QB.cf='';$('#qbCF').value='';let d=null;try{d=JSON.parse(localStorage.getItem(QB.key)||'null')}catch(e){}
  qbSetState(d);QBH.u=[];QBH.r=[];QBH.cur=JSON.stringify(qbState());qbHistUI()}
const qbSavedKey=()=>qbKey()+'.saved';
function qbSavedList(){try{const a=JSON.parse(localStorage.getItem(qbSavedKey())||'[]');return Array.isArray(a)?a:[]}catch(e){return []}}
const qbSavedPut=a=>lsSave(qbSavedKey(),JSON.stringify(a));
function qbFixIdx(){QB.tabs=QB.tabs.filter(t=>S.nodeByKey.has(t.key));for(const t of QB.tabs)t.i=S.nodeByKey.get(t.key).i}

/* --- связи --- */
function qbJoinOpts(A,B){
  const a=S.nodes[A].key,b=S.nodes[B].key,out=[],by=new Map();
  const add=(f,d)=>{const id=(f.name||'fk')+'|'+d;let o=by.get(id);if(!o){o={id,name:f.name||'fk',dir:d,virt:!!f.virt,pairs:[]};by.set(id,o);out.push(o)}o.pairs.push(d==='up'?[f.cc,f.pc]:[f.pc,f.cc])};
  let fks;
  if(A===B)fks=S.db.fks.filter(f=>f.cs+'.'+f.ct===a&&f.ps+'.'+f.pt===a);
  else{const x=S.adj[A].find(x=>x.o===B);fks=x?S.edges[x.e].fks:[]}
  for(const f of fks){const ck=f.cs+'.'+f.ct,pk=f.ps+'.'+f.pt;if(ck===a&&pk===b)add(f,'up');if(ck===b&&pk===a)add(f,'down')}
  out.sort((x,y)=>x.virt-y.virt);return out}
/* в старых выгрузках (без признака u) в списке были только уникальные индексы. Уникальность с фильтром действует не на все строки */
const ixUniq=ix=>!!ix.pk||ix.u===1||(ix.u===undefined&&!S.ixFull);
function qbUniq(n,names){
  const set=new Set(names);
  for(const ix of S.ixByTable.get(n.key)||[]){if(ixUniq(ix)&&!ix.flt&&ix.cols){const cs=ix.cols.split(',').map(x=>x.trim());if(cs.length&&cs.every(c=>set.has(c)))return true}}
  const pk=n.cols.filter(c=>c.pk);if(pk.length&&pk.every(c=>set.has(c.n)))return true;
  if(names.length===1){const c=qbCol(n,names[0]);if(c&&(c.uq||(c.pk&&pk.length===1)))return true}
  return false}
const qbEffLeft=t=>{while(t){if(t.from!=null&&(t.type==='LEFT'||t.type==='FULL'))return true;t=t.from==null?null:qbTab(t.from)}return false};
function qbDefType(A,B,o){if(A===B)return 'LEFT';if(o.dir==='down')return 'INNER';const n=S.nodes[A];return o.pairs.every(p=>{const c=qbCol(n,p[0]);return c&&!c.nul})?'INNER':'LEFT'}
/* путь с учётом «качества»: предполагаемые связи и хабы дороже, спуск 1→N чуть дороже (размножение строк) */
function qbBestPath(srcs,dst){
  const dist=new Map(),prev=new Map(),h=[];
  const push=x=>{h.push(x);let i=h.length-1;while(i>0){const p=(i-1)>>1;if(h[p][0]<=h[i][0])break;[h[p],h[i]]=[h[i],h[p]];i=p}};
  const pop=()=>{const top=h[0],last=h.pop();if(h.length){h[0]=last;let i=0;for(;;){let l=2*i+1,r=l+1,m=i;if(l<h.length&&h[l][0]<h[m][0])m=l;if(r<h.length&&h[r][0]<h[m][0])m=r;if(m===i)break;[h[m],h[i]]=[h[i],h[m]];i=m}}return top};
  for(const s of srcs){dist.set(s,0);prev.set(s,-1);push([0,s])}
  while(h.length){const [d,u]=pop();if(d>dist.get(u))continue;if(u===dst)break;
    const uk=S.nodes[u].key;
    for(const {o,e} of S.adj[u]){const on=S.nodes[o];if(S.hiddenNodes.has(on.key))continue;
      const E=S.edges[e];let w=1;if(E.virt)w+=2.5;
      const dg=S.deg[o];if(o!==dst&&dg>40)w+=Math.min(4,1.5+Math.log2(dg/40));
      if(!E.fks.some(f=>f.cs+'.'+f.ct===uk&&f.ps+'.'+f.pt===on.key))w+=.35;
      const nd=d+w;if(nd<(dist.has(o)?dist.get(o):1e9)){dist.set(o,nd);prev.set(o,u);push([nd,o])}}}
  if(!dist.has(dst))return null;const p=[];for(let x=dst;x!==-1;x=prev.get(x))p.push(x);return p.reverse()}

/* --- столбцы по умолчанию --- */
function qbDefCols(n,root){
  const cs=n.cols,out=[];
  if(root){for(const c of cs)if(c.pk&&out.length<3)out.push(c.n);
    for(const c of cs){if(out.length>=6)break;if(!out.includes(c.n)&&!isLob(c)&&!/^(rowversion|timestamp|binary|varbinary)$/i.test(c.y||''))out.push(c.n)}}
  else{const re=/name|title|descr|caption|label|наимен|назв|fio|фио|full|код|code/i;
    const m=cs.filter(c=>re.test(c.n)&&!c.pk&&!isLob(c)).slice(0,2);for(const c of m)out.push(c.n);
    if(!out.length){const s=cs.find(c=>typeCat(c.y)==='str'&&!isLob(c)&&!c.pk);if(s)out.push(s.n)}
    if(!out.length&&cs.length)out.push(cs[0].n)}
  return out}
function qbPick(tid,c,on){const k=QB.cols.findIndex(x=>x.t===tid&&x.c===c&&x.e==null&&!x.sq&&!x.agg);
  if(on&&k<0)QB.cols.push({id:QB.seq++,t:tid,c,as:'',agg:''});
  else if(!on&&k>=0){const id=QB.cols[k].id;QB.cols.splice(k,1);if(!QB.cols.some(x=>x.t===tid&&x.c===c&&x.e==null))QB.order=QB.order.filter(o=>!(o.t===tid&&o.c===c));qbColGone(id)}}
function qbColGone(id){QB.having=QB.having.filter(h=>h.col!==id);QB.order=QB.order.filter(o=>o.col!==id)}
/* --- операции над запросом --- */
function qbNewTab(i,from,fk,type){const t={id:QB.seq++,key:S.nodes[i].key,i,from,fk,type:type||'INNER',open:true,alias:''};QB.tabs.push(t);return t}
function qbAddTable(i,open,opt){
  opt=opt||{};if(!S.nodes.length)return;
  if(open)qbOpen();
  const have=QB.tabs.find(t=>t.i===i);
  if(have&&!opt.again){toast('«'+S.nodes[i].t+'» уже в запросе');qbRender();return have}
  if(!QB.tabs.length){const t=qbNewTab(i,null,null);for(const c of qbDefCols(S.nodes[i],true))qbPick(t.id,c,true);qbSave();qbRender();return t}
  const path=qbBestPath([...new Set(QB.tabs.map(t=>t.i))],i);
  if(!path){toast('Нет связи «'+S.nodes[i].t+'» с таблицами запроса (ни FK, ни предполагаемых). См. Анализ → неявные связи','err');return null}
  let cur=QB.tabs.find(t=>t.i===path[0]),last=null,glue=[];
  for(let k=1;k<path.length;k++){
    const A=cur.i,B=path[k],opts=qbJoinOpts(A,B);if(!opts.length){toast('Связь не определена','err');return null}
    const t=qbNewTab(B,cur.id,opts[0].id,qbEffLeft(cur)?'LEFT':qbDefType(A,B,opts[0]));
    if(k<path.length-1)glue.push(t);cur=t;last=t}
  if(last)for(const c of qbDefCols(S.nodes[last.i],false))qbPick(last.id,c,true);
  if(glue.length&&!opt.quiet)toast('Добавлены промежуточные таблицы: '+glue.map(t=>t.key.split('.')[1]).join(', '),'ok');
  qbSave();qbRender();return last}
function qbPath(a,b,open){
  if(open)qbOpen();
  if(a<0||b<0)return;
  if(QB.tabs.length&&!QB.tabs.some(t=>t.i===a)){if(!qbBestPath([a],b)){toast('Путь не найден: таблицы не связаны','err');return}qbBackup();qbReset()}
  if(!QB.tabs.length){if(a!==b&&!qbBestPath([a],b)){toast('Путь не найден: таблицы не связаны (ни FK, ни предполагаемых связей)','err');return}const t=qbNewTab(a,null,null);for(const c of qbDefCols(S.nodes[a],true))qbPick(t.id,c,true)}
  const p=qbBestPath([a],b);
  if(!p){toast('Путь не найден: таблицы не связаны','err');qbSave();qbRender();return}
  S.path=p;S.needDraw=true;
  const before=QB.tabs.length;qbAddTable(b,false,{quiet:true});
  const added=QB.tabs.length-before;
  $('#qbA').value=S.nodes[a].key;$('#qbB').value=S.nodes[b].key;
  $('#qbInfo').textContent='Путь: '+p.map(i=>S.nodes[i].t).join(' → ')+' · переходов: '+(p.length-1);
  if(!added&&p.length>1)toast('Таблицы пути уже в запросе')}
function qbRemove(id){
  const t=qbTab(id);if(!t)return;
  if(t.from==null&&QB.tabs.length>1){toast('Главную (FROM) таблицу нельзя убрать: сначала сделайте главной другую (кнопка «FROM» у соединения) или очистите запрос','err');return}
  const rm=new Set([id]);let ch=true;while(ch){ch=false;for(const x of QB.tabs)if(x.from!=null&&rm.has(x.from)&&!rm.has(x.id)){rm.add(x.id);ch=true}}
  const refs=e=>{let r=false;String(e||'').replace(/\{(\d+)\./g,(m,x)=>{if(rm.has(+x))r=true});return r};
  QB.tabs=QB.tabs.filter(x=>!rm.has(x.id));
  QB.cols=QB.cols.filter(c=>c.sq?!rm.has(c.sq.from):c.e!=null?!refs(c.e):c.c==='*'||!rm.has(c.t));
  const fw=a=>a.map(w=>w.g?{g:w.g,items:fw(w.items)}:w).filter(w=>w.g?w.items.length:w.x!=null?!refs(w.x):w.ex?!rm.has(w.ex.from):!rm.has(w.t));
  QB.where=fw(QB.where);const ids=new Set(QB.cols.map(c=>c.id));QB.having=QB.having.filter(h=>ids.has(h.col));
  QB.order=QB.order.filter(w=>w.col!=null?ids.has(w.col):!rm.has(w.t));
  if(rm.size>1)toast('Убрано таблиц: '+rm.size+' (вместе с присоединёнными к ней)');
  qbSave();qbRender()}
function qbReroot(id){
  const tabs=QB.tabs;if(!tabs.length||tabs[0].id===id)return;
  const byId=new Map(tabs.map(t=>[t.id,t])),nb=new Map(tabs.map(t=>[t.id,[]])),oldFk=new Map(tabs.map(t=>[t.id,t.fk]));
  for(const t of tabs)if(t.from!=null){nb.get(t.id).push(t.from);nb.get(t.from).push(t.id)}
  const order=[id],par=new Map([[id,null]]);
  for(let h=0;h<order.length;h++)for(const v of nb.get(order[h]))if(!par.has(v)){par.set(v,order[h]);order.push(v)}
  const nt=order.map(x=>byId.get(x));
  for(const t of nt){const p=par.get(t.id);
    if(p==null){t.from=null;t.fk=null;continue}
    if(t.from===p)continue;
    if(oldFk.get(p)==='on'&&byId.get(p).on){t.from=p;t.on=byId.get(p).on.map(([x,y])=>[y,x]);t.fk='on';continue}
    const pf=oldFk.get(p)||'|',[nm,dir]=pf.split('|'),opts=qbJoinOpts(byId.get(p).i,t.i),same=byId.get(p).i===t.i;
    const o=opts.find(x=>x.name===nm&&(!same||x.dir!==dir))||opts[0];
    t.from=p;t.fk=o?o.id:null;t.type=o?qbDefType(byId.get(p).i,t.i,o):'INNER'}
  QB.tabs=nt;qbSave();qbRender()}
function qbSelf(id,dir){
  const t=qbTab(id);if(!t)return;const opts=qbJoinOpts(t.i,t.i).filter(o=>o.dir===dir);
  if(!opts.length)return toast('У таблицы нет самосвязи','err');
  const nt=qbNewTab(t.i,t.id,opts[0].id,'LEFT');for(const c of qbDefCols(S.nodes[t.i],false))qbPick(nt.id,c,true);
  for(const c of QB.cols)if(c.t===nt.id&&!c.as)c.as=(dir==='up'?'parent_':'child_')+c.c;qbSave();qbRender()}
const qbSelfDirs=i=>{const o=qbJoinOpts(i,i);return o.length};

