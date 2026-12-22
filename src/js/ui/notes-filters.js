/* ================= notes UI ================= */
$('#iNote').addEventListener('input',()=>{if(S.sel<0)return;tnote(S.nodes[S.sel].key).n=$('#iNote').value;saveNotes()});
$('#btnStar').onclick=()=>{if(S.sel>=0)toggleStar(S.sel)};
$('#bErd').onclick=()=>{if(S.sel<0)return;const i=S.sel;setVM('erd');erdBuild([i],false,1)};
$('#bJoin').onclick=()=>{if(S.sel>=0)openJoinPicker(S.sel,null)};
$('#bCode').onclick=()=>{if(S.sel>=0)openDep({t:S.sel})};
$('#bQb').onclick=()=>{if(S.sel>=0)qbAddTable(S.sel,true)};
$('#bLoc').onclick=()=>{if(S.sel>=0)setLocal(S.sel,S.local&&S.local.depth?S.local.depth:1,S.local?S.local.dir:'all')};
$('#bPin').onclick=()=>{if(S.sel>=0){S.pin[S.sel]^=1;renderInsp();S.needDraw=true}};
$('#colList').addEventListener('input',e=>{const t=e.target;if(!t.dataset.col||S.sel<0)return;const k=S.nodes[S.sel].key+'|'+t.dataset.col;
  if(t.value)S.notes.cols[k]=t.value;else delete S.notes.cols[k];saveNotes();S.needDraw=true});
$('#colList').addEventListener('click',e=>{const b=e.target.closest('[data-cs]');if(b&&S.sel>=0)toggleColStar(S.sel,b.dataset.cs)});

/* ================= filters UI ================= */
const FM={fRmin:'rmin',fRmax:'rmax',fCmin:'cmin',fCmax:'cmax',fLmin:'lmin',fLmax:'lmax'};
function fltApply(){refreshTableList();computeVis()}
for(const id in FM)$('#'+id).addEventListener('input',e=>{S.flt[FM[id]]=e.target.value===''?null:+e.target.value;fltApply()});
$('#fSort').onchange=e=>{S.flt.sort=e.target.value;refreshTableList()};
$('#fDir').onchange=e=>{S.flt.dir=+e.target.value;refreshTableList()};
$('#fNote').onchange=e=>{S.flt.note=e.target.checked;fltApply()};
$('#fStar').onchange=e=>{S.flt.star=e.target.checked;fltApply()};
$('#fReset').onclick=()=>{Object.assign(S.flt,{rmin:null,rmax:null,cmin:null,cmax:null,lmin:null,lmax:null,note:false,star:false});
  document.querySelectorAll('.flt input[type=number]').forEach(x=>x.value='');$('#fNote').checked=$('#fStar').checked=false;fltApply()};

