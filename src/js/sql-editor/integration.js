/* ---------- кнопки ---------- */
function edQbSql(){if(!S.nodes.length)return '';if(QB.key!==qbKey())qbLoad();if(!QB.tabs.length)return '';try{const D=qbDerive();return qbGen(D)}catch(e){return QB.sql||''}}
$('#edFromQb').onclick=()=>{const sql=edQbSql();if(!sql){toast('Конструктор пуст — откройте «⌗ Конструктор», соберите запрос и нажмите «✎ В редактор»');return}edInsertBlock(sql);toast('Запрос из конструктора вставлен','ok')};
$('#edQb').onclick=()=>{if(!S.nodes.length)return toast('Сначала загрузите JSON','err');qbOpen()};
$('#edJoin').onclick=()=>{if(!S.nodes.length)return toast('Сначала загрузите JSON','err');const off=edTa.selectionStart;let r=edRefAt(off);
  if(!r||r.n==null){const g=edSegAt(off),L=g?g.refs.filter(x=>x.n!=null):[];if(L.length)r={n:L[L.length-1].n}}
  if(!r||r.n==null){if(SE.obj&&SE.obj.n!=null)r=SE.obj;else return toast('Поставьте курсор на таблицу или колонку в запросе','err')}openJoinPicker(r.n,r.col)};
$('#edCopy').onclick=()=>copyTxt(edTa.value);
$('#edDl').onclick=()=>{const t=SE.tabs[SE.act];download((t.name||'script').replace(/[\\/:*?"<>|]+/g,'_')+'.sql',edTa.value,'text/plain')};
$('#edOpenF').onclick=()=>$('#edFile').click();
function edOpenFile(f){const rd=new FileReader();rd.onload=()=>{if(!edIsOpen())edOpen();edNewTab(String(rd.result).replace(/^\ufeff/,''),f.name.replace(/\.(sql|txt)$/i,''));toast('Открыт '+f.name,'ok')};rd.readAsText(f)}
$('#edFile').onchange=e=>{const f=e.target.files[0];if(f)edOpenFile(f);e.target.value=''};
/* перетаскивание из списка объектов: вставляем туда, куда показывает курсор. Выделенный текст внутри редактора двигает сам браузер */
edTa.addEventListener('dragstart',()=>{SE.dragOwn=true});addEventListener('dragend',()=>{SE.dragOwn=false});
const edDragOk=e=>!SE.dragOwn&&!hasFiles(e)&&[...e.dataTransfer.types].includes('text/plain');
edScroll.addEventListener('dragover',e=>{if(!edDragOk(e))return;e.preventDefault();e.dataTransfer.dropEffect='copy';const p=edPosAt(e.clientX,e.clientY);if(document.activeElement!==edTa)edTa.focus({preventScroll:true});if(edTa.selectionStart!==p||edTa.selectionEnd!==p)edTa.setSelectionRange(p,p)});
edScroll.addEventListener('drop',e=>{if(!edDragOk(e))return;const t=e.dataTransfer.getData('text/plain').replace(/\r\n?/g,'\n');e.preventDefault();if(!t)return;
  const p=edPosAt(e.clientX,e.clientY),s=edTa.value,w=/[\p{L}\p{N}_@#$\]]/u;edReplace(p,p,(w.test(s[p-1]||'')?' ':'')+t+(w.test(s[p]||'')||s[p]==='['?' ':''));edFocus()});
$('#edNoBrk').onchange=e=>{setBrk(!e.target.checked);SE.ix=null};
['edAutoAl','edAutoAc','edUpper'].forEach(id=>$('#'+id).addEventListener('change',()=>{try{localStorage.setItem('erdq.sqled.o',JSON.stringify({al:$('#edAutoAl').checked,ac:$('#edAutoAc').checked,up:$('#edUpper').checked}))}catch(e){}edFocus()}));
$('#edHelpBtn').onclick=()=>$('#edHelp').classList.add('on');$('#edHelpX').onclick=()=>$('#edHelp').classList.remove('on');$('#edHelp').addEventListener('mousedown',e=>{if(e.target.id==='edHelp')$('#edHelp').classList.remove('on')});
$('#edMain').addEventListener('mousedown',e=>{if(e.target.id==='edWrap'||e.target.id==='edScroll'||e.target.id==='edInner'||e.target.id==='edCodeBox'){e.preventDefault();edTa.focus();const L=edTa.value.length;edTa.setSelectionRange(L,L);edCaretUI(true)}});
addEventListener('resize',()=>{if(edIsOpen()&&SE.acOn)edAcPlace()});
/* Esc: подсказка → поиск → закрыть редактор (диалоги поверх редактора закрываются своими обработчиками) */
addEventListener('keydown',e=>{if(e.key!=='Escape'||!edIsOpen())return;
  if(document.querySelector('#qbDlg.on,#jpDlg.on,#codeDlg.on,#depDlg.on,#helpDlg.on,#expDlg.on')||$('#pal').classList.contains('on'))return;
  e.stopImmediatePropagation();e.preventDefault();
  if($('#edHelp').classList.contains('on')){$('#edHelp').classList.remove('on');return}
  if($('#ctx').classList.contains('on')){hideCtx();return}
  if(SE.acOn){edAcHide();return}if(SE.find.on){edFindClose();return}
  if(document.activeElement&&document.activeElement.closest&&document.activeElement.closest('#edTabs')){edFocus();return}
  if(document.activeElement&&document.activeElement.id==='edObjQ'&&$('#edObjQ').value){$('#edObjQ').value='';edObjBuild();return}
  if(document.activeElement===edTa&&Date.now()-(SE.escT||0)>1500){SE.escT=Date.now();toast('Esc ещё раз — закрыть редактор (скрипты сохраняются)');return}
  SE.escT=0;edClose()},true);
addEventListener('keydown',e=>{const tg=e.target.tagName;if(tg==='INPUT'||tg==='TEXTAREA'||tg==='SELECT'||e.ctrlKey||e.metaKey||e.altKey)return;
  if(isKey(e,'E')&&!document.querySelector('.mdl.on')&&!$('#pal').classList.contains('on')){e.preventDefault();edOpen()}});

/* ---------- вставка JOIN в нужное место запроса ---------- */
function edSegClauses(g){const A=SE.ana,T=A.T,s=A.text;let d=0,from=-1,stop=-1,sel=-1,last=-1;
  for(let k=g.t0;k<Math.min(g.t1,T.length);k++){const t=T[k];if(t.t==='ws'||t.t==='cm')continue;const v=s.slice(t.s,t.e);
    if(t.t==='op'){if(v==='(')d++;else if(v===')')d--;if(v!==';')last=k;continue}last=k;
    if(d!==0||t.t!=='id'||!(A.info[k]&&A.info[k].c==='sk'))continue;const u=v.toUpperCase();
    if(u==='SELECT'&&sel<0)sel=k;else if(u==='FROM'&&from<0&&sel>=0)from=k;else if(from>=0&&stop<0&&['WHERE','GROUP','ORDER','HAVING','UNION','EXCEPT','INTERSECT','OPTION','FOR'].includes(u))stop=k}
  return {sel,from,stop,last}}
function edSigEndBefore(k){const T=SE.ana.T;for(let j=k-1;j>=0;j--)if(T[j].t!=='ws'&&T[j].t!=='cm')return T[j].e;return 0}
function edAddJoin(g,join,cols){const A=SE.ana;const c=g?edSegClauses(g):{from:-1};
  if(c.from<0){edInsertLine(join);return false}
  const T=A.T,jp=c.stop>=0?edSigEndBefore(c.stop):T[c.last].e,ind=edLineInd(T[c.from].s);
  edReplace(jp,jp,'\n'+ind+join);
  if(cols&&cols.length){const A2=SE.ana,g2=edSegAt(T[c.from].s),c2=edSegClauses(g2);if(c2.from>=0){const cp=edSigEndBefore(c2.from),si=edLineInd(A2.T[c2.sel].s)+ED_IND;edReplace(cp,cp,',\n'+si+cols.join(',\n'+si))}}
  return true}

/* ---------- связь редактора с остальным интерфейсом ---------- */
$('#btnEd').onclick=()=>edOpen();
$('#qbToEd').onclick=()=>{if(!QB.tabs.length||!QB.sql)return toast('Запрос пуст — добавьте таблицы','err');const sql=QB.sql,under=edIsOpen();qbClose();
  if(under){edInsertBlock(sql);toast('Запрос вставлен в редактор','ok')}else edOpen({text:sql,name:'Конструктор'})};
$('#cdEd').onclick=()=>{const m=CD.m;if(!m||!m.def)return;closeCode();edOpen({text:m.def,name:m.n})};
$('#pEd').onclick=()=>{if($('#pSql').style.display!=='block'||!$('#pSql').value)return toast('Сначала найдите путь','err');edOpen({text:$('#pSql').value,name:'Путь'})};
$('#jpEd').onclick=()=>{const tg=JP.tg[JP.sel];if(!tg)return toast('Выберите, с чем соединить','err');
  if(edIsOpen()){const g=edSegAt(edTa.selectionStart),a=S.nodes[JP.i],b=S.nodes[tg.t],inQ=g&&g.refs.find(r=>r.n===JP.i);
    if(inQ){const aAl=inQ.alias||a.t,bAl=edMkAlias(b,g,[normS(aAl)]),ty=$('#jpType').value;
      const cond=tg.pairs.map(p=>`${bAl}.${qbQ(p[1])} = ${aAl}.${qbQ(p[0])}`).join(' AND '),cols=[...JP.R].map(c=>bAl+'.'+qbQ(c));closeJP();
      const ok=edAddJoin(g,`${ty==='INNER'?'INNER':'LEFT'} JOIN ${edQN(b)} ${bAl} ON ${cond}`,cols);toast(ok&&cols.length?'JOIN и столбцы ('+cols.length+') добавлены в запрос':'JOIN добавлен в запрос','ok');edFocus();return}
    const r=jpSql();closeJP();if(r){edInsertBlock(r.sql);toast('Запрос с JOIN вставлен','ok')}return}
  const r=jpSql();if(!r)return;closeJP();edOpen({text:r.sql,name:'JOIN '+S.nodes[JP.i].t})};

