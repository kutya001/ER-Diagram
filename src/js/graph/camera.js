/* ================= camera & interactions ================= */
const drag={i:-1,pan:false,moved:false,sx:0,sy:0,ox:0,oy:0,vx0:0,vy0:0};
cv.addEventListener('wheel',e=>{cancelFit();
  e.preventDefault();
  const rect=cv.getBoundingClientRect(),mx=e.clientX-rect.left,my=e.clientY-rect.top;
  const nk=clamp(S.view.k*Math.exp(-e.deltaY*.0012),.04,8);
  S.view.x=mx-(mx-S.view.x)*nk/S.view.k;S.view.y=my-(my-S.view.y)*nk/S.view.k;S.view.k=nk;
  S.needDraw=true;mmDirty=true;
},{passive:false});
const PX=()=>S.vm==='erd'?S.ex:S.px,PY=()=>S.vm==='erd'?S.ey:S.py;
cv.addEventListener('mousedown',e=>cancelFit());
cv.addEventListener('mousedown',e=>{
  if(e.button!==0)return;
  const rect=cv.getBoundingClientRect(),mx=e.clientX-rect.left,my=e.clientY-rect.top;
  drag.sx=mx;drag.sy=my;drag.moved=false;
  const i=S.vm==='erd'?pickE(mx,my).i:pick(mx,my);
  if(i>=0){drag.i=i;const [wx,wy]=s2w(mx,my);drag.ox=wx-PX()[i];drag.oy=wy-PY()[i];cv.classList.add('grabbing')}
  else{drag.pan=true;drag.vx0=S.view.x;drag.vy0=S.view.y;cv.classList.add('grabbing')}
});
window.addEventListener('mousemove',e=>{
  const rect=cv.getBoundingClientRect(),mx=e.clientX-rect.left,my=e.clientY-rect.top;
  if(Math.abs(mx-drag.sx)+Math.abs(my-drag.sy)>4)drag.moved=true;
  if(drag.i>=0){const [wx,wy]=s2w(mx,my);PX()[drag.i]=wx-drag.ox;PY()[drag.i]=wy-drag.oy;
    if(S.vm==='erd')S.eMan.set(drag.i,[S.ex[drag.i],S.ey[drag.i]]);
    if(S.vm==='graph'){S.vx[drag.i]=0;S.vy[drag.i]=0;S.gridOk=false;bump(.22);mmDirty=true}S.needDraw=true;hideTip();return}
  if(drag.pan){S.view.x=drag.vx0+(mx-drag.sx);S.view.y=drag.vy0+(my-drag.sy);S.needDraw=true;mmDirty=true;return}
  if(!S.nodes.length||e.target!==cv)return;
  if(S.vm==='erd'){const p=pickE(mx,my);
    if(p.i!==S.hover||!S.eHov||S.eHov.ci!==p.ci){S.hover=p.i;S.eHov=p.i>=0?p:null;S.needDraw=true}
    cv.classList.toggle('point',p.i>=0);
    if(p.i<0)hideTip();else if(p.ci>=0)showTipCol(e.clientX,e.clientY,p.i,p.ci);else showTip(e.clientX,e.clientY,p.i);return}
  const i=pick(mx,my);
  if(i!==S.hover){S.hover=i;S.needDraw=true}
  cv.classList.toggle('point',i>=0);
  if(i>=0)showTip(e.clientX,e.clientY,i);else hideTip();
});
window.addEventListener('mouseup',e=>{
  const wasNode=drag.i>=0,wasPan=drag.pan,i=drag.i;
  drag.i=-1;drag.pan=false;cv.classList.remove('grabbing');
  if(!drag.moved){
    if(wasNode)selectNode(i,true);
    else if(wasPan){selectNode(-1,false)}
  }else if(wasNode&&S.vm==='graph')bump(.15);
});
cv.addEventListener('dblclick',e=>{
  const rect=cv.getBoundingClientRect(),mx=e.clientX-rect.left,my=e.clientY-rect.top;
  if(S.vm==='erd'){const p=pickE(mx,my);if(p.i>=0)focusLocal(p.i);else erdFit();return}
  const i=pick(mx,my);
  if(i>=0)centerOn(i,Math.max(S.view.k,1.5));else fitView(true);
});
function pick(mx,my,tol){
  if(!S.nodes.length)return -1;
  if(!S.gridOk)buildGrid();
  const [wx,wy]=s2w(mx,my);
  const cx=Math.floor(wx/CELL),cy=Math.floor(wy/CELL);
  let best=-1,bd=1e9;
  for(let gx=cx-1;gx<=cx+1;gx++)for(let gy=cy-1;gy<=cy+1;gy++){
    for(let j=gHead[((Math.imul(gx,73856093)^Math.imul(gy,19349663))>>>0)&gMask];j>=0;j=gNext[j]){
      if(gCx[j]!==gx||gCy[j]!==gy||!S.vis[j])continue;
      const dx=S.px[j]-wx,dy=S.py[j]-wy,d=Math.sqrt(dx*dx+dy*dy)-S.rad[j];
      if(d<Math.max(6,(tol||6)/S.view.k)&&d<bd){bd=d;best=j}}
  }
  return best;
}
/* часть сцены, не закрытая карточкой: на телефоне карточка снизу, на широком экране — справа */
function freeBox(){const p=['#insp','#minsp'].map(s=>$(s)).find(x=>x.classList.contains('open'));if(!p)return {w:vw,h:vh};
  return isNarrow()?{w:vw,h:vh-Math.min(p.offsetHeight,vh*.75)}:{w:vw-Math.min(p.offsetWidth+8,vw*.75),h:vh}}
function centerOn(i,kTarget){
  const k=kTarget||S.view.k;S.view.k=k;
  S.view.x=vw/2-PX()[i]*k;S.view.y=(isNarrow()?freeBox().h:vh)/2-PY()[i]*k;
  S.needDraw=true;mmDirty=true;
}
let fitTimers=[];
function schedFit(...ms){cancelFit();for(const t of ms)fitTimers.push(setTimeout(()=>fitView(true),t))}
function cancelFit(){fitTimers.forEach(clearTimeout);fitTimers=[]}
function fitView(anim){
  if(!S.nodes.length)return;
  if(S.vm==='erd'){erdFit();return}
  let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9,any=false;
  for(let i=0;i<S.nodes.length;i++){if(!S.vis[i])continue;any=true;
    const r=S.rad[i];if(S.px[i]-r<x0)x0=S.px[i]-r;if(S.px[i]+r>x1)x1=S.px[i]+r;
    if(S.py[i]-r<y0)y0=S.py[i]-r;if(S.py[i]+r>y1)y1=S.py[i]+r}
  if(!any)return;
  const {w:W,h:H}=freeBox(),pad=isNarrow()?50:160;
  const k=clamp(Math.min(W/(x1-x0+pad),H/(y1-y0+pad)),.04,1.6);
  S.view.k=k;S.view.x=W/2-(x0+x1)/2*k;S.view.y=H/2-(y0+y1)/2*k;
  S.needDraw=true;mmDirty=true;
}
$('#hudIn').onclick=()=>{S.view.k=clamp(S.view.k*1.35,.04,8);S.needDraw=true;mmDirty=true};
$('#hudOut').onclick=()=>{S.view.k=clamp(S.view.k/1.35,.04,8);S.needDraw=true;mmDirty=true};
$('#hudFit').onclick=()=>fitView(true);
mm.addEventListener('mousedown',e=>{
  const r=mm.getBoundingClientRect(),f=mmDraw.f;if(!f)return;
  const [sc,ox,oy,x0,y0]=f;
  const wx=(e.clientX-r.left-ox)/sc+x0,wy=(e.clientY-r.top-oy)/sc+y0;
  S.view.x=vw/2-wx*S.view.k;S.view.y=vh/2-wy*S.view.k;S.needDraw=true;mmDirty=true;
});

