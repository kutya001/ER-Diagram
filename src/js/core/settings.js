/* ================= settings cache ================= */
const DEF_SET={lab:'name',scope:'nd',eOrtho:false,vm:'graph',mode:'schema',sizeBy:'rows',lbl:true,arr:false,iso:false,nb:'all',eLay:'LR',eCols:14,flt:null,local:null,hs:[]};
let ssT=0;function saveSet(){if(!S.nodes.length)return;clearTimeout(ssT);ssT=setTimeout(setWrite,250)}
const setFlush=()=>{if(ssT)setWrite()};
/* внешний вид общий для всех баз; вид, фильтры, скрытые схемы и окрестность — у каждой базы свои */
const setKey=()=>S.noteKey.replace('erdq.notes','erdq.view');
const SET_ALL=['mode','sizeBy','lbl','arr','nb','eLay','eCols','eOrtho','lab','scope'];
function setWrite(){clearTimeout(ssT);ssT=0;if(!S.nodes.length)return;try{localStorage.setItem('erdq.settings',JSON.stringify({mode:S.mode,sizeBy:S.sizeBy,
  lbl:$('#tgLbl').classList.contains('on'),arr:$('#tgArr').classList.contains('on'),nb:S.nbMode,eLay:S.eLay,eCols:S.eCols,eOrtho:S.eOrtho,lab:S.lab,scope:S.scope}));
  localStorage.setItem(setKey(),JSON.stringify({vm:S.vm,iso:S.hideIso,flt:S.flt,hs:[...S.hiddenSch],cf:TDV.cf,
  local:S.local&&S.nodes[S.local.root]?{k:S.nodes[S.local.root].key,d:S.local.depth,r:S.local.dir,label:S.local.label,keys:S.local.label?[...S.localSet].map(i=>S.nodes[i].key):undefined}:null}))}catch(e){}}
['click','change','input'].forEach(ev=>document.addEventListener(ev,saveSet,true));
function applySet(d){
  if(!d)return;setTimeout(()=>{if(typeof viewBtnTxt==='function')viewBtnTxt()},0);
  S.mode=d.mode||'schema';document.querySelectorAll('#modeSeg button').forEach(b=>b.classList.toggle('on',b.dataset.mode===S.mode));
  S.sizeBy=d.sizeBy||'rows';document.querySelectorAll('#sizeSeg button').forEach(b=>b.classList.toggle('on',b.dataset.sz===S.sizeBy));computeRad();
  $('#tgLbl').classList.toggle('on',d.lbl!==false);$('#tgArr').classList.toggle('on',!!d.arr);$('#tgIso').classList.toggle('on',!!d.iso);S.hideIso=!!d.iso;
  S.nbMode=d.nb||'all';$('#nbSel').value=S.nbMode;computeNb();
  S.lab=d.lab||'name';S.scope=d.scope||'nd';$('#scopeSel').value=S.scope;document.querySelectorAll('#labSeg button').forEach(b=>b.classList.toggle('on',b.dataset.lab===S.lab));S.eLay=d.eLay||'LR';$('#eLay').value=S.eLay;S.eOrtho=!!d.eOrtho;$('#eLine').value=S.eOrtho?1:0;S.eCols=d.eCols==null?14:d.eCols;$('#eCols').value=S.eCols;
  Object.assign(S.flt,{rmin:null,rmax:null,cmin:null,cmax:null,lmin:null,lmax:null,sort:'rows',dir:-1,note:false,star:false},d.flt||{});
  for(const id in FM)$('#'+id).value=S.flt[FM[id]]==null?'':S.flt[FM[id]];
  $('#fSort').value=S.flt.sort;$('#fDir').value=S.flt.dir;$('#fNote').checked=S.flt.note;$('#fStar').checked=S.flt.star;
  S.hiddenSch=new Set((d.hs||[]).filter(x=>S.schemaIdx.has(x)));syncSch();
  refreshLegend();refreshTableList();computeVis();
  const ln=d.local&&S.nodeByKey.get(d.local.k);
  if(d.local&&d.local.keys){const ids=d.local.keys.map(k=>S.nodeByKey.get(k)).filter(Boolean).map(n=>n.i);if(ids.length)setLocalCustom(ids,d.local.label)}
  else if(ln)setLocal(ln.i,d.local.d,d.local.r);else if(S.local)setLocal(null);
  if(d.vm==='erd'){setVM('erd')}else setVM('graph');
  S.needDraw=true;
}
function clearCache(){
  if(!confirm('Очистить сохранённые настройки (физика, режимы, локальный режим, фильтры)?\nЗаметки и ваши шаблоны физики останутся.'))return;
  try{for(const k of ['erdq.phys','erdq.settings',S.noteKey&&setKey()])if(k)localStorage.removeItem(k)}catch(e){}
  phLoad({});S.ph.paused=false;buildPhys();phSync();if(S.nodes.length)applySet(DEF_SET);toast('Кеш настроек очищен','ok')}
buildPhys();vmUI();
function applySaved(){
  const all=jsonOr(lsRead('erdq.settings'),{}),own=jsonOr(lsRead(setKey()),{}),d=Object.assign({},DEF_SET);
  for(const k of SET_ALL)if(k in all)d[k]=all[k];
  TDV.cf=own.cf&&typeof own.cf==='object'?own.cf:{};
  try{applySet(Object.assign(d,own))}catch(e){console.warn('настройки не применены:',e)}}
document.addEventListener('mousedown',()=>{},true);

