/* ================= toolbar ================= */
document.querySelectorAll('#modeSeg button').forEach(b=>b.onclick=()=>{
  document.querySelectorAll('#modeSeg button').forEach(x=>x.classList.remove('on'));
  b.classList.add('on');S.mode=b.dataset.mode;S.needDraw=true;mmDirty=true;refreshLegend();
});
$('#tgIso').onclick=e=>{e.target.classList.toggle('on');S.hideIso=e.target.classList.contains('on');computeVis()};
$('#tgLbl').onclick=e=>{e.target.classList.toggle('on');S.needDraw=true};
$('#tgArr').onclick=e=>{e.target.classList.toggle('on');S.needDraw=true};
$('#btnFit').onclick=()=>fitView(true);
$('#btnRelayout').onclick=()=>{layoutInit();S.alpha=1;mmDirty=true;toast('Раскладка пересчитывается…');setTimeout(fitView,1100)};
$('#btnPng').onclick=()=>{
  if(!S.nodes.length)return toast(NO_DB,'err');
  draw();
  cv.toBlob(b=>{if(!b)return toast('Сначала откройте граф или ERD','err');const a=document.createElement('a');a.href=URL.createObjectURL(b);
    a.download='erd_'+(S.db.meta.db||'graph')+'.png';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)},'image/png');
};
$('#btnNoteOut').onclick=()=>{
  if(!S.db){toast('Сначала загрузите данные','err');return}
  download('annotations_'+(S.db.meta.db||'db')+'.json',JSON.stringify({tool:'ERD Studio',db:S.db.meta.db,server:S.db.meta.server,exported:new Date().toISOString(),notes:S.notes},null,1));
  toast('Заметки выгружены','ok');
};
$('#btnNoteIn').onclick=()=>S.db?$('#noteIn').click():toast(NO_DB,'err');
$('#noteIn').onchange=e=>{
  const f=e.target.files[0];if(!f)return;
  const r=new FileReader();
  r.onload=()=>{try{
    let d=JSON.parse(r.result);const own=S.db.meta.db;if(d.notes&&d.db&&own&&d.db!==own&&!confirm('Заметки выгружены из базы «'+d.db+'», а открыта «'+own+'». Всё равно загрузить?'))return;if(d.notes)d=d.notes;
    if(!d.tables&&!d.cols)throw new Error('нет данных');
    S.notes.tables=Object.assign({},S.notes.tables,d.tables||{});
    S.notes.cols=Object.assign({},S.notes.cols,d.cols||{});S.notes.cstar=Object.assign({},S.notes.cstar,d.cstar||{});S.notes.rel=Object.assign({},S.notes.rel,d.rel||{});S.notes.mods=Object.assign({},S.notes.mods,d.mods||{});S.notes.rej=Object.assign({},S.notes.rej,d.rej||{});if(Array.isArray(d.virt)){S.notes.virt=S.notes.virt||[];for(const v of d.virt)if(!S.notes.virt.some(x=>vKey(x)===vKey(v)))S.notes.virt.push(v);}
    notesFix(S.notes);resyncVirt();relMigrate();
    if(d.hidden)S.hiddenNodes=new Set(d.hidden);
    saveNotes();computeVis();if(S.sel>=0)renderInsp();S.needDraw=true;
    toast('Заметки импортированы','ok');
  }catch(err){toast('Ошибка импорта: '+err.message,'err')}};
  r.readAsText(f);e.target.value='';
};

/* ================= files / demo ================= */
$('#btnLoad').onclick=()=>$('#fileIn').click();
$('#fileIn').onchange=e=>{const f=e.target.files[0];if(f)readFile(f);e.target.value=''};
function readFile(f){
  const r=new FileReader();
  r.onload=()=>{try{loadData(r.result.replace(/^\uFEFF/,''))}catch(err){toast('Ошибка разбора: '+err.message,'err')}};
  r.readAsText(f);
}
const drop=$('#drop');
drop.onclick=()=>$('#fileIn').click();
/* файлы принимаем на всей странице; перетаскивание текста и строк оставляем полям и своим обработчикам */
const hasFiles=e=>!!e.dataTransfer&&[...e.dataTransfer.types].includes('Files');
['dragenter','dragover'].forEach(ev=>document.addEventListener(ev,e=>{if(!hasFiles(e))return;e.preventDefault();drop.classList.add('over')}));
document.addEventListener('dragleave',e=>{if(!e.relatedTarget)drop.classList.remove('over')});
document.addEventListener('drop',e=>{drop.classList.remove('over');if(!hasFiles(e))return;e.preventDefault();
  const L=[...e.dataTransfer.files],sql=L.filter(f=>/\.(sql|txt)$/i.test(f.name));if(sql.length)sql.forEach(edOpenFile);else if(L[0])readFile(L[0])});
$('#btnDemo').onclick=$('#btnDemo2').onclick=()=>{try{loadData(demoDB())}catch(e){toast(e.message,'err')}};

/* ================= status / keyboard ================= */
function updateStatusCounts(anim){
  // no-op fancy counters on large sets
}
document.addEventListener('keydown',e=>{
  if(e.target.tagName==='INPUT'||e.target.tagName==='TEXTAREA'){if(e.key==='Escape')e.target.blur();return}
  if(document.querySelector('.mdl.on')||e.ctrlKey||e.metaKey||e.altKey)return;
  if(isSlash(e)){e.preventDefault();if($('#side').classList.contains('off'))sideToggle();setSideTab('paneTables','tabTables');$('#q').focus()}
  else if(isKey(e,'F'))fitView(true);
  else if(e.key==='Escape'){hideCtx();if(S.hlEdge>=0){S.hlEdge=-1;S.needDraw=true}else if(S.sel>=0)selectNode(-1,false);else if(S.local)setLocal(null)}
});

