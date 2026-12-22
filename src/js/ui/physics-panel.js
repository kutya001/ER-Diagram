/* ================= physics UI ================= */
const PH_CATS=[['Отталкивание узлов',['repel','range','collide','pad']],['Связи (пружины)',['link','dist','linkDeg']],['Гравитация',['schG','cenG']],['Движение',['damp','vmax','fmax','jit']],['Симуляция',['cool','steps']],['Вид связей',['ea','ew']]];
const PH_BY=Object.fromEntries(PH_DEF.map(d=>[d[0],d]));
const phDef=()=>{const o={eternal:false,paused:false,preset:''};PH_DEF.forEach(d=>o[d[0]]=d[5]);return o};
const getUP=()=>{try{return JSON.parse(localStorage.getItem('erdq.presets')||'{}')}catch(e){return {}}};
const setUP=u=>{try{localStorage.setItem('erdq.presets',JSON.stringify(u))}catch(e){}};
function phLoad(o){const pz=S.ph.paused;Object.assign(S.ph,phDef(),o);S.ph.paused=pz;CELL=Math.max(60,S.ph.range);S.gridOk=false}
function phSync(){CELL=Math.max(60,S.ph.range);S.gridOk=false;bump(1);S.needDraw=true;savePh()}
function buildPhys(){
  const up=getUP(),pc=(k,u)=>`<span class="pchip${S.ph.preset===k?' on':''}" data-${u?'u':'p'}="${escapeHtml(k)}">${escapeHtml(k)}${u?`<b class="px" data-del="${escapeHtml(k)}" title="Удалить">×</b>`:''}</span>`;
  let h=`<div class="phBtns"><button class="miniBtn" id="phShake">⚡ Встряхнуть</button><button class="miniBtn" id="phPause">${S.ph.paused?'▶ Пуск':'⏸ Пауза'}</button><button class="miniBtn" id="phReset">↺ Всё по умолчанию</button></div>
  <div class="phCap">Шаблоны</div><div class="pchips">${Object.keys(PH_PRE).map(k=>pc(k,0)).join('')}</div>
  <div class="phCap">Мои шаблоны</div><div class="pchips">${Object.keys(up).map(k=>pc(k,1)).join('')}<span class="pchip add" id="phSave">＋ сохранить текущие</span></div>`;
  PH_CATS.forEach(([nm,ks],ci)=>{h+=`<details open class="phCat"><summary>${nm}<button class="miniBtn" data-rc="${ci}" title="Сбросить категорию">↺</button></summary>`;
    if(nm==='Симуляция')h+=`<div class="phBtns"><label><input type="checkbox" id="phEt" ${S.ph.eternal?'checked':''}> вечное движение (не затухает)</label></div>`;
    for(const k of ks){const [,l,a,b,st]=PH_BY[k];h+=`<div class="phRow"><span>${l}</span><b id="pv_${k}">${S.ph[k]}</b><input type="range" id="pr_${k}" min="${a}" max="${b}" step="${st}" value="${S.ph[k]}"></div>`}
    h+='</details>'});
  h+='<div class="phBtns" style="padding-bottom:16px"><button class="miniBtn warn" id="phClear">🗑 Очистить кеш настроек</button></div>';
  $('#phBox').innerHTML=h}
$('#phBox').addEventListener('input',e=>{const t=e.target,m=/^pr_(.+)$/.exec(t.id);if(!m)return;const k=m[1],v=+t.value;S.ph[k]=v;S.ph.preset='';$('#pv_'+k).textContent=v;
  document.querySelectorAll('.pchip.on').forEach(x=>x.classList.remove('on'));
  if(k==='range'){CELL=Math.max(60,v);S.gridOk=false}if(k!=='ea'&&k!=='ew'&&k!=='steps')bump(.5);S.needDraw=true;savePh()});
$('#phBox').addEventListener('change',e=>{if(e.target.id==='phEt'){S.ph.eternal=e.target.checked;S.ph.preset='';bump(.5);savePh()}});
$('#phBox').addEventListener('click',e=>{const t=e.target,id=t.id;
  if(id==='phShake')bump(1);
  else if(id==='phPause'){S.ph.paused=!S.ph.paused;buildPhys();savePh()}
  else if(id==='phReset'){phLoad({});buildPhys();phSync()}
  else if(t.dataset.del){const u=getUP();delete u[t.dataset.del];setUP(u);buildPhys()}
  else if(t.dataset.rc!=null){e.preventDefault();PH_CATS[+t.dataset.rc][1].forEach(k=>S.ph[k]=PH_BY[k][5]);S.ph.preset='';CELL=Math.max(60,S.ph.range);buildPhys();phSync()}
  else if(id==='phSave'){const nm=(prompt('Название шаблона физики:')||'').trim();if(nm){const u=getUP(),o={...S.ph};delete o.paused;delete o.preset;u[nm]=o;setUP(u);S.ph.preset=nm;savePh();buildPhys()}}
  else if(id==='phClear')clearCache();
  else{const c=t.closest('.pchip');if(!c)return;
    if(c.dataset.p!=null){phLoad(PH_PRE[c.dataset.p]);S.ph.preset=c.dataset.p;buildPhys();phSync()}
    else if(c.dataset.u!=null){phLoad(getUP()[c.dataset.u]);S.ph.preset=c.dataset.u;buildPhys();phSync()}}});
