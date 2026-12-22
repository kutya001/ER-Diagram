/* ---- верхняя панель: лишнее сворачивается по ступеням f1…f7, пока всё не поместится. Меряем саму панель, а не окно:
   ширина надписей зависит от шрифтов, а они у всех разные ---- */
(function(){const bar=$('#topbar'),badge=$('#dbBadge'),N=7;let raf=0;
  /* пока показан сервер (до f2), строка с базой должна быть видна целиком; дальше хватит начала имени */
  const over=()=>bar.scrollWidth>bar.clientWidth+1||(badge.offsetParent&&(bar.classList.contains('f2')?badge.offsetWidth<Math.min(110,badge.scrollWidth):badge.scrollWidth>badge.clientWidth+1));
  function fit(){for(let k=1;k<=N;k++)bar.classList.remove('f'+k);for(let k=1;k<=N&&over();k++)bar.classList.add('f'+k)}
  const later=()=>{if(!raf)raf=requestAnimationFrame(()=>{raf=0;fit()})};
  new ResizeObserver(later).observe(bar);
  new MutationObserver(L=>{if(L.some(m=>m.target!==bar))later()}).observe(bar,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['class','style']});
  if(document.fonts)document.fonts.ready.then(later);
  fit()})();
