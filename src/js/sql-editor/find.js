/* ---------- поиск и замена ---------- */
function edFindOpen(rep){SE.find.on=true;$('#edFindBar').classList.add('on');const sel=edTa.value.slice(edTa.selectionStart,edTa.selectionEnd);if(sel&&!sel.includes('\n'))$('#edFq').value=sel;
  const f=rep&&$('#edFq').value?$('#edFr'):$('#edFq');f.focus();f.select();edFindRun(true)}
function edFindClose(){SE.find.on=false;$('#edFindBar').classList.remove('on');$('#edFind').innerHTML='';edFocus()}
function edFindRun(jump){const q=$('#edFq').value,s=edTa.value,cs=$('#edFc').checked,H=[];
  if(q){const A=cs?s:s.toLowerCase(),Q=cs?q:q.toLowerCase();let i=A.indexOf(Q);while(i>=0&&H.length<5000){H.push(i);i=A.indexOf(Q,i+Q.length)}}
  SE.find.hits=H;SE.find.len=q.length;if(jump){const p=edTa.selectionStart;let k=H.findIndex(x=>x>=p);SE.find.cur=H.length?(k<0?0:k):-1}else if(SE.find.cur>=H.length)SE.find.cur=H.length-1;
  let h='',last=0;H.forEach((p,k)=>{h+=escapeHtml(s.slice(last,p))+`<mark${k===SE.find.cur?' class="cur"':''}>`+escapeHtml(s.slice(p,p+q.length))+'</mark>';last=p+q.length});$('#edFind').innerHTML=h+escapeHtml(s.slice(last));
  $('#edFn').textContent=q?(H.length?`${SE.find.cur+1} / ${H.length}${H.length>=5000?'+':''}`:'нет совпадений'):'';
  if(jump&&SE.find.cur>=0)edFindShow()}
function edFindShow(){const p=SE.find.hits[SE.find.cur];if(p==null)return;edTa.setSelectionRange(p,p+SE.find.len);edEnsure(p);edCaretUI(false);
  $('#edFind').querySelectorAll('mark').forEach((m,k)=>m.classList.toggle('cur',k===SE.find.cur));$('#edFn').textContent=`${SE.find.cur+1} / ${SE.find.hits.length}`}
function edFindGo(d){const H=SE.find.hits;if(!H.length)return;SE.find.cur=(SE.find.cur+d+H.length)%H.length;edFindShow()}
function edReplOne(){const H=SE.find.hits,p=H[SE.find.cur];if(p==null)return;const r=$('#edFr').value;const f=document.activeElement;edReplace(p,p+SE.find.len,r);edFindRun(false);
  const k=SE.find.hits.findIndex(x=>x>=p+r.length);SE.find.cur=SE.find.hits.length?(k<0?0:k):-1;if(SE.find.cur>=0)edFindShow();if(f&&f!==edTa)f.focus()}
function edReplAll(){const q=$('#edFq').value;if(!q||!SE.find.hits.length)return;const r=$('#edFr').value,s=edTa.value,cs=$('#edFc').checked;
  const re=new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'),cs?'g':'gi'),n=SE.find.hits.length,ns=s.replace(re,()=>r);edReplace(0,s.length,ns,0);edFindRun(false);toast('Заменено: '+n,'ok');$('#edFq').focus()}
$('#edFq').addEventListener('input',()=>edFindRun(true));$('#edFc').addEventListener('change',()=>edFindRun(true));
$('#edFq').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();edFindGo(e.shiftKey?-1:1)}else if(e.key==='Tab'&&!e.shiftKey){e.preventDefault();$('#edFr').focus()}});
$('#edFr').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();(e.ctrlKey||e.metaKey)?edReplAll():edReplOne()}});
$('#edFx').onclick=()=>edFindGo(1);$('#edFp').onclick=()=>edFindGo(-1);$('#edFr1').onclick=edReplOne;$('#edFra').onclick=edReplAll;$('#edFclose').onclick=edFindClose;$('#edFindBtn').onclick=()=>SE.find.on?edFindClose():edFindOpen(false);

