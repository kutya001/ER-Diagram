/* ---- UX: панель «Вид», справка, первая подсказка ---- */
const VMODE={schema:'схемы',type:'типы',rows:'объём',deg:'связи'};
function viewBtnTxt(){$('#btnViewTxt').textContent='Вид: '+(VMODE[S.mode]||'схемы')}
$('#btnView').onclick=e=>{e.stopPropagation();const p=$('#viewPop'),r=e.currentTarget.getBoundingClientRect();p.style.left=Math.min(r.left,innerWidth-360)+'px';p.style.top=(r.bottom+6)+'px';p.classList.toggle('on')};
document.addEventListener('click',e=>{if(!e.target.closest('#viewPop')&&!e.target.closest('#btnView'))$('#viewPop').classList.remove('on');else if(e.target.closest('#viewPop'))setTimeout(viewBtnTxt,0)});
viewBtnTxt();
const helpOpen=()=>$('#helpDlg').classList.add('on'),helpClose=()=>$('#helpDlg').classList.remove('on');
$('#btnHelp').onclick=helpOpen;$('#helpX').onclick=helpClose;$('#helpDlg').addEventListener('mousedown',e=>{if(e.target.id==='helpDlg')helpClose()});
addEventListener('keydown',e=>{if(e.key==='Escape'&&$('#helpDlg').classList.contains('on')){e.stopImmediatePropagation();helpClose();return}
  const tg=e.target.tagName;if(tg==='INPUT'||tg==='TEXTAREA'||tg==='SELECT'||e.ctrlKey||e.metaKey||e.altKey)return;
  if(isHelpKey(e)&&!document.querySelector('.mdl.on')){e.preventDefault();helpOpen()}},true);
function firstHint(){try{if(localStorage.getItem('erdq.hint1'))return}catch(e){return}
  const d=document.createElement('div');d.className='firstHint';d.innerHTML=isTouch()?'<span>Совет: <b>касание</b> таблицы — карточка и связи, <b>долгое нажатие</b> — все действия, <b>два пальца</b> — масштаб</span><button title="Больше не показывать">✕</button>':'<span>Совет: <b>клик</b> по таблице — карточка и связи, <b>правый клик</b> — все действия, <b>◎ Окрестность</b> — только её соседи. Справка — клавиша <b>?</b></span><button title="Больше не показывать">✕</button>';
  $('#stage').appendChild(d);d.querySelector('button').onclick=()=>{d.remove();try{localStorage.setItem('erdq.hint1','1')}catch(e){}}}

/* сцена никогда не прокручивается (фокус/поиск браузера по скрытым панелям мог сдвинуть её) */
for(const id of ['#stage','#scrGraph'])$(id).addEventListener('scroll',e=>{const el=e.currentTarget;if(el.scrollLeft||el.scrollTop){el.scrollLeft=0;el.scrollTop=0}});
/* welcome entrance */
document.querySelectorAll('.step,.card,.pipe').forEach((el,i)=>el.style.animationDelay=(0.06*i)+'s');

