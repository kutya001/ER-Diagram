/* ================= main loop ================= */
let mmLast=0;
let phTxtT=0,phFrameMs=0;
let drawErrN=0,drawErrLast='';
function drawFail(e){
  if(String(e)!==drawErrLast){drawErrLast=String(e);console.error('ERD draw:',e)}
  S.sel=S.sel<S.nodes.length?S.sel:-1;S.hover=-1;S.hlEdge=-1;computeNb();
  if(++drawErrN<3)S.needDraw=true;else if(drawErrN===3)toast('Ошибка отрисовки — подробности в консоли (F12)','err')}
function frame(ts){
  requestAnimationFrame(frame);
  if(S.nodes.length&&S.vm==='graph'&&!S.ph.paused&&S.alpha>A_MIN){
    const t0=performance.now(),budget=S.nodes.length>1500?9:14;let st=0;
    do{physTick();st++}while(st<S.ph.steps&&performance.now()-t0<budget);
    S.needDraw=true;mmDirty=true;
    if(ts-phTxtT>250){phTxtT=ts;$('#phDot').classList.add('on');$('#phTxt').textContent='физика: укладка '+Math.max(0,Math.min(99,Math.round((1-Math.log(S.alpha)/Math.log(A_MIN))*100)))+'%'}}
  else if(S.nodes.length&&ts-phTxtT>250){phTxtT=ts;$('#phDot').classList.remove('on');$('#phTxt').textContent=S.ph.paused?'физика: пауза':'физика: стабильно'}
  if(S.needDraw&&S.nodes.length){S.needDraw=false;try{draw();drawErrN=0}catch(e){drawFail(e)}}
  if(mmDirty&&ts-mmLast>(S.nodes.length>1500?400:180)&&S.nodes.length){mmDraw();mmLast=ts;mmDirty=false}
}
requestAnimationFrame(frame);

