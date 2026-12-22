/* ================= data load ================= */
/* всё, что хранит индексы узлов прошлой базы, обнуляется до построения новой */
function resetIdxState(){
  S.locSave=null;if(typeof cancelFit==='function')cancelFit();
  S.dbVer=(S.dbVer||0)+1;S.modSel=null;S.modHL=null;S.modBusy=false;for(const id of ['#minsp'])$(id).classList.remove('open');for(const id of ['#codeDlg','#depDlg'])$(id).classList.remove('on');
  S.sel=-1;nbSet=null;S.hover=-1;S.hlEdge=-1;S.path=null;S.pathA=-1;S.eRoots=[];S.eHov=null;S.vis=null;S.nSch=null;S.impView=null;S.matchSet=null;S.cust=null;
  $('#insp').classList.remove('open');hideTip();hideCtx();
  TD.open.clear();TD.list=[];TD.flat=[];TD.Y=[0];TD.tot=0;
  for(const id of ['#repHead','#repList','#impList'])if($(id))$(id).innerHTML='';
  if($('#pOut'))$('#pOut').textContent='';if($('#pSql'))$('#pSql').style.display='none';
  /* окна прошлой базы закрываем: их содержимое ссылается на её таблицы */
  if($('#jpDlg').classList.contains('on'))closeJP();if(qbIsOpen())qbClose();for(const id of ['#tblDlg','#expDlg'])$(id).classList.remove('on');
  filteredIdx=[];if(window._tvl)window._tvl.set(0);
  S.reveal=-1;QB.D=null;QB.key=null;
}
/* выгрузки формата 1 хранили длину nchar и nvarchar в байтах (два на символ). Нечётная длина значит, что в файле уже символы */
function fixDump(obj){
  const meta=obj.meta=obj.meta||{};if(meta.format>=2)return;meta.format=2;
  const L=obj.tables.flatMap(t=>t.cols||[]).filter(c=>c.len>0&&/^n(var)?char$/i.test(c.y||''));
  if(!L.some(c=>c.len%2))for(const c of L)c.len/=2}
function loadData(obj){
  if(typeof obj==='string'){let t=obj.replace(/^\uFEFF/,'');const a=t.indexOf('{'),b=t.lastIndexOf('}');if(a<0||b<a)throw new Error('В файле не найден JSON');t=t.slice(a,b+1);
    try{obj=JSON.parse(t)}catch(e){obj=JSON.parse(t.replace(/[\r\n]+/g,''))}}
  if(Array.isArray(obj))throw new Error('Ожидался объект, а не массив');
  const tables=obj.tables||[];
  if(!tables.length)throw new Error('В JSON нет таблиц (поле "tables")');
  fixDump(obj);flushAll();/* правки прошлой базы дописываем под её ключом */
  S.db={meta:obj.meta||{},tables,fks:obj.fks||[],idx:obj.idx||[],schemas:obj.schemas||[],deps:obj.deps||[],mods:obj.mods||[]};
  resetIdxState();
  buildGraph();
  S.noteKey='erdq.notes::'+(S.db.meta.server||'?')+'/'+(S.db.meta.db||'?');
  notesLoad();refreshNoted();resyncVirt(true);relMigrate();undoInit();buildMods();
  S.hiddenSch.clear();S.search='';S.matchSet=null;$('#q').value='';
  showScreen('graph');vmUI();
  $('#dbBadge').style.display='flex';
  $('#dbNm').textContent=S.db.meta.db||'БД';
  $('#dbMeta').textContent=(S.db.meta.server||'')+' · '+(S.db.meta.generated?new Date(S.db.meta.generated).toLocaleDateString('ru-RU'):'');
  $('#stDb').textContent=(S.db.meta.db||'—');
  buildSchemas();layoutInit();computeVis();buildSidebar();refreshLegend();modRefreshUI();if(typeof viewBtnTxt==='function'){viewBtnTxt();firstHint()}
  updateStatusCounts(true);
  fitView(false);
  S.alpha=1;
  setTimeout(fitView,900);
  toast(`Загружено: ${fmtN(S.nodes.length)} таблиц, ${fmtN(S.edges.length)} связей`,'ok');
  setTimeout(applySaved,0);
  if(edIsOpen()){SE.ix=null;SE.obj=null;SE.exp.clear();edObjBuild();edRender();edRightRender()}
}

function buildEdges(){
  const db=S.db,nodes=S.nodes,em=new Map(),cm=S.curveMap||(S.curveMap=new Map());
  for(const fk of db.fks){
    const a=S.nodeByKey.get(fk.cs+'.'+fk.ct),b=S.nodeByKey.get(fk.ps+'.'+fk.pt);
    if(!a||!b)continue;
    const lo=Math.min(a.i,b.i),hi=Math.max(a.i,b.i),k=lo+'_'+hi;
    let e=em.get(k);
    if(!e){if(!cm.has(k))cm.set(k,(Math.random()-.5)*.4);e={a:lo,b:hi,fks:[],self:a.i===b.i,curve:cm.get(k)};em.set(k,e)}
    e.fks.push(fk);
  }
  S.edges=[...em.values()];S.selfE=new Map();
  S.edges.forEach((e,ei)=>{e.virt=e.fks.every(f=>f.virt);const ka=nodes[e.a].key,kb=nodes[e.b].key;
    e.ab=e.fks.some(f=>f.cs+'.'+f.ct===ka&&f.ps+'.'+f.pt===kb);e.ba=e.fks.some(f=>f.cs+'.'+f.ct===kb&&f.ps+'.'+f.pt===ka);if(e.self)S.selfE.set(e.a,ei)});
  S.adj=Array.from({length:nodes.length},()=>[]);
  const deg=new Float32Array(nodes.length);
  S.edges.forEach((e,ei)=>{if(!e.self){S.adj[e.a].push({o:e.b,e:ei});S.adj[e.b].push({o:e.a,e:ei});deg[e.a]++;deg[e.b]++}else{deg[e.a]++}});
  S.deg=deg;
  S.up=Array.from({length:nodes.length},()=>[]);S.dn=Array.from({length:nodes.length},()=>[]);
  const us=nodes.map(()=>new Set()),ds=nodes.map(()=>new Set());
  for(const fk of db.fks){const a=S.nodeByKey.get(fk.cs+'.'+fk.ct),b=S.nodeByKey.get(fk.ps+'.'+fk.pt);if(a&&b&&a!==b){us[a.i].add(b.i);ds[b.i].add(a.i)}}
  nodes.forEach((n,i)=>{S.up[i]=[...us[i]];S.dn[i]=[...ds[i]]});
}
function buildGraph(){
  const db=S.db;
  const nodes=db.tables.map((t,i)=>{
    const cols=t.cols||[];
    let catCount={};let dom='other',mx=0;
    for(const c of cols){const ct=typeCat(c.y);catCount[ct]=(catCount[ct]||0)+1;if(catCount[ct]>mx){mx=catCount[ct];dom=ct}}
    return {i,key:t.s+'.'+t.t,s:t.s,t:t.t,type:t.y||'U',rows:t.rows||0,kb:t.kb||0,cols,d:t.d||'',domCat:dom,lu:t.lu||null,ixc:t.ixc==null?-1:t.ixc};
  });
  S.nodes=nodes;S.nodeByKey=new Map(nodes.map(n=>[n.key,n]));
  // fk marks on columns
  for(const fk of db.fks){const n=S.nodeByKey.get(fk.cs+'.'+fk.ct);if(n){const c=n.cols.find(c=>c.n===fk.cc);if(c)c.fk=1}}
  S.curveMap=new Map();S.depBy=new Map((db.deps||[]).map(d=>[d.s+'.'+d.t,d]));
  buildEdges();
  const NN=nodes.length;S.pin=new Uint8Array(NN);S.eIn=new Uint8Array(NN);S.ex=new Float32Array(NN);S.ey=new Float32Array(NN);S.eW=new Float32Array(NN);S.eH=new Float32Array(NN);
  S.eList=[];S.eEdges=[];S.eC=[];S.eRow=[];S.eMan=new Map();S.eCol=new Set();S.cust=null;S.pathA=-1;S.imp=null;S.local=null;S.localSet=null;S.vm='graph';S.vSave={};S.eHov=null;
  S.maxRows=1;let totalCols=0;
  for(const n of nodes){if(n.rows>S.maxRows)S.maxRows=n.rows;totalCols+=n.cols.length}
  S.totalCols=totalCols;
  // radius & rank
  S.rad=new Float32Array(nodes.length);
  computeRad();
  S.rankArr=[...nodes.keys()].sort((a,b)=>nodes[b].rows-nodes[a].rows);
  S.rank=new Int32Array(nodes.length);S.rankArr.forEach((ni,r)=>S.rank[ni]=r);
  // idx map
  S.ixByTable=new Map();S.uqCols=new Set();S.ixFull=false;
  for(const ix of db.idx||[]){const k=ix.s+'.'+ix.t;(S.ixByTable.get(k)||S.ixByTable.set(k,[]).get(k)).push(ix);if(ix.u!==undefined)S.ixFull=true}
  /* уникален сам по себе только столбец из индекса с одним полем; составной индекс этого не гарантирует */
  if((db.idx||[]).length){const one=new Set();
    for(const [k,a] of S.ixByTable)for(const ix of a)if(!ix.pk&&ixUniq(ix)&&ix.cols&&!ix.cols.includes(',')){S.uqCols.add(k+'|'+ix.cols);if(!ix.flt)one.add(k+'|'+ix.cols)}
    for(const n of nodes)for(const c of n.cols)c.uq=one.has(n.key+'|'+c.n)?1:0}
  $('#stN').textContent=fmtN(nodes.length);$('#stE').textContent=fmtN(S.edges.length);
}

