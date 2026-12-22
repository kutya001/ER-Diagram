/* ================= заметки: запись и объединение правок из разных окон ================= */
const NOTE_MAPS=['tables','cols','cstar','rel','rej','mods'];
let saveTimer=0,noteRaw=null;/* noteRaw — последнее состояние, одинаковое у нас и в хранилище */
function notesFix(n){
  if(!n||typeof n!=='object'||Array.isArray(n))n={};
  for(const k of NOTE_MAPS)if(!n[k]||typeof n[k]!=='object')n[k]={};
  for(const k of ['virt','hidden'])if(!Array.isArray(n[k]))n[k]=[];
  return n}
function notesLoad(){noteRaw=lsRead(S.noteKey);S.notes=notesFix(jsonOr(noteRaw,null));S.hiddenNodes=new Set(S.notes.hidden)}
function tnote(key){let t=S.notes.tables[key];if(!t){t={};S.notes.tables[key]=t}return t}
function saveNotes(){refreshNoted();undoPush();clearTimeout(saveTimer);saveTimer=setTimeout(notesWrite,350)}
/* дописать отложенное: при закрытии вкладки, сворачивании и перед загрузкой другой базы */
function notesFlush(){if(saveTimer)notesWrite()}
function notesWrite(){
  clearTimeout(saveTimer);saveTimer=0;S.notes.hidden=[...S.hiddenNodes];notesPull();
  const js=JSON.stringify(S.notes),ok=lsSave(S.noteKey,js);if(ok)noteRaw=js;
  const f=$('#saveFlash');f.textContent=ok?'✓ сохранено':'✕ не сохранено';f.classList.toggle('bad',!ok);f.classList.add('show');setTimeout(()=>f.classList.remove('show'),ok?1200:5000);
  return ok}
/* другое окно записало свои заметки: берём чужие правки, свои не теряем (сравнение с общим состоянием noteRaw) */
function notesPull(){
  const raw=lsRead(S.noteKey);if(raw==null||raw===noteRaw)return;
  S.notes.hidden=[...S.hiddenNodes];const virt=JSON.stringify(S.notes.virt);
  const changed=notesMerge(notesFix(jsonOr(noteRaw,null)),S.notes,notesFix(jsonOr(raw,null)));noteRaw=raw;if(!changed)return;
  S.hiddenNodes=new Set(S.notes.hidden);undoInit();notesRefresh(JSON.stringify(S.notes.virt)!==virt)}
function notesMerge(base,mine,theirs){
  const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b),put=(o,k,v)=>{if(v===undefined)delete o[k];else o[k]=v};let ch=false;
  for(const m of NOTE_MAPS)for(const k of new Set([...Object.keys(base[m]),...Object.keys(theirs[m])])){
    const b=base[m][k],t=theirs[m][k],cur=mine[m][k];if(eq(b,t))continue;
    if(eq(cur,b)){put(mine[m],k,t);ch=true}
    else if(cur&&t&&typeof cur==='object'&&typeof t==='object'){/* одну таблицу правили в двух окнах — объединяем по полям */
      const B=b||{};for(const f of new Set([...Object.keys(B),...Object.keys(t)]))if(!eq(B[f],t[f])&&eq(cur[f],B[f])){put(cur,f,t[f]);ch=true}}}
  const list=(m,key)=>{const set=a=>new Set(a.map(key)),B=set(base[m]),M=set(mine[m]),T=set(theirs[m]);
    for(const x of theirs[m])if(!B.has(key(x))&&!M.has(key(x))){mine[m].push(x);ch=true}
    const left=mine[m].filter(x=>!B.has(key(x))||T.has(key(x)));if(left.length!==mine[m].length){mine[m]=left;ch=true}};
  list('virt',vKey);list('hidden',x=>x);
  return ch}
/* показать изменённые заметки; поле, в котором сейчас печатают, не трогаем до выхода из карточки */
let inspStale=false;
function notesRefresh(virtToo,force){
  refreshNoted();if(virtToo)resyncVirt();else computeVis();tagRender();tblListRefreshSel();
  if(S.sel>=0){if(!force&&$('#insp').contains(document.activeElement)&&/INPUT|TEXTAREA/.test(document.activeElement.tagName))inspStale=true;else renderInsp()}
  if($('#tblDlg').classList.contains('on')&&!$('#tblDlg').contains(document.activeElement))tdPaint();
  S.needDraw=true}
$('#insp').addEventListener('focusout',()=>setTimeout(()=>{if(inspStale&&!$('#insp').contains(document.activeElement)){inspStale=false;if(S.sel>=0)renderInsp()}},0));
/* ---- заметки к связям: ключ включает таблицу, потому что имя связи уникально только внутри схемы, а у догадок — вообще не уникально ---- */
const relKey=f=>f.virt?'virt|'+vKey(f):f.cs+'.'+f.ct+'|'+f.name;
function relMigrate(){let ch=false;/* прежний ключ — одно имя связи: переносим на все связи с этим именем, чтобы ничего не потерять */
  for(const k of Object.keys(S.notes.rel)){if(k.includes('|'))continue;const L=S.db.fks.filter(f=>f.name===k);if(!L.length)continue;
    for(const f of L){const n=relKey(f);if(!(n in S.notes.rel))S.notes.rel[n]=S.notes.rel[k]}delete S.notes.rel[k];ch=true}
  if(ch){clearTimeout(saveTimer);saveTimer=setTimeout(notesWrite,350)}}
/* ---- всё отложенное сразу ---- */
function flushAll(){if(S.db){notesFlush();setFlush()}if(SE.saveT)edSaveNow()}
addEventListener('pagehide',flushAll);
document.addEventListener('visibilitychange',()=>{if(document.hidden)flushAll()});
addEventListener('storage',e=>{if(e.newValue==null)return;if(S.db&&e.key===S.noteKey)notesPull();else if(e.key==='erdq.sqled')edPull()});
