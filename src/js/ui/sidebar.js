/* ================= sidebar ================= */
let filteredIdx=[];
function buildSidebar(){
  // schemas
  const sl=$('#schemaList');let h='';
  for(const [nm,i] of S.schemaIdx){
    h+=`<div class="schRow" data-s="${escapeHtml(nm)}">
      <span class="dot" style="background:${S.schemaColor[nm]}"></span>
      <span class="nm">${escapeHtml(nm)}</span>
      <span class="cnt">${S.schemaCnt[nm]}</span>
      <button class="eye" title="Показать/скрыть">👁</button></div>`;
  }
  sl.innerHTML=h;
  refreshTableList();
}
function fltActive(){const F=S.flt;return F.rmin!=null||F.rmax!=null||F.cmin!=null||F.cmax!=null||F.lmin!=null||F.lmax!=null||F.note||F.star}
function refreshTableList(){
  if(!S.db)return;
  const q=normS(S.search),F=S.flt,toks=q?q.split(/\s+/).filter(Boolean):[];S.toks=toks;
  const hl=[...toks,...toks.flatMap(t=>t.includes('.')?t.split('.').filter(Boolean):[])];
  filteredIdx=[];
  for(let i=0;i<S.nodes.length;i++){
    const n=S.nodes[i];
    if(S.cust&&!S.cust.has(i))continue;
    if(S.localSet&&!toks.length&&!S.localSet.has(i))continue;
    if(toks.length){const h=hayOf(n);let ok=true;for(const t of toks)if(!h.includes(t)){ok=false;break}if(!ok)continue}
    const nc=n.cols.length,dg=S.deg[i]|0;
    if(F.rmin!=null&&n.rows<F.rmin||F.rmax!=null&&n.rows>F.rmax)continue;
    if(F.cmin!=null&&nc<F.cmin||F.cmax!=null&&nc>F.cmax)continue;
    if(F.lmin!=null&&dg<F.lmin||F.lmax!=null&&dg>F.lmax)continue;
    if(F.note&&!hasNote(n))continue;
    if(F.star&&!isStar(n))continue;
    filteredIdx.push(i);
  }
  S.matchSet=(q||fltActive()||S.cust)?new Set(filteredIdx):null;
  {const fa=$('#fltAct');if(fa)fa.textContent=fltActive()?'· активны':''}
  let rel=null;
  if(S.sel>=0&&nbSet){rel={up:new Set(S.up[S.sel]),dn:new Set(S.dn[S.sel])};
    if(!toks.length){filteredIdx=filteredIdx.filter(i=>nbSet.has(i));if(!filteredIdx.includes(S.sel))filteredIdx.push(S.sel)}}
  const val=F.sort==='rows'?i=>S.nodes[i].rows:F.sort==='cols'?i=>S.nodes[i].cols.length:F.sort==='deg'?i=>S.deg[i]:null;
  filteredIdx.sort((a,b)=>val?(val(a)-val(b))*F.dir||S.nodes[a].key.localeCompare(S.nodes[b].key):S.nodes[a].key.localeCompare(S.nodes[b].key)*F.dir);
  if(rel){const rk=i=>i===S.sel?0:rel.up.has(i)?1:rel.dn.has(i)?2:3;filteredIdx.sort((a,b)=>rk(a)-rk(b))}
  if(S.localSet&&toks.length){const L=S.localSet;filteredIdx.sort((a,b)=>(L.has(a)?0:1)-(L.has(b)?0:1))}
  const fb=$('#focusBar');if(rel&&!toks.length){fb.style.display='flex';$('#fbTxt').textContent='Связи: '+clip(lbl(S.nodes[S.sel]),32)+' · '+(filteredIdx.length-1)}else if(S.local&&!toks.length){fb.style.display='flex';$('#fbTxt').textContent=(S.local.label||'Окрестность · '+S.nodes[S.local.root].t)+' · '+filteredIdx.length}else if(S.cust){fb.style.display='flex';$('#fbTxt').textContent=S.custLabel+' · '+filteredIdx.length}else fb.style.display='none';
  const wrap=$('#tableListScroll');wrap.scrollTop=0;
  const vl=vlist(wrap,S.dense?30:54,pi=>{
    const i=filteredIdx[pi],n=S.nodes[i],ds=descOf(n),nt=(S.notes.tables[n.key]||{}),dmode=S.lab==='desc'&&ds;
    let ch='';if(toks.length&&S.scope==='all'){const nd=hayOf(n,'nd'),miss=toks.filter(t=>!nd.includes(t));
      if(miss.length){const cs=n.cols.filter(c=>{const h=normS(c.n+' '+(S.notes.cols[n.key+'|'+c.n]||c.d||''));return miss.some(t=>h.includes(t))});
        if(cs.length)ch='<span style="font-style:normal;color:#0b6c6e">▸ '+(cs.length>1?'поля':'поле')+':</span> '+cs.slice(0,3).map(c=>'<b style="font-family:var(--mono);font-style:normal">'+hlHtml(c.n,hl)+'</b>'+((S.notes.cols[n.key+'|'+c.n]||c.d)?' — '+hlHtml(S.notes.cols[n.key+'|'+c.n]||c.d,hl):'')).join(', ')+(cs.length>3?' … +'+(cs.length-3):'')}}
    return `<div class="trow${S.sel===i?' sel':''}${isHid(n)?' hid':''}" data-i="${i}">
      <span class="dot" style="background:${S.schemaColor[n.s]||'#999'}"></span>
      <div class="tc"><span class="nm${dmode?' dn':''}">${isStar(n)?'<span style="color:#d9a514">★</span> ':''}${hasNote(n)?'✎ ':''}${hlHtml(dmode?ds:n.t,hl)}</span>
      <span class="st"><b>${compact(n.rows)}</b> стр · <b>${n.cols.length}</b> кол · <b>${S.deg[i]|0}</b> связ${S.selfE&&S.selfE.has(i)?' <span title="есть самосвязь (иерархия)">↺</span>':''} · ${hlHtml(n.s,hl)}</span>
      <span class="ds" title="${escapeHtml(dmode?n.key:(ds||nt.n||''))}">${ch||(dmode?hlHtml(n.key,hl):(ds?hlHtml(ds,hl):(nt.n?'✎ '+hlHtml(nt.n,hl):'')))}</span></div>
      ${rel?(i===S.sel?'<span class="vw" style="background:#f04e23">●</span>':rel.up.has(i)&&rel.dn.has(i)?'<span class="vw">⇄</span>':rel.up.has(i)?'<span class="vw">↖ род.</span>':rel.dn.has(i)?'<span class="vw" style="background:#d9a514">↙ дети</span>':''):''}${isHid(n)?'<span class="vw hidT" title="Скрыта на графе: схема, сама таблица или «скрыть изолированные»">скрыта</span>':''}${n.type==='V'?'<span class="vw">VIEW</span>':''}<span class="rw">${compact(n.rows)}</span></div>`;
  });
  vl.set(filteredIdx.length);wrap.classList.toggle('empty',!filteredIdx.length&&S.nodes.length>0);
  window._tvl=vl;
  $('#fTables').textContent=fmtN(filteredIdx.length)+' / '+fmtN(S.nodes.length)+' табл';
  $('#fCols').textContent=fmtN(S.totalCols)+' кол';
  $('#fFks').textContent=fmtN(S.db.fks.length)+' FK';
}
function tblListRefreshSel(){if(window._tvl)window._tvl.refresh()}
$('#tableListScroll').addEventListener('click',e=>{
  const r=e.target.closest('.trow');if(!r)return;
  const i=+r.dataset.i;if(S.local&&!S.localSet.has(i))focusLocal(i);selectNode(i,true);
  if(S.vm==='erd'&&!S.eIn[i])erdBuild([i],e.shiftKey,e.shiftKey?0:null);
  centerOn(i,Math.max(S.view.k,.7));
  if(isNarrow()&&!$('#side').classList.contains('off'))sideToggle();
});
$('#q').addEventListener('input',()=>{
  S.search=$('#q').value.trim();
  refreshTableList();computeVis();
});
$('#tabTables').onclick=()=>{setSideTab('paneTables','tabTables')};
$('#tabSchemas').onclick=()=>{setSideTab('paneSchemas','tabSchemas')};
$('#tabPhys').onclick=()=>setSideTab('panePhys','tabPhys');
function setSideTab(p,b){document.querySelectorAll('.sidePane').forEach(x=>x.classList.remove('on'));document.querySelectorAll('.sideTabs button').forEach(x=>x.classList.remove('on'));$('#'+p).classList.add('on');$('#'+b).classList.add('on');if(p==='paneSchemas')refreshLegend()}
$('#schemaList').addEventListener('click',e=>{
  const row=e.target.closest('.schRow');if(!row)return;
  const nm=row.dataset.s;
  if(e.target.closest('.eye')||true){
    if(S.hiddenSch.has(nm))S.hiddenSch.delete(nm);else S.hiddenSch.add(nm);
    row.classList.toggle('off',S.hiddenSch.has(nm));
    computeVis();
  }
});
$('#schemaList').addEventListener('dblclick',e=>{
  const row=e.target.closest('.schRow');if(!row)return;
  const nm=row.dataset.s;let best=-1,brows=-1;
  for(let i=0;i<S.nodes.length;i++)if(S.nodes[i].s===nm&&S.nodes[i].rows>brows){brows=S.nodes[i].rows;best=i}
  if(best>=0)centerOn(best,Math.max(S.view.k,.8));
});
$('#schAll').onclick=()=>{S.hiddenSch.clear();document.querySelectorAll('.schRow').forEach(r=>r.classList.remove('off'));computeVis()};
$('#schNone').onclick=()=>{for(const nm of S.schemaIdx.keys())S.hiddenSch.add(nm);document.querySelectorAll('.schRow').forEach(r=>r.classList.add('off'));computeVis()};

function refreshLegend(){
  const cap=$('#legendCap'),box=$('#legend');let h='';cap.parentNode.style.display=S.mode==='schema'?'none':'';
  if(S.mode==='schema'){cap.textContent='Легенда · схемы';
    for(const [nm] of S.schemaIdx)h+=`<div class="lgRow"><span class="sw" style="background:${S.schemaColor[nm]}"></span>${escapeHtml(nm)} <span style="margin-left:auto;color:#9aa8b6">${S.schemaCnt[nm]}</span></div>`;
  }else if(S.mode==='type'){cap.textContent='Легенда · доминирующий тип';
    const names={int:'целые',dec:'точные числ.',float:'float/real',str:'строки',dt:'дата/время',bin:'binary',guid:'GUID',other:'прочее'};
    for(const [c,col] of TYPE_CAT)h+=`<div class="lgRow"><span class="sw" style="background:${col}"></span>${names[c]} <span class="mono" style="margin-left:auto;color:#9aa8b6;font-size:10px">${c}</span></div>`;
  }else if(S.mode==='rows'){cap.textContent='Легенда · объём строк';
    h=`<div class="lgRow" style="gap:4px"><span class="sw" style="background:${rowsColor(0)}"></span><span class="sw" style="background:${rowsColor(.33)}"></span><span class="sw" style="background:${rowsColor(.66)}"></span><span class="sw" style="background:${rowsColor(1)}"></span><span style="margin-left:6px">мало → много (${compact(S.maxRows)})</span></div>`;
  }else{cap.textContent='Легенда · связанность';
    [['изолированные',DEG_COL[0]],['1–2 связи',DEG_COL[1]],['3–6 связей',DEG_COL[2]],['хаб >6',DEG_COL[3]]].forEach(([t,c])=>h+=`<div class="lgRow"><span class="sw" style="background:${c}"></span>${t}</div>`);
  }
  box.innerHTML=h;
}
function updateHiddenChip(){
  const c=$('#chipHidden');
  if(S.hiddenNodes.size){c.style.display='block';c.textContent=`Скрыто узлов: ${S.hiddenNodes.size} — вернуть все`}
  else c.style.display='none';
}
$('#chipHidden').onclick=()=>{S.hiddenNodes.clear();saveNotes();computeVis();toast('Все узлы возвращены','ok')};

