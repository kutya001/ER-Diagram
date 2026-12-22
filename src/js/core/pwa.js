/* ---- установка приложением (PWA): на file:// выключена, страница работает как обычный файл ---- */
const PWA={ev:null,sw:null,on:/^https?:$/.test(location.protocol)&&'serviceWorker' in navigator};
const pwaInstalled=()=>matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
function pwaUI(){$('#btnInstall').classList.toggle('on',!!PWA.ev&&!pwaInstalled());$('#btnUpdate').classList.toggle('on',!!PWA.sw)}
async function pwaInstall(){
  if(!PWA.ev)return toast('В меню браузера выберите «Установить приложение» (Chrome, Edge) или «Поделиться» → «На экран „Домой“» (iPhone, iPad)');
  const ev=PWA.ev;PWA.ev=null;pwaUI();ev.prompt();await ev.userChoice}
function pwaUpdate(){
  if(!PWA.sw)return;
  if(S.nodes.length&&!confirm('Приложение перезапустится. Заметки, запросы и скрипты сохранены, а файл базы нужно будет открыть заново.\n\nОбновить сейчас?'))return;
  const sw=PWA.sw;if(sw.state==='activated')return location.reload();/* уже включена из другой вкладки */
  sw.addEventListener('statechange',()=>{if(sw.state==='activated')location.reload()});sw.postMessage('SKIP_WAITING')}
$('#btnInstall').onclick=pwaInstall;$('#btnUpdate').onclick=pwaUpdate;
if(PWA.on){
  const link=document.createElement('link');link.rel='manifest';link.href='manifest.webmanifest';document.head.appendChild(link);
  addEventListener('beforeinstallprompt',e=>{e.preventDefault();PWA.ev=e;pwaUI()});
  addEventListener('appinstalled',()=>{PWA.ev=null;pwaUI();toast('Приложение установлено','ok')});
  const ready=sw=>{PWA.sw=sw;pwaUI();toast('Доступна новая версия — кнопка «Обновить» вверху')};
  navigator.serviceWorker.register('sw.js').then(reg=>{
    if(reg.waiting&&reg.active)ready(reg.waiting);
    reg.addEventListener('updatefound',()=>{const sw=reg.installing;sw.addEventListener('statechange',()=>{if(sw.state==='installed'&&reg.active)ready(sw)})})
  }).catch(e=>console.warn('Автономный режим недоступен:',e.message))}
