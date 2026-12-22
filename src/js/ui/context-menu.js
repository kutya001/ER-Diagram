/* ================= context menu ================= */
const ctxEl=document.createElement('div');ctxEl.id='ctx';document.body.appendChild(ctxEl);let ctxItems=[];
function showCtx(x,y,items){
  ctxItems=items;ctxEl.innerHTML=items.map((it,i)=>it==='-'?'<hr>':it.h?`<div class="hd">${escapeHtml(it.h)}</div>`:`<div class="mi" data-i="${i}">${escapeHtml(it.t)}${it.s?`<small>${escapeHtml(it.s)}</small>`:''}</div>`).join('');
  ctxEl.classList.add('on');ctxEl.scrollTop=0;const w=ctxEl.offsetWidth,h=ctxEl.offsetHeight;
  ctxEl.style.left=clamp(x,4,innerWidth-w-4)+'px';ctxEl.style.top=clamp(y,4,innerHeight-h-4)+'px'}
function hideCtx(){ctxEl.classList.remove('on')}
ctxEl.addEventListener('click',e=>{const m=e.target.closest('.mi');if(!m)return;const it=ctxItems[+m.dataset.i];hideCtx();if(it.f)it.f()});
document.addEventListener('mousedown',e=>{if(!e.target.closest('#ctx'))hideCtx()},true);
addEventListener('wheel',e=>{if(!ctxEl.contains(e.target))hideCtx()},{passive:true});/* само меню на невысоком экране прокручивается */addEventListener('blur',hideCtx);
const syncSch=()=>document.querySelectorAll('.schRow').forEach(r=>r.classList.toggle('off',S.hiddenSch.has(r.dataset.s)));
function toggleStar(i){const t=tnote(S.nodes[i].key);t.s=!t.s;saveNotes();if(S.sel===i)renderInsp();tblListRefreshSel();S.needDraw=true}
function toggleColStar(i,cn){const k=S.nodes[i].key+'|'+cn;S.notes.cstar=S.notes.cstar||{};if(S.notes.cstar[k])delete S.notes.cstar[k];else S.notes.cstar[k]=1;saveNotes();if(S.sel===i&&colVL)colVL.refresh();S.needDraw=true}
function focusColNote(i,ci){selectNode(i,true);const cont=$('#colList');cont.scrollTop=ci*54;
  setTimeout(()=>{const inp=[...cont.querySelectorAll('input[data-col]')].find(x=>x.dataset.col===S.nodes[i].cols[ci].n);if(inp)inp.focus()},80)}
function nodeMenu(i,ci){
  const n=S.nodes[i],erd=S.vm==='erd',A=[];
  if(erd&&ci>=0){const c=n.cols[ci],ck=n.key+'|'+c.n;A.push({h:'поле · '+c.n},{t:'⋈ JOIN по полю…',f:()=>openJoinPicker(i,c.n)},{t:'✎ Заметка к полю…',f:()=>focusColNote(i,ci)},
      {t:(S.notes.cstar||{})[ck]?'☆ Снять отметку с поля':'★ Отметить поле',f:()=>toggleColStar(i,c.n)});
    const fkr=S.db.fks.find(f=>f.cs+'.'+f.ct===n.key&&f.cc===c.n);
    if(fkr)A.push({t:'→ К родителю: '+fkr.pt,f:()=>{const p=S.nodeByKey.get(fkr.ps+'.'+fkr.pt);if(p){erdBuild([p.i],true,0);selectNode(p.i,true)}}});
    const refs=S.db.fks.filter(f=>f.ps+'.'+f.pt===n.key&&f.pc===c.n);
    if(refs.length)A.push({t:'← Ссылающиеся на поле таблицы',s:String(refs.length),f:()=>erdBuild(refs.map(f=>S.nodeByKey.get(f.cs+'.'+f.ct)).filter(Boolean).map(x=>x.i),true,0)});
    A.push({t:'＋ Связать с таблицей… (вручную)',f:()=>manualRel(i,ci)},{t:'⧉ Копировать имя поля',f:()=>copyTxt(c.n)},'-')}
  A.push({h:n.key},{t:'ℹ Инспектор · заметки',f:()=>selectNode(i,true)},{t:isStar(n)?'☆ Снять отметку':'★ Отметить таблицу',f:()=>toggleStar(i)},'-',
    {t:'◎ Окрестность: соседи',s:'1 шаг',f:()=>setLocal(i,1,'all')},{t:'◎ Окрестность: соседи соседей',s:'2 шага',f:()=>setLocal(i,2,'all')},{t:'◎ Только родители ↖',s:'на кого ссылается',f:()=>setLocal(i,3,'up')},{t:'◎ Только дети ↙',s:'кто ссылается',f:()=>setLocal(i,3,'dn')});
  if(S.local)A.push({t:'✕ Показать всю базу',s:'Esc',f:()=>setLocal(null)});
  if(S.eIn[i])A.push({t:'− Убрать из ERD',f:()=>erdRemove(i)});
  if(erd){A.push({t:'⇢ Раскрыть соседей в ERD',f:()=>erdBuild([i],true,1)},{t:'◉ Показать в графе',f:()=>{setVM('graph');centerOn(i,Math.max(S.view.k,1))}});
    A.push({t:S.eCols===40?'Поля: компактно (14)':'Поля: показать все',f:()=>{S.eCols=S.eCols===40?14:40;$('#eCols').value=S.eCols;erdLayout();erdFit()}})}
  else{if(!S.eIn[i])A.push({t:'+ Добавить в ERD',f:()=>erdBuild([i],true,0)});A.push({t:S.pin[i]?'📌 Открепить узел':'📌 Закрепить узел',f:()=>{S.pin[i]^=1;if(S.sel===i)renderInsp();S.needDraw=true}})}
  if(erd)A.push({t:S.eCol.has(i)?'▾ Развернуть карточку':'▸ Свернуть карточку',f:()=>{S.eCol.has(i)?S.eCol.delete(i):S.eCol.add(i);erdLayout();erdFit()}});
  if(S.mods.length){const cm=(S.tabMods.get(i)||[]).length+(S.tabTrg.get(i)||[]).length;A.push('-',{t:'⇄ Процедуры и функции таблицы',s:cm?String(cm):'нет',f:()=>openDep({t:i})})}
  A.push('-',{t:'⌗ В конструктор запросов',f:()=>qbAddTable(i,true)},{t:'⋈ JOIN с другой таблицей…',f:()=>openJoinPicker(i,null)});
  if(S.pathA>=0&&S.pathA!==i)A.push({t:'⌗ Запрос по пути A → эта',s:S.nodes[S.pathA].t,f:()=>qbPath(S.pathA,i,true)});
  A.push('-',{t:'⇢ Путь: начать отсюда (A)',f:()=>{S.pathA=i;toast('A = '+n.key+'. Теперь ПКМ по таблице B → «Путь до этой»')}});
  if(S.pathA>=0&&S.pathA!==i)A.push({t:'⇢ Путь до этой таблицы (B)',s:S.nodes[S.pathA].t,f:()=>pathRun(S.pathA,i)});
  A.push('-',{t:'Скрыть узел',f:()=>{S.hiddenNodes.add(n.key);saveNotes();computeVis();selectNode(-1,false)}},
    {t:'Скрыть схему «'+n.s+'»',f:()=>{S.hiddenSch.add(n.s);syncSch();computeVis()}},
    {t:'Только схема «'+n.s+'»',f:()=>{for(const k of S.schemaIdx.keys())if(k!==n.s)S.hiddenSch.add(k);S.hiddenSch.delete(n.s);syncSch();computeVis()}},'-',
    {t:'⧉ Копировать имя',f:()=>copyTxt(n.key)},{t:'⧉ Копировать SELECT TOP 100',f:()=>copyTxt(`SELECT TOP 100 * FROM ${qbQ(n.s)}.${qbQ(n.t)};`)});
  return A}
function bgMenu(){
  const A=[{h:S.vm==='erd'?'ERD':'граф'},{t:'⤢ Вписать',s:'F',f:()=>fitView(true)}];
  if(S.vm==='erd'){A.push({t:'⟳ Перестроить раскладку',f:()=>{S.eMan.clear();erdLayout();erdFit()}},{t:'✕ Очистить ERD',f:()=>$('#eClear').click()},{t:'◉ К графу',f:()=>setVM('graph')});if(S.local)A.push({t:'✕ Показать всю базу',s:'Esc',f:()=>setLocal(null)})}
  else{A.push({t:'⟳ Пересчитать раскладку',f:()=>$('#btnRelayout').click()},{t:'⚡ Встряхнуть физику',f:()=>bump(1)},{t:S.ph.paused?'▶ Продолжить физику':'⏸ Пауза физики',f:()=>{S.ph.paused=!S.ph.paused;buildPhys();savePh()}});
    if(S.local)A.push({t:'✕ Показать всю базу',s:'Esc',f:()=>setLocal(null)});A.push({t:'▦ К ERD',f:()=>setVM('erd')})}
  if(S.hiddenNodes.size)A.push({t:'Вернуть скрытые узлы',s:String(S.hiddenNodes.size),f:()=>$('#chipHidden').click()});
  if(S.hiddenSch.size)A.push({t:'Показать все схемы',f:()=>$('#schAll').click()});
  return A}
function canvasMenu(i,ci,x,y){if(i>=0&&S.sel!==i)selectNode(i,false);showCtx(x,y,i>=0?nodeMenu(i,ci):bgMenu())}
cv.addEventListener('contextmenu',e=>{
  e.preventDefault();if(!S.nodes.length)return;hideTip();
  const r=cv.getBoundingClientRect(),mx=e.clientX-r.left,my=e.clientY-r.top;let i=-1,ci=-1;
  if(S.vm==='erd'){const p=pickE(mx,my);i=p.i;ci=p.ci}else i=pick(mx,my);
  canvasMenu(i,ci,e.clientX,e.clientY)});

$('#tableListScroll').addEventListener('contextmenu',e=>{e.preventDefault();const r=e.target.closest('.trow');if(!r)return;showCtx(e.clientX,e.clientY,nodeMenu(+r.dataset.i,-1))});
$('#fbX').onclick=()=>{if(S.local&&S.sel<0){setLocal(null);return}if(S.cust&&S.sel<0){S.cust=null;refreshTableList();computeVis()}else selectNode(-1,false)};
function setLab(m){S.lab=m;document.querySelectorAll('#labSeg button').forEach(b=>b.classList.toggle('on',b.dataset.lab===m));
  refreshTableList();S.needDraw=true;if(S.sel>=0&&tip)hideTip();saveSet()}
document.querySelectorAll('#labSeg button').forEach(b=>b.onclick=()=>setLab(b.dataset.lab));
$('#scopeSel').onchange=e=>{S.scope=e.target.value;refreshTableList();computeVis();saveSet()};
