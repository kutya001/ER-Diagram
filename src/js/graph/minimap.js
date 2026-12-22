/* ================= minimap ================= */
function mmDraw(){
  if(!S.nodes.length)return;
  const W=210,H=150;mmx.setTransform(dpr,0,0,dpr,0,0);
  mmx.fillStyle='#f4f6f9';mmx.fillRect(0,0,W,H);
  let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;
  let cnt=0;for(let i=0;i<S.nodes.length;i++)if(S.vis[i])cnt++;/* масштаб — по видимым таблицам, иначе окрестность превращается в точку */
  for(let i=0;i<S.nodes.length;i++){if(cnt&&!S.vis[i])continue;const x=S.px[i],y=S.py[i];if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y}
  const pad=80;x0-=pad;y0-=pad;x1+=pad;y1+=pad;
  const sc=Math.min(W/(x1-x0),H/(y1-y0));
  const ox=(W-(x1-x0)*sc)/2,oy=(H-(y1-y0)*sc)/2;
  mmDraw.f=[sc,ox,oy,x0,y0];
  const step=Math.max(1,Math.ceil(cnt/3500));let k=0;
  for(let i=0;i<S.nodes.length;i++){
    if(!S.vis[i]||k++%step)continue;
    mmx.fillStyle=colorOf(i);
    mmx.fillRect(ox+(S.px[i]-x0)*sc-1,oy+(S.py[i]-y0)*sc-1,2.2,2.2);
  }
  // viewport
  const [a,b]=s2w(0,0),[c,d]=s2w(vw,vh);
  mmx.strokeStyle='#f04e23';mmx.lineWidth=1.4;
  mmx.strokeRect(ox+(a-x0)*sc,oy+(b-y0)*sc,(c-a)*sc,(d-b)*sc);
}

