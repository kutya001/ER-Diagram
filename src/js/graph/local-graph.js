/* ================= view mode / local graph ================= */
function vmUI(){document.querySelectorAll('#viewSeg button').forEach(b=>b.classList.toggle('on',b.dataset.v===S.vm));
  $('#erdBar').classList.toggle('on',S.vm==='erd');$('#mmWrap').style.display=S.vm==='erd'?'none':'';
  $('#sizeSeg').style.opacity=S.vm==='erd'?.4:1}
function setVM(v,quiet){
  if(S.vm===v)return;S.vSave[S.vm]={...S.view};S.vm=v;vmUI();hideTip();S.hover=-1;saveSet();
  if(v==='erd'){if(S.eList.length){if(S.vSave.erd)S.view={...S.vSave.erd};S.needDraw=true}else if(!quiet)erdAuto()}
  else{if(S.vSave.graph)S.view={...S.vSave.graph};S.needDraw=true;mmDirty=true}
}
document.querySelectorAll('#viewSeg button').forEach(b=>b.onclick=()=>{if(S.nodes.length)setVM(b.dataset.v)});
document.querySelectorAll('#sizeSeg button').forEach(b=>b.onclick=()=>{
  document.querySelectorAll('#sizeSeg button').forEach(x=>x.classList.remove('on'));b.classList.add('on');
  S.sizeBy=b.dataset.sz;if(S.nodes.length){computeRad();bump(.5);S.needDraw=true;mmDirty=true}});
function focusLocal(i){setLocal(i,S.local?S.local.depth:1,S.local?S.local.dir:'all')}
function locSavePos(){if(!S.locSave)S.locSave={px:Float32Array.from(S.px),py:Float32Array.from(S.py),view:{...S.view},alpha:S.alpha}}
function locRestorePos(){const L=S.locSave;S.locSave=null;if(!L||L.px.length!==S.px.length)return false;
  S.px.set(L.px);S.py.set(L.py);S.vx.fill(0);S.vy.fill(0);S.gridOk=false;S.alpha=Math.max(.08,L.alpha||0);return true}
/* раскладка набора кольцами: радиус кольца растёт с числом узлов, чтобы они не слипались */
function locRings(root,m){const rx=S.px[root],ry=S.py[root],by={};for(const [v,d] of m)(by[d]=by[d]||[]).push(v);
  let R=0;for(const d of Object.keys(by).map(Number).sort((a,b)=>a-b)){if(d===0){S.vx[root]=S.vy[root]=0;continue}
    const a=by[d].sort((x,y)=>S.nodes[x].s.localeCompare(S.nodes[y].s)),circ=a.reduce((q,v)=>q+2*S.rad[v]+26,0);
    R=Math.max(R+150+S.rad[root],circ/TAU);a.forEach((v,j)=>{const t=TAU*j/a.length+d*.4;S.px[v]=rx+Math.cos(t)*R;S.py[v]=ry+Math.sin(t)*R;S.vx[v]=S.vy[v]=0})}}
function setLocal(root,depth,dir){
  if(!S.nodes.length)return;
  if(root==null||root<0){const had=!!S.local;S.local=null;S.localSet=null;
    const back=had&&locRestorePos();computeRad();computeVis();locUI();
    if(back){fitView(true);schedFit(400)}else{schedFit(500);bump(.6)}saveSet();return}
  depth=depth||2;dir=dir||'all';locSavePos();
  const m=nbSetOf(root,depth,dir,300);S.local={root,depth,dir};S.localSet=new Set(m.keys());computeRad();
  locRings(root,m);
  S.gridOk=false;computeVis();locUI();bump(.7);
  S.eDepth=depth;S.eDirN=dir;erdBuild([root],false,depth,dir);   // тот же набор таблиц — и в ERD
  fitView(true);schedFit(600,1500);saveSet();
}
function locUI(){const c=$('#locChip');if(!S.local){c.classList.remove('on');refreshTableList();return}
  c.classList.add('on');$('#locNm').textContent=(S.local.label||('Окрестность · '+S.nodes[S.local.root].t))+' · '+S.localSet.size+' табл.';
  $('#locD').querySelector('option[value="0"]').hidden=!S.local.ids;$('#locD').value=String(S.local.depth);$('#locDir').value=S.local.dir;refreshTableList()}
$('#locD').onchange=$('#locDir').onchange=()=>{if(!S.local)return;const d=+$('#locD').value,dir=$('#locDir').value;
  if(S.local.ids){/* набор таблиц (запрос, отчёт, модуль): расширяем весь набор, а не первую таблицу */
    const set=new Set(S.local.ids);if(d>0)for(const r of S.local.ids){for(const v of nbSetOf(r,d,dir,400).keys()){set.add(v);if(set.size>=400)break}if(set.size>=400)break}
    S.local.depth=d;S.local.dir=dir;S.localSet=set;const base=new Set(S.local.ids);let cx=0,cy=0;S.local.ids.forEach(i=>{cx+=S.px[i];cy+=S.py[i]});cx/=S.local.ids.length;cy/=S.local.ids.length;
    const ext=[...set].filter(v=>!base.has(v)),R0=60+Math.sqrt(S.local.ids.length)*60;ext.forEach((v,j)=>{const t=TAU*j/Math.max(1,ext.length),R=R0+140+(j%3)*70;S.px[v]=cx+Math.cos(t)*R;S.py[v]=cy+Math.sin(t)*R;S.vx[v]=S.vy[v]=0});
    S.gridOk=false;computeVis();locUI();bump(.7);fitView(true);schedFit(700,1500);saveSet();return}
  setLocal(S.local.root,d,dir)};
$('#locX').onclick=()=>setLocal(null);

