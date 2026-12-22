/* ================= canvas ================= */
const cv=$('#cv'),ctx=cv.getContext('2d');
const mm=$('#mm'),mmx=mm.getContext('2d');
let vw=0,vh=0,dpr=1,mmDirty=true;
function resize(){
  const r=$('#stage').getBoundingClientRect();
  vw=r.width;vh=r.height;dpr=window.devicePixelRatio||1;
  cv.width=vw*dpr;cv.height=vh*dpr;cv.style.width=vw+'px';cv.style.height=vh+'px';
  mm.width=210*dpr;mm.height=150*dpr;
  S.needDraw=true;mmDirty=true;
}
window.addEventListener('resize',resize);

function s2w(sx,sy){return [(sx-S.view.x)/S.view.k,(sy-S.view.y)/S.view.k]}
let nbSet=null;
function computeNb(){
  nbSet=null;
  if(S.sel>=S.nodes.length)S.sel=-1;
  if(S.sel<0)return;
  nbSet=new Set([S.sel]);
  const up=S.nbMode!=='dn',dn=S.nbMode!=='up';
  for(const {o,e} of S.adj[S.sel]){
    const ee=S.edges[e],sa=ee.a===S.sel,iAmChild=sa?ee.ab:ee.ba,iAmPar=sa?ee.ba:ee.ab;
    if((iAmChild&&up)||(iAmPar&&dn))nbSet.add(o);
  }
}
function draw(){
  if(!S.nodes.length)return;
  const k=S.view.k;
  ctx.setTransform(dpr,0,0,dpr,0,0);
  ctx.fillStyle='#e9edf2';ctx.fillRect(0,0,vw,vh);
  ctx.translate(S.view.x,S.view.y);ctx.scale(k,k);
  // dot grid
  if(k>.16){
    const step=64,wr=s2w(0,0),wr2=s2w(vw,vh);
    ctx.fillStyle='rgba(24,36,48,.10)';
    const x0=Math.floor(wr[0]/step)*step,y0=Math.floor(wr[1]/step)*step;
    if(((wr2[0]-wr[0])/step)*((wr2[1]-wr[1])/step)<9000)
    for(let x=x0;x<wr2[0];x+=step)for(let y=y0;y<wr2[1];y+=step)ctx.fillRect(x-1/k,y-1/k,2/k,2/k);
  }
  if(S.vm==='erd'){drawERD();return}
  const dim=S.sel>=0||!!S.modHL;
  const wl=Math.max(.6,1)*S.ph.ew/k;
  const [wlx0,wly0]=s2w(0,0),[wlx1,wly1]=s2w(vw,vh);
  // edges
  ctx.lineWidth=wl;
  ctx.strokeStyle=dim?`rgba(90,105,120,${S.ph.ea*.2})`:`rgba(90,105,120,${S.ph.ea})`;
  ctx.beginPath();
  const hotEdges=[],virtEdges=[];
  const selfLoop=i=>{const r=S.rad[i],lr=Math.max(r*.62,5),cx=S.px[i]+r*.65+lr*.45,cy=S.py[i]-r*.65-lr*.45;ctx.moveTo(cx+lr,cy);ctx.arc(cx,cy,lr,0,TAU)};
  for(let ei=0;ei<S.edges.length;ei++){
    const e=S.edges[ei];if(!(S.vis[e.a]&&S.vis[e.b]))continue;
    const isHot=dim&&(e.a===S.sel||e.b===S.sel)||(ei===S.hlEdge);
    if(isHot){hotEdges.push(ei);continue}
    if(e.virt){virtEdges.push(ei);continue}
    if(e.self){selfLoop(e.a);continue}
    const x1=S.px[e.a],y1=S.py[e.a],x2=S.px[e.b],y2=S.py[e.b];
    if(Math.max(x1,x2)<wlx0||Math.min(x1,x2)>wlx1||Math.max(y1,y2)<wly0||Math.min(y1,y2)>wly1)continue;
    ctx.moveTo(x1,y1);
    if(k>.3&&Math.abs(e.curve)>.02){const mx=(x1+x2)/2-(y2-y1)*e.curve,my=(y1+y2)/2+(x2-x1)*e.curve;ctx.quadraticCurveTo(mx,my,x2,y2)}
    else ctx.lineTo(x2,y2);
  }
  ctx.stroke();
  if(virtEdges.length){ctx.setLineDash([7/k,5/k]);ctx.strokeStyle=dim?'rgba(15,139,141,.15)':'rgba(15,139,141,.8)';ctx.lineWidth=1.5*S.ph.ew/k;ctx.beginPath();
    for(const ei of virtEdges){if(S.edges[ei].self){selfLoop(S.edges[ei].a);continue}const e=S.edges[ei],x1=S.px[e.a],y1=S.py[e.a],x2=S.px[e.b],y2=S.py[e.b];ctx.moveTo(x1,y1);
      if(Math.abs(e.curve)>.02)ctx.quadraticCurveTo((x1+x2)/2-(y2-y1)*e.curve,(y1+y2)/2+(x2-x1)*e.curve,x2,y2);else ctx.lineTo(x2,y2)}
    ctx.stroke();ctx.setLineDash([])}
  // hot edges
  for(const ei of hotEdges){
    const e=S.edges[ei];
    ctx.strokeStyle=ei===S.hlEdge?'#0f8b8d':'#f04e23';
    ctx.lineWidth=Math.max(1.6,2)/k;
    ctx.beginPath();
    if(e.self)selfLoop(e.a);
    else{const x1=S.px[e.a],y1=S.py[e.a],x2=S.px[e.b],y2=S.py[e.b];
      ctx.moveTo(x1,y1);
      if(Math.abs(e.curve)>.02)ctx.quadraticCurveTo((x1+x2)/2-(y2-y1)*e.curve,(y1+y2)/2+(x2-x1)*e.curve,x2,y2);
      else ctx.lineTo(x2,y2)}
    ctx.stroke();
  }
  // arrows child->parent (many -> one)
  if(($('#tgArr').classList.contains('on')&&k>.5)||hotEdges.length){
    ctx.fillStyle=dim?'rgba(90,105,120,.08)':'rgba(70,84,98,.55)';
    const ar1=(a,b)=>{const x1=S.px[a],y1=S.py[a],x2=S.px[b],y2=S.py[b];
      const dx=x2-x1,dy=y2-y1,d=Math.sqrt(dx*dx+dy*dy)||1;
      const t=1-(S.rad[b]+12)/d;if(t<=0||t>1)return;
      const px=x1+dx*t,py=y1+dy*t,ux=dx/d,uy=dy/d,s=Math.max(5,6)/Math.sqrt(k);
      ctx.beginPath();ctx.moveTo(px+ux*s,py+uy*s);ctx.lineTo(px-uy*s*.6,py+ux*s*.6);ctx.lineTo(px+uy*s*.6,py-ux*s*.6);ctx.fill()};
    const drawAr=e=>{if(e.self)return;if(e.ab)ar1(e.a,e.b);if(e.ba)ar1(e.b,e.a)};
    if(dim||S.hlEdge>=0){for(const ei of hotEdges){ctx.fillStyle=ei===S.hlEdge?'#0f8b8d':'#f04e23';drawAr(S.edges[ei]);ctx.fillStyle=dim?'rgba(90,105,120,.08)':'rgba(70,84,98,.55)'}}
    else if($('#tgArr').classList.contains('on')&&k>.5){for(const ei of hotEdges)drawAr(S.edges[ei]);
      for(let ei=0;ei<S.edges.length;ei++){const e=S.edges[ei];if(hotEdges.includes(ei))continue;if(S.vis[e.a]&&S.vis[e.b])drawAr(e)}}
  }
  // nodes
  ctx.lineWidth=wl;let lastC='',lastA=-1;const hasStars=S.stars.size>0;
  for(let i=0;i<S.nodes.length;i++){
    if(!S.vis[i])continue;
    const x=S.px[i],y=S.py[i],r=S.rad[i];
    if(x+r<wlx0||x-r>wlx1||y+r<wly0||y-r>wly1)continue;
    const faded=(dim&&(nbSet?!nbSet.has(i):!!(S.modHL&&!S.modHL.has(i))))||(S.localSet&&S.search&&S.matchSet&&!S.matchSet.has(i)&&i!==S.sel),al=faded?(S.localSet?.42:.14):1;
    if(al!==lastA){ctx.globalAlpha=al;lastA=al}
    const c=colorOf(i),n=S.nodes[i];
    if(r*k<2.4&&i!==S.sel&&!S.eIn[i]&&!S.pin[i]&&!(hasStars&&S.stars.has(n.key))){
      const w=Math.max(2*r,2.4/k);if(c!==lastC){ctx.fillStyle=c;lastC=c}ctx.fillRect(x-w/2,y-w/2,w,w);continue}
    ctx.fillStyle=c;lastC='';
    ctx.beginPath();ctx.arc(x,y,r,0,TAU);ctx.fill();
    if(r*k>=4){ctx.strokeStyle='rgba(18,28,38,.55)';ctx.stroke()}
    if(S.eIn[i]){ctx.strokeStyle='#0f8b8d';ctx.lineWidth=2.2/k;ctx.beginPath();ctx.arc(x,y,r+3/k,0,TAU);ctx.stroke();ctx.lineWidth=wl}
    if(hasStars&&S.stars.has(n.key)){ctx.fillStyle='#d9a514';ctx.beginPath();ctx.arc(x+r*.75,y-r*.75,Math.max(3,r*.34),0,TAU);ctx.fill()}
    if(S.pin[i]){ctx.fillStyle='#15202b';ctx.beginPath();ctx.arc(x,y,Math.max(1.6,r*.2),0,TAU);ctx.fill()}
    if(n.type==='V'){ctx.setLineDash([3/k,3/k]);ctx.strokeStyle='rgba(255,255,255,.85)';ctx.beginPath();ctx.arc(x,y,r*.62,0,TAU);ctx.stroke();ctx.setLineDash([])}
  }
  ctx.globalAlpha=1;
  // selection ring
  if(S.sel>=0){const x=S.px[S.sel],y=S.py[S.sel],r=S.rad[S.sel];
    ctx.strokeStyle='#f04e23';ctx.lineWidth=2.6/k;ctx.beginPath();ctx.arc(x,y,r+4/k,0,TAU);ctx.stroke();
    ctx.strokeStyle='rgba(240,78,35,.3)';ctx.lineWidth=7/k;ctx.beginPath();ctx.arc(x,y,r+8/k,0,TAU);ctx.stroke()}
  if(S.modHL){for(const [i,rw] of S.modHL){if(!S.vis[i])continue;const x=S.px[i],y=S.py[i],r=S.rad[i];
    ctx.strokeStyle=rw==='trg'?'#c8316e':rw==='self'?'#15202b':RW_C[rw]||'#7d8a98';ctx.lineWidth=3/k;ctx.beginPath();ctx.arc(x,y,r+4/k,0,TAU);ctx.stroke()}}
  // labels
  if($('#tgLbl').classList.contains('on')){
    const fs=clamp(11/k,3,60);
    ctx.font=`600 ${fs}px "JetBrains Mono",monospace`;ctx.textAlign='center';ctx.textBaseline='top';
    /* подписи без наложений: приоритет — выбранная, наведённая, соседи, затем крупные таблицы */
    const occ=new Map(),CS=90,vx=S.view.x,vy=S.view.y,done=new Uint8Array(S.nodes.length);
    const hitOcc=(x0,y0,x1,y1)=>{for(let cx=Math.floor(x0/CS);cx<=Math.floor(x1/CS);cx++)for(let cy=Math.floor(y0/CS);cy<=Math.floor(y1/CS);cy++){const a=occ.get(cx*7919+cy);if(a)for(const r of a)if(r[0]<x1&&r[2]>x0&&r[1]<y1&&r[3]>y0)return true}return false};
    const putOcc=r=>{for(let cx=Math.floor(r[0]/CS);cx<=Math.floor(r[2]/CS);cx++)for(let cy=Math.floor(r[1]/CS);cy<=Math.floor(r[3]/CS);cy++){const k2=cx*7919+cy;(occ.get(k2)||occ.set(k2,[]).get(k2)).push(r)}};
    let budget=700;
    const drawLbl=(i,strong,force)=>{
      if(done[i]||budget<=0)return;const n=S.nodes[i];if(!n)return;const x=S.px[i],y=S.py[i]+S.rad[i]+4/k;
      if(x<wlx0-50||x>wlx1+50||y<wly0-30||y>wly1+30)return;budget--;
      const tt=S.lab==='desc'?clip(lbl(n),34):n.t,w=ctx.measureText(tt).width*k,sx=x*k+vx,sy=y*k+vy,r=[sx-w/2-3,sy-1,sx+w/2+3,sy+fs*k+1];
      if(!force&&hitOcc(r[0],r[1],r[2],r[3]))return;putOcc(r);done[i]=1;
      if(strong){ctx.lineWidth=3.5/k;ctx.strokeStyle='rgba(233,237,242,.95)';ctx.strokeText(tt,x,y)}
      ctx.fillStyle=strong?'#101a24':'rgba(28,39,51,.85)';
      ctx.fillText(tt,x,y);
    };
    if(S.sel>=0&&S.vis[S.sel])drawLbl(S.sel,true,true);
    if(S.hover>=0&&S.vis[S.hover])drawLbl(S.hover,true,true);
    if(nbSet){const a=[...nbSet].filter(i=>S.vis[i]).sort((x,y)=>S.rank[x]-S.rank[y]);for(const i of a)drawLbl(i,true)}
    if(S.modHL){const a=[...S.modHL.keys()].filter(i=>S.vis[i]).sort((x,y)=>S.rank[x]-S.rank[y]);for(const i of a)drawLbl(i,true)}
    if(!dim){const lim=S.rankArr.length;for(let q=0;q<lim&&budget>0;q++){const i=S.rankArr[q];if(S.vis[i])drawLbl(i,k>1.05)}}
    else if(k>.6){budget=Math.min(budget,120);ctx.globalAlpha=.45;for(let q=0;q<S.rankArr.length&&budget>0;q++){const i=S.rankArr[q];if(S.vis[i])drawLbl(i,false)}ctx.globalAlpha=1}
  }
  $('#zoomLbl').textContent=Math.round(k*100)+'%';
}

