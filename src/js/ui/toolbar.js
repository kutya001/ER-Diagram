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
  draw();
  cv.toBlob(b=>{const a=document.createElement('a');a.href=URL.createObjectURL(b);
    a.download='erd_'+(S.db.meta.db||'graph')+'.png';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)},'image/png');
};
$('#btnNoteOut').onclick=()=>{
  if(!S.db){toast('Сначала загрузите данные','err');return}
  download('annotations_'+(S.db.meta.db||'db')+'.json',JSON.stringify({tool:'ERD Studio',db:S.db.meta.db,server:S.db.meta.server,exported:new Date().toISOString(),notes:S.notes},null,1));
  toast('Заметки выгружены','ok');
};
$('#btnNoteIn').onclick=()=>$('#noteIn').click();
$('#noteIn').onchange=e=>{
  const f=e.target.files[0];if(!f)return;
  const r=new FileReader();
  r.onload=()=>{try{
    let d=JSON.parse(r.result);if(d.notes)d=d.notes;
    if(!d.tables&&!d.cols)throw new Error('нет данных');
    S.notes.tables=Object.assign({},S.notes.tables,d.tables||{});
    S.notes.cols=Object.assign({},S.notes.cols,d.cols||{});S.notes.cstar=Object.assign({},S.notes.cstar,d.cstar||{});S.notes.rel=Object.assign({},S.notes.rel,d.rel||{});S.notes.mods=Object.assign({},S.notes.mods,d.mods||{});S.notes.rej=Object.assign({},S.notes.rej,d.rej||{});if(Array.isArray(d.virt)){S.notes.virt=S.notes.virt||[];for(const v of d.virt)if(!S.notes.virt.some(x=>vKey(x)===vKey(v)))S.notes.virt.push(v);resyncVirt()}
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
['dragenter','dragover'].forEach(ev=>document.addEventListener(ev,e=>{e.preventDefault();drop.classList.add('over')}));
['dragleave','drop'].forEach(ev=>document.addEventListener(ev,e=>{e.preventDefault();if(ev==='dragleave'&&e.relatedTarget)return;drop.classList.remove('over')}));
document.addEventListener('drop',e=>{e.preventDefault();drop.classList.remove('over');const f=e.dataTransfer.files[0];if(f)readFile(f)});
$('#btnDemo').onclick=$('#btnDemo2').onclick=()=>{try{loadData(demoDB())}catch(e){toast(e.message,'err')}};

/* ================= status / keyboard ================= */
function updateStatusCounts(anim){
  // no-op fancy counters on large sets
}
document.addEventListener('keydown',e=>{
  if(e.target.tagName==='INPUT'||e.target.tagName==='TEXTAREA'){if(e.key==='Escape')e.target.blur();return}
  if(document.querySelector('.mdl.on')||e.ctrlKey||e.metaKey||e.altKey)return;
  if(e.key==='/'){e.preventDefault();if($('#side').classList.contains('off'))sideToggle();setSideTab('paneTables','tabTables');$('#q').focus()}
  else if(e.key==='f'||e.key==='F'||e.key==='а'||e.key==='А')fitView(true);
  else if(e.key==='Escape'){hideCtx();if(S.hlEdge>=0){S.hlEdge=-1;S.needDraw=true}else if(S.sel>=0)selectNode(-1,false);else if(S.local)setLocal(null)}
});

