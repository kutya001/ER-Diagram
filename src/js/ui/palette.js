/* ---- палитра команд ---- */
const palEl=$('#pal'),palQ=$('#palQ'),palL=$('#palL');let palItems=[],palSel=0;
const palActions=()=>[
 {t:'Показать: Граф',s:'вид',f:()=>setVM('graph')},{t:'Показать: ERD',s:'вид',f:()=>setVM('erd')},{t:'Показать всю базу (выйти из окрестности)',f:()=>setLocal(null)},
 {t:'Пауза / пуск физики',f:()=>{S.ph.paused=!S.ph.paused;buildPhys();savePh()}},{t:'Физика раскладки графа…',f:()=>$('#vpPhys').click()},{t:'Свернуть / показать левую панель',s:'[',f:()=>sideToggle()},{t:'Встряхнуть физику',f:()=>bump(1)},
 {t:'Подписи: имя ↔ описание',f:()=>setLab(S.lab==='desc'?'name':'desc')},{t:'Список всех таблиц…',s:'T',f:tdOpen},{t:'Конструктор запросов…',s:'Q',f:()=>qbOpen()},{t:'SQL-редактор…',s:'E',f:()=>edOpen()},{t:'Процедуры и функции (вкладка «Код»)',f:()=>setSideTab('paneCode','tabCode')||modListRender()},{t:'Анализ базы…',f:()=>{setSideTab('paneAn','tabAn');anInit()}},{t:'Экспорт ERD…',f:openExport},{t:'Отменить',s:'Ctrl+Z',f:undo},{t:'Повторить',s:'Ctrl+Y',f:redo},
 {t:'Документация Markdown',f:exportMd},{t:'SQL описаний (MS_Description)',f:exportSqlDoc},{t:'Очистить кеш настроек',f:clearCache},...(PWA.on&&!pwaInstalled()?[{t:'Установить как приложение',f:pwaInstall}]:[]),{t:'SQL-скрипт выгрузки метаданных',f:()=>showScreen('welcome')}];
function palRun(){
  const q=normS(palQ.value.trim()),out=[];
  if(!q)out.push(...palActions().slice(0,9));
  else if(S.nodes.length){const tk=q.split(/\s+/);
    for(const n of S.nodes){if(out.length>=20)break;const ds=descOf(n),k=normS(n.key+' '+ds);if(tk.every(t=>k.includes(t)))out.push({t:n.key,s:ds?clip(ds,46):'таблица · '+fmtN(n.rows)+' стр',f:()=>gotoTable(n.i)})}
    if(q.length>=3){let c=0;for(const n of S.nodes){for(const col of n.cols){if(tk.every(t=>col.n.toLowerCase().includes(t))){out.push({t:n.t+'.'+col.n,s:'поле · '+n.s,f:()=>gotoTable(n.i)});c++;if(c>=12)break}}if(c>=12)break}
      let c2=0;for(const k in S.notes.tables){const t=S.notes.tables[k],tx=normS((t.d||'')+' '+(t.n||'')+' '+(t.tg||''));if(tx.trim()&&tk.every(w=>tx.includes(w))){const n=S.nodeByKey.get(k);if(n){out.push({t:k,s:'заметка',f:()=>gotoTable(n.i)});if(++c2>=6)break}}}}
    if(S.mods.length){let c3=0;for(const m of S.mods){const h=normS(m.key+' '+mDesc(m));if(tk.every(t=>h.includes(t))){out.push({t:m.key,s:mtOf(m).l+(mDesc(m)?' · '+clip(mDesc(m),40):''),f:()=>openMod(m)});if(++c3>=12)break}}}
    for(const a of palActions())if(tk.every(t=>a.t.toLowerCase().includes(t)))out.push(a)}
  palItems=out;palSel=0;palDraw()}
function palDraw(){palL.innerHTML=palItems.map((it,i)=>`<div class="pit${i===palSel?' on':''}" data-i="${i}">${esc2(it.t)}<small>${esc2(it.s||'')}</small></div>`).join('')||'<div class="pit"><small>ничего не найдено</small></div>';const on=palL.querySelector('.on');if(on)on.scrollIntoView({block:'nearest'})}
function palOpen(){palEl.classList.add('on');palQ.value='';palRun();palQ.focus()}
function palClose(){palEl.classList.remove('on')}
palQ.addEventListener('input',palRun);
palQ.addEventListener('keydown',e=>{if(e.key==='ArrowDown'){palSel=Math.min(palItems.length-1,palSel+1);palDraw();e.preventDefault()}else if(e.key==='ArrowUp'){palSel=Math.max(0,palSel-1);palDraw();e.preventDefault()}
  else if(e.key==='Enter'){const it=palItems[palSel];palClose();if(it)it.f()}else if(e.key==='Escape')palClose()});
palL.addEventListener('click',e=>{const r=e.target.closest('.pit');if(!r||r.dataset.i==null)return;const it=palItems[+r.dataset.i];palClose();if(it)it.f()});
palEl.addEventListener('mousedown',e=>{if(e.target===palEl)palClose()});
$('#btnPal').onclick=palOpen;
addEventListener('keydown',e=>{
  if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();palEl.classList.contains('on')?palClose():palOpen();return}
  const tg=e.target.tagName;if(tg==='INPUT'||tg==='TEXTAREA'||tg==='SELECT')return;
  if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'&&!e.shiftKey){e.preventDefault();undo()}
  else if((e.ctrlKey||e.metaKey)&&(e.key.toLowerCase()==='y'||(e.key.toLowerCase()==='z'&&e.shiftKey))){e.preventDefault();redo()}});
/* ---- меню «ещё» ---- */
$('#btnMore').onclick=e=>{const r=e.currentTarget.getBoundingClientRect();showCtx(r.left,r.bottom+4,[
  {t:'☷ Список всех таблиц…',s:'T',f:tdOpen},{t:'⌗ Конструктор запросов…',s:'Q',f:()=>qbOpen()},'-',{h:'Экспорт'},{t:'Экспорт ERD: Mermaid / DBML / SVG / PNG…',f:openExport},{t:'Снимок вида (PNG)',f:()=>$('#btnPng').click()},'-',
  {h:'Заметки'},{t:'Выгрузить заметки (JSON)',f:()=>$('#btnNoteOut').click()},{t:'Загрузить заметки…',f:()=>$('#btnNoteIn').click()},{t:'Документация в Markdown',f:exportMd},{t:'SQL описаний → MS_Description',f:exportSqlDoc},'-',
  {t:'Отменить',s:'Ctrl+Z',f:undo},{t:'Повторить',s:'Ctrl+Y',f:redo},'-',{h:'Прочее'},{t:'Палитра команд',s:'Ctrl+K',f:()=>palOpen()},{t:'Пересчитать раскладку графа',f:()=>$('#btnRelayout').click()},{t:'Открыть демо-базу',f:()=>$('#btnDemo').click()},{t:'Справка',s:'?',f:()=>$('#btnHelp').click()},...(PWA.on&&!pwaInstalled()?[{t:'Установить как приложение',f:pwaInstall}]:[])])};
