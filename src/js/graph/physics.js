/* ================= layout & physics ================= */
function layoutInit(){
  const N=S.nodes.length;
  S.px=new Float32Array(N);S.py=new Float32Array(N);S.vx=new Float32Array(N);S.vy=new Float32Array(N);
  // schema anchors via phyllotaxis; размеры кластеров растут с числом узлов, чтобы плотность оставалась разумной
  const names=[...S.schemaIdx.keys()];
  const bySchema=new Map();
  for(const n of S.nodes)(bySchema.get(n.s)||bySchema.set(n.s,[]).get(n.s)).push(n.i);
  const perNode=N>400?28:16,clR=c=>30+Math.sqrt(c)*perNode;
  let maxR=0;for(const arr of bySchema.values())maxR=Math.max(maxR,clR(arr.length));
  const kA=names.length>1?Math.max(150,maxR*(N>400?1.05:.0)):0;
  S.anchors=new Map();
  names.forEach((nm,i)=>{const r=names.length>1?kA*Math.sqrt(i+.6):0;const a=i*2.39996;S.anchors.set(nm,[r*Math.cos(a),r*Math.sin(a)])});
  for(const [nm,arr] of bySchema){
    const [ax,ay]=S.anchors.get(nm),R=clR(arr.length);
    arr.forEach((ni,j)=>{const rr=R*Math.sqrt((j+.5)/arr.length),aa=j*2.39996;
      S.px[ni]=ax+rr*Math.cos(aa)+(Math.random()-.5)*8;S.py[ni]=ay+rr*Math.sin(aa)+(Math.random()-.5)*8});
  }
  for(const e of S.edges)e.rest=S.rad[e.a]+S.rad[e.b]+80+(e.fks.length>1?10:0);
  S.gridOk=false;
}
let gHead=new Int32Array(1),gNext=new Int32Array(1),gCx=new Int32Array(1),gCy=new Int32Array(1),gMask=0;
function buildGrid(){
  const N=S.nodes.length,vis=S.vis;
  if(gNext.length<N){gNext=new Int32Array(N);gCx=new Int32Array(N);gCy=new Int32Array(N)}
  let M=1;while(M<N*2)M<<=1;if(gHead.length!==M){gHead=new Int32Array(M)}gMask=M-1;gHead.fill(-1);
  const inv=1/CELL;
  for(let i=0;i<N;i++){
    if(!vis[i])continue;
    const cx=Math.floor(S.px[i]*inv),cy=Math.floor(S.py[i]*inv);gCx[i]=cx;gCy[i]=cy;
    const h=((Math.imul(cx,73856093)^Math.imul(cy,19349663))>>>0)&gMask;
    gNext[i]=gHead[h];gHead[h]=i;
  }
  S.gridOk=true;
}
function physTick(){
  const P=S.ph,N=S.nodes.length,al=S.alpha,vis=S.vis,pin=S.pin,px=S.px,py=S.py,vx=S.vx,vy=S.vy,rad=S.rad;
  if(!S.gridOk)buildGrid();
  const R2=P.range*P.range,rep=P.repel,col=P.collide,pad=P.pad,fmax=P.fmax;
  for(let i=0;i<N;i++){
    if(!vis[i])continue;
    const xi=px[i],yi=py[i],cx=gCx[i],cy=gCy[i],ri=rad[i];
    for(let gx=cx-1;gx<=cx+1;gx++)for(let gy=cy-1;gy<=cy+1;gy++){
      let j=gHead[((Math.imul(gx,73856093)^Math.imul(gy,19349663))>>>0)&gMask];
      for(;j>=0;j=gNext[j]){
        if(j<=i||!vis[j]||gCx[j]!==gx||gCy[j]!==gy)continue;
        let dx=px[j]-xi,dy=py[j]-yi,d2=dx*dx+dy*dy;
        if(d2>R2)continue;
        if(d2<.01){dx=Math.random()-.5;dy=Math.random()-.5;d2=dx*dx+dy*dy+.001}
        const d=Math.sqrt(d2);
        let F=rep/d2;const minD=ri+rad[j]+pad;
        if(d<minD)F+=(minD-d)*col;
        if(F>fmax)F=fmax;
        F*=al/d;const fx=dx*F,fy=dy*F;vx[i]-=fx;vy[i]-=fy;vx[j]+=fx;vy[j]+=fy;
      }
    }
  }
  const kL=P.link,dL=P.dist,lD=P.linkDeg,deg=S.deg;
  for(const e of S.edges){
    if(e.self)continue;const a=e.a,b=e.b;if(!(vis[a]&&vis[b]))continue;
    const dx=px[b]-px[a],dy=py[b]-py[a],d=Math.sqrt(dx*dx+dy*dy)||1,rest=rad[a]+rad[b]+dL+(e.fks.length>1?10:0);
    let kk=kL;if(lD)kk/=Math.pow(Math.max(1,Math.min(deg[a],deg[b])),lD);
    const F=(d-rest)*kk*al/d,fx=dx*F,fy=dy*F;
    vx[a]+=fx;vy[a]+=fy;vx[b]-=fx;vy[b]-=fy;
  }
  if(!S.nSch||S.nSch.length!==N){S.nSch=new Int32Array(N);for(let i=0;i<N;i++)S.nSch[i]=S.schemaIdx.get(S.nodes[i].s)|0}
  const names=[...S.schemaIdx.keys()],ax=names.map(n=>S.anchors.get(n)[0]),ay=names.map(n=>S.anchors.get(n)[1]),jt=P.jit*8*al;
  let sg=P.schG*al,cg=P.cenG*al,ox=0,oy=0;
  if(S.localSet){/* окрестность: схемы не растаскивают узлы по всей карте — все тянутся к своему центру */
    let n=0;for(const i of S.localSet)if(vis[i]){ox+=px[i];oy+=py[i];n++}if(n){ox/=n;oy/=n}sg=0;cg=Math.max(P.cenG,.0006)*al}
  for(let i=0;i<N;i++){
    if(!vis[i])continue;
    const q=S.nSch[i];
    vx[i]+=(ax[q]-px[i])*sg-(px[i]-ox)*cg;vy[i]+=(ay[q]-py[i])*sg-(py[i]-oy)*cg;
    if(jt){vx[i]+=(Math.random()-.5)*jt;vy[i]+=(Math.random()-.5)*jt}
  }
  const dm=P.damp,vm=P.vmax,di=drag.i;
  for(let i=0;i<N;i++){
    if(!vis[i])continue;
    if(i===di||pin[i]){vx[i]=0;vy[i]=0;continue}
    vx[i]*=dm;vy[i]*=dm;
    const sp=Math.sqrt(vx[i]*vx[i]+vy[i]*vy[i]);
    if(sp>vm){vx[i]*=vm/sp;vy[i]*=vm/sp}
    px[i]+=vx[i];py[i]+=vy[i];
  }
  S.gridOk=false;
  S.alpha*=P.cool;if(P.eternal&&S.alpha<.03)S.alpha=.03;
}
function bump(a){S.alpha=Math.max(S.alpha,a)}

