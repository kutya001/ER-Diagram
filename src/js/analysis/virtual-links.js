/* ================= extended features ================= */
Object.assign(S,{eCol:new Set(),eMan:new Map(),eOrtho:false,cust:null,custLabel:'',pathA:-1,path:null,imp:null,depBy:new Map(),curveMap:new Map()});
const esc2=escapeHtml;
/* ---- виртуальные (предполагаемые) связи ---- */
const vKey=f=>f.cs+'.'+f.ct+'|'+f.cc+'>'+f.ps+'.'+f.pt+'|'+f.pc;
function resyncVirt(init){
  const db=S.db;db.fks=db.fks.filter(f=>!f.virt);
  for(const n of S.nodes)for(const c of n.cols){c.fk=0;c.fkv=0}
  const realK=new Set(db.fks.map(vKey));
  for(const v of S.notes.virt||[])if(S.nodeByKey.has(v.cs+'.'+v.ct)&&S.nodeByKey.has(v.ps+'.'+v.pt)&&!realK.has(vKey(v)))db.fks.push({name:'virt:'+v.cc,cs:v.cs,ct:v.ct,cc:v.cc,ps:v.ps,pt:v.pt,pc:v.pc,virt:1});
  for(const fk of db.fks){const n=S.nodeByKey.get(fk.cs+'.'+fk.ct);if(n){const c=n.cols.find(c=>c.n===fk.cc);if(c){c.fk=1;if(fk.virt)c.fkv=1}}}
  buildEdges();computeRad();$('#stE').textContent=fmtN(S.edges.length);S.hlEdge=-1;S.gridOk=false;
  if(S.path&&S.path.some((v,k)=>k&&!S.adj[S.path[k-1]].some(x=>x.o===v))){S.path=null;$('#pOut').textContent='';$('#pSql').style.display='none'}/* путь шёл через удалённую связь */
  if(init)return;
  S.nbSet=null;computeNb();computeVis();refreshTableList();if(S.sel>=0)renderInsp();
  if(S.eList.length){erdLayout();erdFit();eInfo()}
  S.needDraw=true;mmDirty=true;bump(.5);if(impVL)impRender();virtRender();
}
function addVirt(v){S.notes.virt=S.notes.virt||[];if(!S.notes.virt.some(x=>vKey(x)===vKey(v)))S.notes.virt.push(v);delete S.notes.rej[vKey(v)];saveNotes();resyncVirt()}
function removeVirt(k){S.notes.virt=(S.notes.virt||[]).filter(x=>vKey(x)!==k);saveNotes();resyncVirt()}
function manualRel(i,ci){
  const n=S.nodes[i],c=n.cols[ci],v=(prompt('Родитель для '+n.t+'.'+c.n+' — введите [схема.]таблица.поле\n(например sales.Customers.CustomerId):')||'').trim();if(!v)return;
  const p=v.split('.');let pn,pc;
  if(p.length>=3){pn=S.nodeByKey.get(p.slice(0,-1).join('.'));pc=p[p.length-1]}
  else if(p.length===2){const ms=S.nodes.filter(x=>x.t.toLowerCase()===p[0].toLowerCase());pn=ms.length===1?ms[0]:null;pc=p[1]}
  if(!pn||!pn.cols.some(x=>x.n.toLowerCase()===pc.toLowerCase())){toast('Не нашёл такую таблицу или поле','err');return}
  addVirt({cs:n.s,ct:n.t,cc:c.n,ps:pn.s,pt:pn.t,pc:pn.cols.find(x=>x.n.toLowerCase()===pc.toLowerCase()).n});toast('Связь добавлена (пунктир)','ok')
}
const GEN=new Set(['id','code','name','number','num','type','date','status','value','description','comment','note','notes','title','text','created','updated','guid','version','flag','order','sort','position','key','data','rowid']);
const intFam=y=>/^(tinyint|smallint|int|bigint)$/.test(y);
const compat=(a,b)=>a===b||(intFam(a)&&intFam(b))||(/char/.test(a)&&/char/.test(b));
const nrm=x=>x.toLowerCase().replace(/[^a-zа-яё0-9]/g,'');
const sing=x=>/ies$/.test(x)?x.slice(0,-3)+'y':/(ss|us|is)$/.test(x)?x:/(ses|xes|ches|shes|zes)$/.test(x)?x.slice(0,-2):/s$/.test(x)?x.slice(0,-1):x;
function detectImplicit(){
  const byName=new Map(),byTable=new Map(),res=[],push=(m,k,t)=>(m.get(k)||m.set(k,[]).get(k)).push(t);
  for(const n of S.nodes){if(n.type==='V')continue;const pk=n.cols.filter(c=>c.pk);if(pk.length!==1)continue;
    const t={n,c:pk[0]};push(byName,pk[0].n.toLowerCase(),t);
    let b=nrm(n.t);const b2=b.replace(/^(tbl|t|dim|ref|dic|dict|cat|spr|sp)(?=.{3})/,'');
    for(const k of new Set([b,b2,sing(b),sing(b2)]))if(k.length>=3)push(byTable,k,t)}
  for(const n of S.nodes){if(n.type==='V')continue;const own=n.cols.filter(c=>c.pk).length;
    for(const c of n.cols){if(c.fk)continue;const nm=c.n.toLowerCase();if(GEN.has(nm))continue;
      let best=null;
      const cand=(t,sc,why)=>{if(t.n===n||!compat(c.y,t.c.y)||(best&&best.score>=sc))return;best={ci:n.i,cc:c.n,pi:t.n.i,pc:t.c.n,score:Math.min(sc,.99),why}};
      const sn=byName.get(nm);
      if(sn&&sn.length<=3&&!(c.pk&&own===1))for(const t of sn)cand(t,.9-(sn.length-1)*.1+(t.n.s===n.s?.03:0),'то же имя, что PK таблицы '+t.n.t);
      const m=/^(.+?)(?:_?id|_?ref|_?key|_?код|_?ид|_?fk)$/.exec(nm)||/^(?:id_?|fk_?)(.+)$/.exec(nm);
      if(m&&m[1].length>=3){const bs=nrm(m[1]),ts=byTable.get(bs)||byTable.get(sing(bs));
        if(ts&&ts.length<=3)for(const t of ts)cand(t,.72+(t.n.s===n.s?.05:0)+(ts.length===1?.06:0),'имя поля указывает на таблицу '+t.n.t)}
      if(best&&best.score>=.6){best.k=vKey({cs:n.s,ct:n.t,cc:c.n,ps:S.nodes[best.pi].s,pt:S.nodes[best.pi].t,pc:best.pc});res.push(best)}}}
  return res.sort((a,b)=>b.score-a.score).slice(0,4000)}
function impRender(){
  const min=+$('#impMin').value,virt=new Set((S.notes.virt||[]).map(vKey));
  S.impView=(S.imp||[]).filter(x=>x.score>=min&&!S.notes.rej[x.k]&&!virt.has(x.k));
  $('#impCnt').textContent=S.imp?'· '+S.impView.length:'';impVL.set(S.impView.length)}
function virtRender(){
  const v=S.notes.virt||[];$('#virtList').innerHTML=v.length?'<div class="phCap">Принятые связи ('+v.length+')</div>'+v.map(x=>`<div class="imp"><div class="im"><b>${esc2(x.ct)}.${esc2(x.cc)}</b> → <b>${esc2(x.pt)}.${esc2(x.pc)}</b></div><button class="miniBtn" data-vr="${esc2(vKey(x))}">✕</button></div>`).join(''):''}
let impVL=null,anReady=false;
function anInit(){
  if(!S.nodes.length)return;
  if(!impVL){impVL=vlist($('#impList'),40,i=>{const x=S.impView[i],c=S.nodes[x.ci],p=S.nodes[x.pi];
    return `<div class="imp" data-i="${i}"><div class="im" title="${esc2(x.why)}"><b>${esc2(c.t)}.${esc2(x.cc)}</b> → <b>${esc2(p.t)}.${esc2(x.pc)}</b> <span class="m2">${Math.round(x.score*100)}%</span></div><button class="miniBtn" data-a="ok" title="Принять">✓</button><button class="miniBtn" data-a="no" title="Отклонить">✕</button></div>`})}
  if(!S.imp){S.imp=detectImplicit()}
  if(S.dlFor!==S.db){S.dlFor=S.db;$('#dlKeys').innerHTML=S.nodes.map(n=>`<option value="${esc2(n.key)}">`).join('')}
  impRender();virtRender();wsRender();tagRender()}
$('#tabAn').onclick=()=>{setSideTab('paneAn','tabAn');anInit()};
$('#impMin').onchange=()=>S.imp&&impRender();
$('#impRun').onclick=()=>{S.imp=detectImplicit();impRender();toast('Найдено кандидатов: '+S.imp.length,'ok')};
$('#impAll').onclick=()=>{const l=(S.impView||[]).filter(x=>x.score>=.9);if(!l.length)return toast('Нет кандидатов ≥90%');
  S.notes.virt=S.notes.virt||[];for(const x of l){const c=S.nodes[x.ci],p=S.nodes[x.pi];S.notes.virt.push({cs:c.s,ct:c.t,cc:x.cc,ps:p.s,pt:p.t,pc:x.pc})}saveNotes();resyncVirt();toast('Принято связей: '+l.length,'ok')};
$('#impList').addEventListener('click',e=>{const row=e.target.closest('.imp');if(!row)return;const x=S.impView[+row.dataset.i];if(!x)return;const a=e.target.dataset.a,c=S.nodes[x.ci],p=S.nodes[x.pi];
  if(a==='ok')addVirt({cs:c.s,ct:c.t,cc:x.cc,ps:p.s,pt:p.t,pc:x.pc});
  else if(a==='no'){S.notes.rej[x.k]=1;saveNotes();impRender()}
  else setLocalCustom([x.ci,x.pi],'Догадка: '+c.t+'.'+x.cc+' → '+p.t)});
$('#virtList').addEventListener('click',e=>{const k=e.target.dataset.vr;if(k)removeVirt(k)});
/* ---- локальный набор произвольных таблиц ---- */
function setLocalCustom(ids,label){
  ids=[...new Set(ids)].filter(i=>S.nodes[i]&&!S.hiddenNodes.has(S.nodes[i].key)).slice(0,300);if(!ids.length)return;
  locSavePos();S.local={root:ids[0],depth:0,dir:'all',label,ids:ids.slice()};S.localSet=new Set(ids);computeRad();
  let cx=0,cy=0;ids.forEach(i=>{cx+=S.px[i];cy+=S.py[i]});cx/=ids.length;cy/=ids.length;
  ids.forEach((v,j)=>{const a=TAU*j/ids.length,r=40+Math.sqrt(ids.length)*45;S.px[v]=cx+Math.cos(a)*r;S.py[v]=cy+Math.sin(a)*r;S.vx[v]=S.vy[v]=0});
  S.gridOk=false;computeVis();locUI();bump(.7);
  S.eRoots=[];S.eList=ids.slice(0,80);S.eIn.fill(0);S.eList.forEach(v=>S.eIn[v]=1);S.eMan.clear();erdLayout();erdFit();eInfo();
  fitView(true);schedFit(600,1500);saveSet()}
function gotoTable(i){if(S.local&&!S.localSet.has(i))focusLocal(i);selectNode(i,true);if(S.vm==='erd'&&!S.eIn[i])erdBuild([i],true,0);centerOn(i,Math.max(S.view.k,.8))}
