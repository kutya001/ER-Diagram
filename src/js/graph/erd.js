/* ================= ERD ================= */
const EH=34,ER=18,ED=16,EP=8,ETN={int:'целые',dec:'decimal',float:'float',str:'строки',dt:'дата',bin:'binary',guid:'GUID',other:'прочее'};
$('#eLeg').innerHTML=TYPE_CAT.map(([c,col])=>`<span><i style="background:${col}"></i>${ETN[c]}</span>`).join('');
const eDesc=n=>descOf(n),eStrip=n=>S.lab==='desc'?n.key:descOf(n);
function eFmt(c){let t=c.y||'';if(/char|binary/.test(t)&&c.len)t+=c.len<0?'(max)':'('+c.len+')';else if(/decimal|numeric/.test(t)&&c.prec)t+=`(${c.prec},${c.scale||0})`;return t}
function eRows(n){if(S.eCol.has(n.i))return {idx:[],more:0};const a=n.cols,L=S.eCols,w=c=>c.pk?2:c.fk?1:0;
  const ord=a.map((_,i)=>i).sort((x,y)=>w(a[y])-w(a[x])||x-y);
  const lim=L===0?ord.filter(i=>w(a[i])).length:Math.min(L,a.length);
  return {idx:ord.slice(0,lim),more:a.length-lim}}
function eInfo(){$('#eInfo').textContent=S.eList.length+' табл · '+S.eEdges.length+' FK'}
function erdAuto(){let r=S.sel;if(r<0){let bd=-1;for(let i=0;i<S.nodes.length;i++)if(S.vis[i]&&S.deg[i]>bd){bd=S.deg[i];r=i}}if(r>=0)erdBuild([r],false)}
function erdBuild(roots,add,depth,dir){
  const cap=80,set=new Set(add?S.eList:[]);depth=depth==null?S.eDepth:depth;dir=dir||S.eDirN;let cut=false;
  for(const r of roots){for(const v of nbSetOf(r,depth,dir,cap).keys()){if(set.size>=cap&&!set.has(v)){cut=true;break}set.add(v)}}
  if(!add){S.eRoots=roots.slice();S.eMan.clear()}
  S.eList=[...set];S.eIn.fill(0);for(const v of S.eList)S.eIn[v]=1;
  if(cut)toast('ERD ограничен '+cap+' таблицами');
  erdLayout();erdFit();eInfo();S.needDraw=true;
}
function erdRemove(i){S.eList=S.eList.filter(v=>v!==i);S.eIn[i]=0;erdLayout();erdFit();eInfo()}
function goERD(f){setVM('erd',true);f()}
function erdLayout(){
  const L=S.eList,N=L.length;S.eEdges=[];if(!N)return;
  const idx=new Map(L.map((v,i)=>[v,i])),vert=S.eLay==='TB'||S.eLay==='BT',rev=S.eLay==='RL'||S.eLay==='BT';
  for(const v of L){const n=S.nodes[v],r=eRows(n);S.eC[v]=r;const m=new Map();r.idx.forEach((ci,ri)=>m.set(n.cols[ci].n,ri));S.eRow[v]=m;
    let mx=n.t.length+6;for(const ci of r.idx){const c=n.cols[ci];mx=Math.max(mx,c.n.length+eFmt(c).length+6)}
    S.eW[v]=clamp(Math.round(mx*6.9+48),230,460);S.eH[v]=EH+(eDesc(n)?ED:0)+r.idx.length*ER+(r.more?ER:0)+EP}
  const par=L.map(()=>[]),chi=L.map(()=>[]);
  for(const fk of S.db.fks){const a=S.nodeByKey.get(fk.cs+'.'+fk.ct),b=S.nodeByKey.get(fk.ps+'.'+fk.pt);if(!a||!b)continue;
    const ia=idx.get(a.i),ib=idx.get(b.i);if(ia==null||ib==null)continue;S.eEdges.push({c:a.i,p:b.i,fk});
    if(ia!==ib&&!par[ia].includes(ib)){par[ia].push(ib);chi[ib].push(ia)}}
  // слои: родитель (на кого ссылаются) < ребёнок (кто ссылается); циклы разрываются обратными рёбрами DFS
  const st=new Array(N).fill(0),back=new Set(),lv=new Array(N).fill(-1);
  const dfs=u=>{st[u]=1;for(const p of par[u]){if(st[p]===1)back.add(u*1000+p);else if(!st[p])dfs(p)}st[u]=2};
  for(let u=0;u<N;u++)if(!st[u])dfs(u);
  const lvl=u=>{if(lv[u]>=0)return lv[u];lv[u]=0;let m=0;for(const p of par[u])if(!back.has(u*1000+p))m=Math.max(m,lvl(p)+1);return lv[u]=m};
  for(let u=0;u<N;u++)lvl(u);
  for(let u=0;u<N;u++)if(!par[u].length&&chi[u].length)lv[u]=Math.min(...chi[u].map(c=>lv[c]))-1;   // справочники — вплотную к потребителям
  const mn=Math.min(...lv);for(let u=0;u<N;u++)lv[u]-=mn;
  const lay=Array.from({length:Math.max(...lv)+1},()=>[]);for(let u=0;u<N;u++)lay[lv[u]].push(u);
  const nb=u=>par[u].concat(chi[u]),nm=u=>S.nodes[L[u]].t;
  lay.forEach(a=>a.sort((x,y)=>chi[y].length-chi[x].length||nm(x).localeCompare(nm(y))));   // сначала самые «входящие»
  const pos=new Array(N),setPos=()=>lay.forEach(a=>a.forEach((u,i)=>pos[u]=(i+.5)/a.length));setPos();
  for(let it=0;it<6;it++){
    for(const l of (it%2?[...lay.keys()].reverse():[...lay.keys()])){const a=lay[l],key=new Map();
      for(const u of a){const ns=nb(u).filter(v=>it%2?lv[v]>l:lv[v]<l);key.set(u,ns.length?ns.reduce((q,v)=>q+pos[v],0)/ns.length:pos[u])}
      a.sort((x,y)=>key.get(x)-key.get(y));a.forEach((u,i)=>pos[u]=(i+.5)/a.length)}}
  const sa=u=>vert?S.eH[L[u]]:S.eW[L[u]],sb=u=>vert?S.eW[L[u]]:S.eH[L[u]],GA=vert?110:150,GB=vert?60:34;
  /* длинный слой (много детей у одной таблицы) раскладываем в несколько колонок, чтобы ERD не вытягивался в нитку */
  const MAXP=vert?9:6,subN=lay.map(a=>Math.max(1,Math.ceil(a.length/MAXP))),subOf=new Array(N).fill(0),mw=[],GS=44;
  const A_=[];let acc=0;lay.forEach((a,l)=>{const m=Math.max(...a.map(sa));mw[l]=m;A_[l]=acc;acc+=subN[l]*m+(subN[l]-1)*GS+GA});
  const cb=new Array(N);
  lay.forEach((a,l)=>{const per=Math.ceil(a.length/subN[l]);for(let c=0;c<subN[l];c++){const part=a.slice(c*per,(c+1)*per);part.forEach(u=>subOf[u]=c);
    const tot=part.reduce((q,u)=>q+sb(u)+GB,-GB);let y=-tot/2;part.forEach(u=>{cb[u]=y+sb(u)/2;y+=sb(u)+GB})}});
  for(let it=0;it<6;it++){
    for(const l of (it%2?[...lay.keys()].reverse():[...lay.keys()])){const a=lay[l];if(subN[l]>1)continue;
      const want=a.map(u=>{const ns=nb(u).filter(v=>lv[v]!==l);return ns.length?ns.reduce((q,v)=>q+cb[v],0)/ns.length:cb[u]});
      let pb=-1e9;a.forEach((u,i)=>{let top=want[i]-sb(u)/2;if(top<pb+GB)top=pb+GB;cb[u]=top+sb(u)/2;pb=top+sb(u)});
      const dm=(want.reduce((q,w)=>q+w,0)-a.reduce((q,u)=>q+cb[u],0))/a.length;a.forEach(u=>cb[u]+=dm*.7)}}
  for(let u=0;u<N;u++){const l=lv[u];let a=A_[l]+subOf[u]*(mw[l]+GS)+mw[l]/2;if(rev)a=-a;const v=L[u];if(vert){S.ex[v]=cb[u];S.ey[v]=a}else{S.ex[v]=a;S.ey[v]=cb[u]}}
  for(const [i,p] of S.eMan)if(S.eIn[i]){S.ex[i]=p[0];S.ey[i]=p[1]}
}
function erdFit(){
  if(!S.eList.length){S.needDraw=true;return}
  let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;
  for(const v of S.eList){x0=Math.min(x0,S.ex[v]-S.eW[v]/2);x1=Math.max(x1,S.ex[v]+S.eW[v]/2);y0=Math.min(y0,S.ey[v]-S.eH[v]/2);y1=Math.max(y1,S.ey[v]+S.eH[v]/2)}
  const W=vw-(($('#insp').classList.contains('open')||$('#minsp').classList.contains('open'))?400:0);
  const k=clamp(Math.min(W/(x1-x0+140),(vh-90)/(y1-y0+140)),.06,1.1),V=S.vm==='erd'?S.view:(S.vSave.erd=S.vSave.erd||{x:0,y:0,k:1});
  V.k=k;V.x=W/2-(x0+x1)/2*k;V.y=(vh+60)/2-(y0+y1)/2*k;S.needDraw=true;mmDirty=true}
function pickE(mx,my){
  const [wx,wy]=s2w(mx,my),L=S.eList;
  for(let q=L.length-1;q>=0;q--){const i=L[q],w=S.eW[i],h=S.eH[i];
    if(Math.abs(wx-S.ex[i])<=w/2&&Math.abs(wy-S.ey[i])<=h/2){
      const top=S.ey[i]-h/2+EH+(eDesc(S.nodes[i])?ED:0),r=Math.floor((wy-top)/ER),rc=S.eC[i];
      return {i,ci:(wy>=top&&r<rc.idx.length)?rc.idx[r]:-1}}}
  return {i:-1,ci:-1}}
function eRowY(i,name){const r=S.eRow[i].get(name),top=S.ey[i]-S.eH[i]/2;return r==null?top+EH/2:top+EH+(eDesc(S.nodes[i])?ED:0)+r*ER+ER/2}
function eRoute(e,k){
  const c=e.c,p=e.p,vert=S.eLay==='TB'||S.eLay==='BT',cw=S.eW[c],pw=S.eW[p],ch=S.eH[c],ph=S.eH[p],cx=S.ex[c],cy=S.ey[c],px=S.ex[p],py=S.ey[p];
  const sepH=Math.abs(cx-px)>(cw+pw)/2+24,sepV=Math.abs(cy-py)>(ch+ph)/2+24,j=((k%5)-2)*10;
  let x0,y0,x3,y3,dc,dp,off;
  if(c===p){let nl=0,nr=0,si=0,seen=false;
    for(const q of S.eEdges){if(q.c===c&&q.p===c){if(q===e)seen=true;else if(!seen)si++;continue}const o=q.c===c?q.p:q.p===c?q.c:-1;if(o<0)continue;if(S.ex[o]<cx)nl++;else nr++}
    const sd=nr<=nl?1:-1;x0=cx+sd*cw/2;y0=eRowY(c,e.fk.cc);x3=x0;y3=eRowY(p,e.fk.pc);if(Math.abs(y3-y0)<4)y3=y0+ER;dc=dp=[sd,0];off=56+si*20+Math.abs(y3-y0)*.25}
  else if(vert&&sepV){const s=cy>py?-1:1;x0=cx+j;y0=cy+s*ch/2;x3=px+j;y3=py-s*ph/2;dc=[0,s];dp=[0,-s];off=Math.max(40,Math.abs(y3-y0)*.45)}
  else if(sepH){const s=cx>px?-1:1;x0=cx+s*cw/2;y0=eRowY(c,e.fk.cc);x3=px-s*pw/2;y3=eRowY(p,e.fk.pc);dc=[s,0];dp=[-s,0];off=Math.max(40,Math.abs(x3-x0)*.45)}
  else{x0=cx+cw/2;y0=eRowY(c,e.fk.cc);x3=px+pw/2;y3=eRowY(p,e.fk.pc);dc=dp=[1,0];off=60+Math.abs(cy-py)*.15}
  return {kind:(c!==p&&vert&&sepV)?'v':(c!==p&&sepH&&!(vert&&sepV))?'h':'l',x0,y0,x3,y3,c1x:x0+dc[0]*off,c1y:y0+dc[1]*off,c2x:x3+dp[0]*off,c2y:y3+dp[1]*off,dc,dp}}
function eEnds(r,col,lw,ctx=CTX0){
  const {x0,y0,dc,x3,y3,dp}=r,nx=-dc[1],ny=dc[0],qx=-dp[1],qy=dp[0],bx=x0+dc[0]*12,by=y0+dc[1]*12;
  ctx.strokeStyle=col;ctx.fillStyle=col;ctx.lineWidth=lw;ctx.beginPath();
  ctx.moveTo(bx,by);ctx.lineTo(x0+nx*6,y0+ny*6);ctx.moveTo(bx,by);ctx.lineTo(x0,y0);ctx.moveTo(bx,by);ctx.lineTo(x0-nx*6,y0-ny*6);   // «много» у ребёнка
  ctx.moveTo(x3+dp[0]*15+qx*5,y3+dp[1]*15+qy*5);ctx.lineTo(x3+dp[0]*15-qx*5,y3+dp[1]*15-qy*5);ctx.stroke();                         // «один» у родителя
  ctx.beginPath();ctx.moveTo(x3,y3);ctx.lineTo(x3+dp[0]*9+qx*4.5,y3+dp[1]*9+qy*4.5);ctx.lineTo(x3+dp[0]*9-qx*4.5,y3+dp[1]*9-qy*4.5);ctx.fill()}
const CTX0=ctx;
function drawERD(ctx=CTX0){
  const k=S.view.k,sel=S.sel,L=S.eList,[X0,Y0]=s2w(0,0),[X1,Y1]=s2w(vw,vh);
  if(!L.length){ctx.setTransform(dpr,0,0,dpr,0,0);ctx.fillStyle='#5b6b7b';ctx.font='600 15px "IBM Plex Sans",sans-serif';ctx.textAlign='center';
    ctx.fillText('Выберите таблицу в списке слева — или ПКМ по узлу графа → «▦ ERD»',vw/2,vh/2);return}
  const lw=1.3/Math.max(k,.5);ctx.lineJoin='round';
  for(const pass of [0,1]){
    S.eEdges.forEach((e,ei)=>{
      const hot=sel>=0&&(e.c===sel||e.p===sel);if((pass===1)!==hot)return;
      const r=eRoute(e,ei);
      if(Math.max(r.x0,r.x3,r.c1x,r.c2x)<X0||Math.min(r.x0,r.x3,r.c1x,r.c2x)>X1||Math.max(r.y0,r.y3,r.c1y,r.c2y)<Y0||Math.min(r.y0,r.y3,r.c1y,r.c2y)>Y1)return;
      const col=hot?'#f04e23':(sel>=0?'rgba(91,107,123,.28)':'rgba(70,86,102,.75)'),w=hot?lw*1.7:lw;
      ctx.strokeStyle=col;ctx.lineWidth=w;if(e.fk.virt)ctx.setLineDash([7,5]);ctx.beginPath();ctx.moveTo(r.x0,r.y0);
      if(S.eOrtho&&r.kind==='h'){const mx=(r.x0+r.x3)/2;ctx.lineTo(mx,r.y0);ctx.lineTo(mx,r.y3);ctx.lineTo(r.x3,r.y3)}
      else if(S.eOrtho&&r.kind==='v'){const my=(r.y0+r.y3)/2;ctx.lineTo(r.x0,my);ctx.lineTo(r.x3,my);ctx.lineTo(r.x3,r.y3)}
      else ctx.bezierCurveTo(r.c1x,r.c1y,r.c2x,r.c2y,r.x3,r.y3);
      ctx.stroke();ctx.setLineDash([]);eEnds(r,col,w,ctx)})}
  for(const i of L){
    const n=S.nodes[i],w=S.eW[i],h=S.eH[i],x=S.ex[i]-w/2,y=S.ey[i]-h/2;
    if(x>X1||x+w<X0||y>Y1||y+h<Y0)continue;
    const faded=sel>=0&&nbSet&&!nbSet.has(i);ctx.globalAlpha=faded?.5:1;
    ctx.fillStyle='rgba(21,32,43,.14)';ctx.fillRect(x+3,y+4,w,h);ctx.fillStyle='#fff';ctx.fillRect(x,y,w,h);
    ctx.fillStyle=colorOf(i);ctx.fillRect(x,y,w,EH);
    ctx.strokeStyle=i===sel?'#f04e23':'#b9c4cf';ctx.lineWidth=(i===sel?3:1.2)/Math.max(k,.5);ctx.strokeRect(x,y,w,h);
    ctx.textAlign='left';ctx.textBaseline='alphabetic';
    if(k<.3){ctx.fillStyle='#fff';ctx.font='700 22px "JetBrains Mono",monospace';ctx.fillText(clip(lbl(n),Math.floor((w-20)/13)),x+10,y+24);continue}
    const nt=S.notes.tables[n.key]||{};
    ctx.fillStyle='#fff';ctx.font='700 13.5px "JetBrains Mono",monospace';ctx.fillText(clip(lbl(n),Math.floor((w-44)/8.2)),x+10,y+15);
    ctx.font='500 10px "JetBrains Mono",monospace';ctx.fillText(`${S.lab==='desc'&&eDesc(n)?n.s+' · ':n.s+' · '}${compact(n.rows)} стр · ${n.cols.length} кол · ${S.deg[i]|0} связ`,x+10,y+28);
    ctx.font='700 13px sans-serif';ctx.textAlign='right';if(nt.s){ctx.fillStyle='#ffd34d';ctx.fillText('★',x+w-8,y+16)}if(hasNote(n)){ctx.fillStyle='#fff';ctx.fillText('✎',x+w-(nt.s?26:8),y+16)}ctx.textAlign='left';
    let yy=y+EH;const ds=eDesc(n);
    if(ds){ctx.fillStyle='#fff8e6';ctx.fillRect(x+1,yy,w-2,ED);ctx.fillStyle='#8a6410';ctx.font='italic 10px "IBM Plex Sans",sans-serif';ctx.fillText(clip(eStrip(n),Math.floor(w/5.4)),x+8,yy+11);yy+=ED}
    if(k<.5){const rc=S.eC[i];ctx.fillStyle='#e3e8ee';rc.idx.forEach((ci,r)=>{const c=n.cols[ci];ctx.fillStyle=c.pk?'#f3d98a':c.fk?'#bcd0f2':'#e3e8ee';ctx.fillRect(x+8,yy+r*ER+6,Math.min(w-16,(c.n.length+6)*8),7)});continue}
    const rc=S.eC[i],cs=S.notes.cstar||{};
    rc.idx.forEach((ci,r)=>{
      const c=n.cols[ci],ry=yy+r*ER,hv=S.eHov&&S.eHov.i===i&&S.eHov.ci===ci;
      if(hv||r%2){ctx.fillStyle=hv?'#fff1ec':'#f6f8fa';ctx.fillRect(x+1,ry,w-2,ER)}
      if(c.pk||c.fk){ctx.fillStyle=c.pk?'#d9a514':'#3f6fd8';ctx.fillRect(x+7,ry+4,20,10);ctx.fillStyle='#fff';ctx.font='700 8px "JetBrains Mono",monospace';ctx.fillText(c.pk?'PK':'FK',x+10,ry+12)}
      else{ctx.fillStyle=typeColor(c.y);ctx.beginPath();ctx.arc(x+17,ry+9,3.6,0,TAU);ctx.fill()}
      const key=n.key+'|'+c.n,nn=S.notes.cols[key]||c.d;
      ctx.fillStyle=c.pk?'#6b4f00':'#1d2a36';ctx.font=`${c.nul?500:700} 11.5px "JetBrains Mono",monospace`;
      ctx.fillText(c.n+(cs[key]?' ★':'')+(nn?' ✎':''),x+33,ry+13);
      ctx.fillStyle='#7a8896';ctx.font='500 10.5px "JetBrains Mono",monospace';ctx.textAlign='right';ctx.fillText(eFmt(c),x+w-8,ry+13);ctx.textAlign='left'});
    if(rc.more){ctx.fillStyle='#8a97a3';ctx.font='italic 10.5px "IBM Plex Sans",sans-serif';ctx.fillText(`… ещё ${rc.more} полей (ПКМ → показать все)`,x+10,yy+rc.idx.length*ER+13)}
  }
  ctx.globalAlpha=1;$('#zoomLbl').textContent=Math.round(k*100)+'%';
}
function showTipCol(cx,cy,i,ci){
  const n=S.nodes[i],c=n.cols[ci],nn=S.notes.cols[n.key+'|'+c.n]||c.d||'';
  const tdsc=descOf(n);
  tip.innerHTML=`<span class="sch" style="color:${S.schemaColor[n.s]||'#8fa1b3'}">■ ${escapeHtml(n.key)}</span>${tdsc?`<span style="display:block;font-size:11px;color:#c9d6e2;font-style:italic;margin:1px 0 4px">${escapeHtml(clip(tdsc,140))}</span>`:''}<b>${escapeHtml(c.n)}</b>
  <div class="row"><span>${escapeHtml(eFmt(c))}</span>${c.pk?'<span>PK</span>':''}${c.fk?'<span>FK</span>':''}${c.nul?'<span>NULL</span>':'<span>NOT NULL</span>'}${c.idn?'<span>IDENTITY</span>':''}</div>${nn?`<span class="em">${escapeHtml(nn)}</span>`:''}`;
  tip.classList.add('on');const w=tip.offsetWidth,h=tip.offsetHeight;
  tip.style.left=clamp(cx+16,8,innerWidth-w-8)+'px';tip.style.top=clamp(cy+14,8,innerHeight-h-8)+'px'}
// панель ERD
$('#eLay').onchange=e=>{S.eLay=e.target.value;S.eMan.clear();erdLayout();erdFit()};
$('#eCols').onchange=e=>{S.eCols=+e.target.value;erdLayout();erdFit()};
$('#eRebuild').onclick=()=>{S.eMan.clear();erdLayout();erdFit()};
$('#eAdd').onclick=()=>{if(S.sel>=0)erdBuild([S.sel],true,1);else toast('Сначала выберите таблицу')};
$('#eClear').onclick=()=>{S.eList=[];S.eIn.fill(0);S.eEdges=[];S.eRoots=[];eInfo();S.needDraw=true};

