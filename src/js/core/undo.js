/* ---- отмена / повтор ---- */
const UND={u:[],r:[],last:'',t:0};
function undoInit(){UND.u=[];UND.r=[];UND.last=JSON.stringify(S.notes)}
function undoPush(){S.notes.hidden=[...S.hiddenNodes];const cur=JSON.stringify(S.notes);if(cur===UND.last)return;const now=Date.now();
  if(now-UND.t>900||!UND.u.length){UND.u.push(UND.last);if(UND.u.length>100)UND.u.shift()}UND.t=now;UND.last=cur;UND.r=[]}
function applyNotes(js){S.notes=JSON.parse(js);for(const k of ['tables','cols','cstar','rel','rej','mods'])S.notes[k]=S.notes[k]||{};S.notes.virt=S.notes.virt||[];S.hiddenNodes=new Set(S.notes.hidden||[]);UND.last=js;UND.t=0;
  try{localStorage.setItem(S.noteKey,js)}catch(e){}refreshNoted();resyncVirt();computeVis();tagRender();S.needDraw=true}
function undo(){if(!UND.u.length)return toast('Нечего отменять');UND.r.push(UND.last);applyNotes(UND.u.pop());toast('Отменено','ok')}
function redo(){if(!UND.r.length)return toast('Нечего повторять');UND.u.push(UND.last);applyNotes(UND.r.pop());toast('Повторено','ok')}
