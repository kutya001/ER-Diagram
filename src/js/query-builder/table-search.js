/* --- автодополнение таблиц --- */
const qbAcEl=$('#qbAc');let qbAcInp=null,qbAcCb=null,qbAcSel=0,qbAcL=[];
function qbAcSearch(q){
  q=normS(q.trim());const tk=q.split(/\s+/).filter(Boolean),out=[];
  if(!tk.length){return S.rankArr.slice(0,12).map(i=>S.nodes[i])}
  for(const n of S.nodes){if(S.hiddenNodes.has(n.key))continue;const h=hayOf(n,'nd');if(!tk.every(t=>h.includes(t)))continue;
    const nm=n.t.toLowerCase();out.push({n,sc:nm===q?0:nm.startsWith(tk[0])?1:nm.includes(tk[0])?2:3});if(out.length>400)break}
  out.sort((a,b)=>a.sc-b.sc||b.n.rows-a.n.rows);return out.slice(0,14).map(x=>x.n)}
function qbAcShow(inp,cb){
  qbAcInp=inp;qbAcCb=cb;qbAcL=qbAcSearch(inp.value);qbAcSel=0;
  if(!qbAcL.length){qbAcHide();return}
  qbAcEl.innerHTML=qbAcL.map((n,k)=>`<div class="it${k===0?' on':''}" data-k="${k}"><span style="color:${S.schemaColor[n.s]||'#333'}">●</span>${escapeHtml(n.key)}<small>${escapeHtml(descOf(n))}</small></div>`).join('');
  const r=inp.getBoundingClientRect();qbAcEl.style.left=r.left+'px';qbAcEl.style.top=(r.bottom+3)+'px';qbAcEl.style.minWidth=Math.max(300,r.width)+'px';qbAcEl.classList.add('on')}
function qbAcHide(){qbAcEl.classList.remove('on');qbAcInp=null}
function qbAcPick(k){const n=qbAcL[k];if(!n)return;const cb=qbAcCb;qbAcHide();cb(n)}
function qbAcBind(inp,cb){
  inp.addEventListener('input',()=>qbAcShow(inp,cb));
  inp.addEventListener('focus',()=>{if(inp.value.trim())qbAcShow(inp,cb)});
  inp.addEventListener('click',()=>{if(!qbAcEl.classList.contains('on'))qbAcShow(inp,cb)});
  inp.addEventListener('blur',()=>setTimeout(()=>{if(qbAcInp===inp)qbAcHide()},150));
  inp.addEventListener('keydown',e=>{
    if(!qbAcEl.classList.contains('on')||qbAcInp!==inp){if(e.key==='Enter'&&inp.id!=='qbAdd'){e.preventDefault();$('#qbGo').click()}else if(e.key==='ArrowDown')qbAcShow(inp,cb);return}
    if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();qbAcSel=clamp(qbAcSel+(e.key==='ArrowDown'?1:-1),0,qbAcL.length-1);[...qbAcEl.children].forEach((c,k)=>c.classList.toggle('on',k===qbAcSel));qbAcEl.children[qbAcSel].scrollIntoView({block:'nearest'})}
    else if(e.key==='Enter'){e.preventDefault();qbAcPick(qbAcSel)}
    else if(e.key==='Escape'){e.stopPropagation();qbAcHide()}})}
qbAcEl.addEventListener('mousedown',e=>{e.preventDefault();const it=e.target.closest('.it');if(it)qbAcPick(+it.dataset.k)});

