/* ================= virtual list ================= */
function vlist(el,rowH,render){
  if(el._vl){const v=el._vl;v.render=render;v.rowH=rowH;return v}
  el.style.overflow='auto';el.style.position='relative';
  const inner=document.createElement('div');inner.style.position='relative';el.appendChild(inner);
  const box=document.createElement('div');box.style.position='absolute';box.style.left=0;box.style.right=0;inner.appendChild(box);
  let n=0,la=-1,lb=-1;
  const api={render,rowH,box,
    set(len){n=len;la=-1;upd(true)},refresh(){la=-1;upd(true)},setH(h){api.rowH=h;la=-1;upd(true)}};
  function upd(force){
    const rh=api.rowH;inner.style.height=n*rh+'px';
    const a=Math.max(0,Math.floor(el.scrollTop/rh)-4),b=Math.min(n,Math.ceil((el.scrollTop+el.clientHeight)/rh)+4);
    if(!force&&a===la&&b===lb)return;la=a;lb=b;
    let h='';for(let i=a;i<b;i++)h+=api.render(i);
    box.style.transform=`translateY(${a*rh}px)`;box.innerHTML=h;
  }
  el.addEventListener('scroll',()=>upd(false),{passive:true});
  el._vl=api;return api;
}

