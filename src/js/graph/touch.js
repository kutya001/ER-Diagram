/* ================= граф и ERD пальцем: сдвиг, масштаб двумя пальцами, касание, долгое нажатие ================= */
(function(){let T=null,hold=0,tap=null;
  const at=t=>{const r=cv.getBoundingClientRect();return [t.clientX-r.left,t.clientY-r.top]};
  const hit=(x,y)=>S.vm==='erd'?pickE(x,y):{i:pick(x,y,22),ci:-1};/* палец толще курсора: ищем узел в радиусе 22 px */
  const pan=(t,moved)=>{const [x,y]=at(t);T={n:1,x,y,vx:S.view.x,vy:S.view.y,moved:!!moved}};
  const pinch=L=>{const a=at(L[0]),b=at(L[1]),x=(a[0]+b[0])/2,y=(a[1]+b[1])/2;return {x,y,d:Math.max(20,Math.hypot(a[0]-b[0],a[1]-b[1]))}};
  cv.addEventListener('touchstart',e=>{if(!S.nodes.length)return;e.preventDefault();cancelFit();hideTip();hideCtx();clearTimeout(hold);if(document.activeElement)document.activeElement.blur();
    if(e.touches.length===1){pan(e.touches[0]);const {clientX,clientY}=e.touches[0];
      hold=setTimeout(()=>{if(!T||T.n!==1||T.moved)return;T.moved=true;const p=hit(T.x,T.y);if(navigator.vibrate)navigator.vibrate(15);canvasMenu(p.i,p.ci,clientX,clientY)},480)}
    else if(e.touches.length===2)T=Object.assign(pinch(e.touches),{n:2,k:S.view.k,vx:S.view.x,vy:S.view.y})},{passive:false});
  cv.addEventListener('touchmove',e=>{if(!T)return;e.preventDefault();
    if(T.n===2&&e.touches.length>=2){const p=pinch(e.touches),k=clamp(T.k*p.d/T.d,.04,8);S.view.k=k;S.view.x=p.x-(T.x-T.vx)*k/T.k;S.view.y=p.y-(T.y-T.vy)*k/T.k}
    else if(T.n===1){const [x,y]=at(e.touches[0]);if(!T.moved&&Math.hypot(x-T.x,y-T.y)<9)return;
      if(!T.moved){T.moved=true;clearTimeout(hold)}S.view.x=T.vx+x-T.x;S.view.y=T.vy+y-T.y}
    S.needDraw=true;mmDirty=true},{passive:false});
  const end=e=>{if(!T)return;e.preventDefault();clearTimeout(hold);if(e.touches.length===1){pan(e.touches[0],true);return}if(e.touches.length)return;
    const t=T;T=null;if(t.n!==1||t.moved||e.type==='touchcancel')return;
    const now=Date.now();if(tap&&now-tap.t<320&&Math.hypot(t.x-tap.x,t.y-tap.y)<30){tap=null;/* двойное касание — приблизить */
      const k=clamp(S.view.k*1.8,.04,8);S.view.x=t.x-(t.x-S.view.x)*k/S.view.k;S.view.y=t.y-(t.y-S.view.y)*k/S.view.k;S.view.k=k;S.needDraw=true;mmDirty=true;return}
    tap={t:now,x:t.x,y:t.y};const p=hit(t.x,t.y);
    if(p.i>=0){selectNode(p.i,true);if(p.ci>=0)focusCol(p.ci);
      /* карточка не должна закрыть выбранную таблицу */
      const F=freeBox(),x=PX()[p.i]*S.view.k+S.view.x,y=PY()[p.i]*S.view.k+S.view.y;if(x>F.w-30)S.view.x-=x-F.w/2;if(y>F.h*.85)S.view.y-=y-F.h/2;S.needDraw=true;mmDirty=true}else selectNode(-1,false)};
  cv.addEventListener('touchend',end,{passive:false});cv.addEventListener('touchcancel',end,{passive:false});
  /* поле, которого коснулись в ERD, прокручиваем в карточке к началу */
  const focusCol=ci=>{$('#colList').scrollTop=ci*54};
  /* iPhone и iPad не присылают contextmenu по долгому нажатию — на списках делаем это сами */
  if(/iP(hone|ad|od)/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1)){let h=0,p=null,eat=false;
    document.addEventListener('touchstart',e=>{clearTimeout(h);eat=false;const el=e.target;if(e.touches.length!==1||el===cv||!el.closest||!el.closest('.trow,.crow,.qbC,.tr,.cr,.th'))return;p=e.touches[0];
      h=setTimeout(()=>{eat=true;el.dispatchEvent(new MouseEvent('contextmenu',{bubbles:true,cancelable:true,clientX:p.clientX,clientY:p.clientY}))},550)},{passive:true});
    document.addEventListener('touchmove',e=>{const t=e.touches[0];if(p&&Math.hypot(t.clientX-p.clientX,t.clientY-p.clientY)>9)clearTimeout(h)},{passive:true});
    document.addEventListener('touchend',e=>{clearTimeout(h);if(eat){eat=false;e.preventDefault()}},{passive:false})}
})();
const isTouch=()=>matchMedia('(pointer:coarse)').matches,isNarrow=()=>innerWidth<=700;
