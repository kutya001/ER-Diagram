/* ================= SQL panel ================= */
const sqlOpts={views:false,stats:true,excl:'tSQLt',usage:false,deps:true,mods:true,defs:true};
function refreshSQL(){$('#sqlBox').value=genSQL(sqlOpts)}
refreshSQL();
$('#btnCopy').onclick=async()=>{try{await navigator.clipboard.writeText($('#sqlBox').value);toast('SQL скопирован в буфер обмена','ok')}catch(e){$('#sqlBox').select();document.execCommand('copy');toast('SQL скопирован','ok')}};
$('#btnDlSql').onclick=()=>download('erd_extract.sql',$('#sqlBox').value,'text/plain');
$('#btnOpts').onclick=e=>{e.stopPropagation();$('#optsPop').classList.toggle('on')};
document.addEventListener('click',e=>{if(!e.target.closest('#optsPop')&&!e.target.closest('#btnOpts'))$('#optsPop').classList.remove('on')});
$('#optApply').onclick=()=>{sqlOpts.views=$('#optViews').checked;sqlOpts.stats=$('#optStats').checked;sqlOpts.excl=$('#optExcl').value;sqlOpts.deps=$('#optDeps').checked;sqlOpts.usage=$('#optUsage').checked;sqlOpts.mods=$('#optMods').checked;sqlOpts.defs=$('#optDefs').checked&&sqlOpts.mods;refreshSQL();$('#optsPop').classList.remove('on');toast('Запрос пересобран')};
$('#btnSqlView').onclick=()=>{showScreen('welcome')};

/* ================= screens ================= */
function showScreen(w){$('#scrWelcome').classList.toggle('on',w==='welcome');$('#scrGraph').classList.toggle('on',w==='graph');if(w==='graph')resize()}

