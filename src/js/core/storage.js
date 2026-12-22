/* ================= хранилище браузера ================= */
/* true — записано. При переполнении предупреждаем, но не чаще раза в 20 секунд */
let lsFailT=0;
function lsSave(k,v){
  try{localStorage.setItem(k,v);return true}
  catch(e){const now=Date.now();
    if(now-lsFailT>20000){lsFailT=now;toast('Не сохранено: память браузера переполнена или недоступна. Выгрузите заметки в файл: меню «⋯» → «Выгрузить заметки»','err')}
    return false}}
const lsRead=k=>{try{return localStorage.getItem(k)}catch(e){return null}};
const jsonOr=(s,d)=>{try{const v=JSON.parse(s);return v==null?d:v}catch(e){return d}};
