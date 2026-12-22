/* ---- левая панель: ширина, сворачивание, плотность списка; физика переехала в «Вид» ---- */
(function(){const side=$('#side'),rz=$('#sideRz');let W=314,off=false;
  try{const v=JSON.parse(localStorage.getItem('erdq.side')||'{}');if(v.w)W=clamp(+v.w,240,640);off=!!v.off;S.dense=!!v.dense}catch(e){}
  if(isNarrow())off=true;/* на телефоне сначала граф, список выезжает по кнопке */
  const save=()=>{if(isNarrow())return;try{localStorage.setItem('erdq.side',JSON.stringify({w:W,off,dense:!!S.dense}))}catch(e){}};
  const apply=()=>{side.style.setProperty('--sideW',W+'px');side.classList.toggle('off',off);side.classList.toggle('dense',!!S.dense);$('#trDense').classList.toggle('on',!!S.dense);$('#trDense').textContent=S.dense?'☰ подробно':'≡ компактно';resize();S.needDraw=true;if(typeof mmDirty!=='undefined')mmDirty=true};
  let drag=null;
  rz.addEventListener('mousedown',e=>{e.preventDefault();drag={x:e.clientX,w:side.offsetWidth};rz.classList.add('on');document.body.style.cursor='col-resize'});
  addEventListener('mousemove',e=>{if(!drag)return;W=Math.round(clamp(drag.w+e.clientX-drag.x,240,Math.min(640,innerWidth*.6)));side.style.setProperty('--sideW',W+'px');resize();S.needDraw=true});
  addEventListener('mouseup',()=>{if(!drag)return;drag=null;rz.classList.remove('on');document.body.style.cursor='';save();apply();if(window._tvl)window._tvl.refresh()});
  rz.addEventListener('dblclick',()=>{W=314;save();apply()});
  window.sideToggle=()=>{off=!off;save();apply();if(!off&&window._tvl)window._tvl.refresh()};
  $('#sideTog').onclick=sideToggle;$('#sideOpen').onclick=sideToggle;
  $('#trDense').onclick=()=>{S.dense=!S.dense;save();apply();refreshTableList()};
  $('#vpPhys').onclick=()=>{$('#viewPop').classList.remove('on');if(off)sideToggle();setSideTab('panePhys','tabPhys')};
  $('#phBack').onclick=()=>setSideTab('paneTables','tabTables');
  addEventListener('keydown',e=>{const tg=e.target.tagName;if(tg==='INPUT'||tg==='TEXTAREA'||tg==='SELECT'||e.ctrlKey||e.metaKey||e.altKey||document.querySelector('.mdl.on'))return;if(e.key==='['||e.code==='BracketLeft'){e.preventDefault();sideToggle()}});
  apply()})();
