/* ================= tooltip ================= */
const tip=$('#tip');
function showTip(cx,cy,i){
  const n=S.nodes[i];
  const ds=descOf(n),nn=(S.notes.tables[n.key]||{}).n,dm=S.lab==='desc'&&ds;
  tip.innerHTML=`<span class="sch" style="color:${S.schemaColor[n.s]||'#8fa1b3'}">■ ${escapeHtml(n.s)}${dm?' · '+escapeHtml(n.t):''}</span><b>${escapeHtml(dm?clip(ds,90):n.t)}</b>
  <div class="row"><span>строк: ${fmtN(n.rows)}</span><span>колонок: ${n.cols.length}</span><span>связей: ${S.deg[i]|0}</span></div>
  ${ds&&!dm?`<span class="em">${escapeHtml(ds)}</span>`:''}${nn?`<span class="em">✎ ${escapeHtml(clip(nn,140))}</span>`:''}`;
  tip.classList.add('on');
  const w=tip.offsetWidth,h=tip.offsetHeight;
  tip.style.left=clamp(cx+16,8,innerWidth-w-8)+'px';
  tip.style.top=clamp(cy+14,8,innerHeight-h-8)+'px';
}
function hideTip(){tip.classList.remove('on')}
function escapeHtml(s){return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;')}

