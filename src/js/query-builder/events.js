/* --- события --- */
function qbMidRefresh(){const st=$('#qbMidScr').scrollTop;qbRenderMid(QB.D);$('#qbMidScr').scrollTop=st}
function qbWAt(p){const ix=String(p).split('.').map(Number);let arr=QB.where,node=null;for(let i=0;i<ix.length;i++){node=arr[ix[i]];if(!node)return null;if(i<ix.length-1){if(!node.g)return null;arr=node.items}}return {arr,k:ix[ix.length-1],node}}
function qbDefOp(col){const cat=typeCat(col.y);return cat==='str'?'CONTAINS':cat==='dt'?'>=':'='}
function qbAddCond(arr,tid,cn,path){const it=QB.D.byId.get(tid),col=it&&qbCol(it.n,cn);if(!col)return;arr.push({t:tid,c:cn,op:qbDefOp(col),v:'',v2:''});QBU.col.delete('where');qbSave();qbRender();
  const rows=$('#qbMidScr').querySelectorAll('[data-s=where] .qbW[data-p]');let el=null;rows.forEach(r=>{if(path==null||r.dataset.p.startsWith(path))el=r});if(el){const v=el.querySelector('[data-a=wv]');if(v)v.focus();el.scrollIntoView({block:'nearest'})}}
function qbOrd(tid,cn,d){const i=QB.order.findIndex(x=>x.col==null&&x.t===tid&&x.c===cn);if(i>=0)QB.order[i].d=d;else QB.order.push({t:tid,c:cn,d});qbSave();qbRender()}
function qbColDel(k){const c=QB.cols[k];if(!c)return;QB.cols.splice(k,1);if(qbIsPlain(c)&&!QB.cols.some(x=>x.t===c.t&&x.c===c.c&&qbIsPlain(x)))QB.order=QB.order.filter(x=>!(x.col==null&&x.t===c.t&&x.c===c.c));qbColGone(c.id)}
function qbFieldMenu(x,y,tid,cn,k){const D=QB.D,it=D.byId.get(tid),col=it&&qbCol(it.n,cn);if(!col)return;const cat=typeCat(col.y),ref='{'+tid+'.'+cn+'}',num=['int','dec','float'].includes(cat)&&(col.y||'').toLowerCase()!=='bit';
  const addE=(e,as)=>{QB.cols.push({id:QB.seq++,e,as,agg:''});qbSave();qbRender()},addA=agg=>{QB.cols.push({id:QB.seq++,t:tid,c:cn,as:'',agg});qbSave();qbRender()};
  const A=[{h:it.a+'.'+cn+' · '+eFmt(col)},{t:'⚑ Фильтр по этому полю',f:()=>qbAddCond(QB.where,tid,cn)},{t:'▲ Сортировать по возрастанию',f:()=>qbOrd(tid,cn,'ASC')},{t:'▼ Сортировать по убыванию',f:()=>qbOrd(tid,cn,'DESC')},'-',
    {t:'Σ Посчитать строки по этому полю',s:'GROUP BY',f:()=>{qbPick(tid,cn,true);if(!QB.cols.some(qbIsStar))QB.cols.push({id:QB.seq++,c:'*',as:'',agg:''});qbSave();qbRender()}},{t:'Количество уникальных значений',s:'COUNT DISTINCT',f:()=>addA('COUNT DISTINCT')}];
  if(num)A.push({t:'Сумма',s:'SUM',f:()=>addA('SUM')},{t:'Среднее',s:'AVG',f:()=>addA('AVG')});
  A.push({t:'Минимум',s:'MIN',f:()=>addA('MIN')},{t:'Максимум',s:'MAX',f:()=>addA('MAX')},'-');
  if(cat==='dt')A.push({t:'Год',s:'YEAR',f:()=>addE('YEAR('+ref+')',cn+'_year')},{t:'Месяц (первое число)',s:'DATEFROMPARTS',f:()=>addE(`DATEFROMPARTS(YEAR(${ref}), MONTH(${ref}), 1)`,cn+'_month')},{t:'Дата без времени',s:'CAST AS date',f:()=>addE('CAST('+ref+' AS date)',cn+'_date')});
  if(cat==='str')A.push({t:'Без пробелов по краям',s:'TRIM',f:()=>addE('LTRIM(RTRIM('+ref+'))',cn)},{t:'В верхнем регистре',s:'UPPER',f:()=>addE('UPPER('+ref+')',cn)},{t:'Длина строки',s:'LEN',f:()=>addE('LEN('+ref+')',cn+'_len')});
  if(num)A.push({t:'Округлить до 2 знаков',s:'ROUND',f:()=>addE('ROUND('+ref+', 2)',cn)});
  A.push({t:'Заменить пустое (NULL) значением',s:'ISNULL',f:()=>addE('ISNULL('+ref+', '+(cat==='str'?"''":cat==='dt'?"'1900-01-01'":'0')+')',cn)},{t:'Своё выражение с этим полем…',s:'ƒ',f:()=>{QB.cols.push({id:QB.seq++,e:ref,as:'',agg:''});qbSave();qbRender();qbFocusExpr(QB.cols.length-1)}});
  if(k!=null)A.push('-',{t:'⧉ Дублировать столбец',f:()=>{const c=QB.cols[k];QB.cols.splice(k+1,0,Object.assign({},c,{id:QB.seq++,as:''}));qbSave();qbRender()}});
  A.push('-',{t:'⋈ Соединить с таблицей по этому полю…',f:()=>openJoinPicker(it.n.i,cn,tid)},{t:'⧉ Копировать имя',f:()=>copyTxt(cn)});showCtx(x,y,A)}
function qbFocusExpr(k){const el=$('#qbMidScr').querySelector(`.qc[data-k="${k}"] input.qe`);if(el){el.focus();el.setSelectionRange(el.value.length,el.value.length);el.scrollIntoView({block:'nearest'})}}
function qbScenario(kind,anchor){
  if(kind==='last'){qbFieldPick(anchor,(t,c)=>{setTimeout(()=>qbFieldPick(anchor,(t2,c2)=>{
      if(!QB.o.sub){QB.o.sub=true;toast('Включены подзапросы: «последняя запись» строится через ROW_NUMBER и внешний фильтр')}
      QB.cols=QB.cols.filter(x=>x.as!=='rn');QB.cols.push({id:QB.seq++,e:`ROW_NUMBER() OVER (PARTITION BY {${t}.${c}} ORDER BY {${t2}.${c2}} DESC)`,as:'rn',agg:''});
      QB.outer={on:true,w:[{name:'rn',op:'=',v:'1',v2:''}]};QB.o.top=0;qbSave();qbRender()},'Шаг 2 из 2: по какому полю определить «последнюю» (дата, номер)'),30)},'Шаг 1 из 2: для каждого значения какого поля нужна последняя запись');return}
  qbFieldPick(anchor,(t,c)=>{QB.cols=[{id:QB.seq++,t,c,as:'',agg:''}];const st={id:QB.seq++,c:'*',as:'cnt',agg:''};QB.cols.push(st);QB.having=kind==='dup'?[{col:st.id,op:'>',v:'1',v2:''}]:[];QB.order=[{col:st.id,d:'DESC'}];qbSave();qbRender();
    toast(kind==='dup'?'Готово: значения, которые встречаются больше одного раза':'Готово: количество строк по каждому значению','ok')},kind==='dup'?'По какому полю искать дубли':'По какому полю считать строки')}
/* шапка */
$('#btnQb').onclick=()=>qbOpen();
$('#qbX').onclick=qbClose;
$('#qbClear').onclick=()=>{if(!QB.tabs.length)return;qbReset();qbSave();$('#qbInfo').textContent='';qbRender();toast('Запрос очищен · ↶ вернёт его обратно')};
$('#qbUndo').onclick=()=>qbHistGo(false);$('#qbRedo').onclick=()=>qbHistGo(true);
$('#qbSet').onclick=e=>qbSetMenu(e.currentTarget);$('#qbSaved').onclick=e=>qbSavedMenu(e.currentTarget);
$('#qbPathBtn').onclick=e=>{const p=$('#qbPathPop'),b=$('#qbDlg .box').getBoundingClientRect(),r=e.currentTarget.getBoundingClientRect();qbPopHide();p.classList.toggle('on');p.style.left=Math.max(8,Math.min(r.left-b.left,b.width-p.offsetWidth-8))+'px';p.style.top=(r.bottom-b.top+4)+'px';if(p.classList.contains('on'))$('#qbA').focus()};
$('#qbCopy').onclick=()=>{copyTxt(QB.sql)};
$('#qbDl').onclick=()=>download((QB.name||'query').replace(/[\\/:*?"<>|]+/g,'_')+'.sql',QB.sql,'text/plain');
$('#qbFmt').onclick=()=>{QB.o.cmt=!QB.o.cmt;qbSave();qbRender()};
$('#qbGraph').onclick=()=>{const ids=[...new Set(QB.tabs.map(t=>t.i))];if(!ids.length)return;qbClose();setLocalCustom(ids,'Запрос ('+ids.length+' табл.)')};
$('#qbAdvHead').onclick=()=>{QBU.adv=!QBU.adv;qbUiSave();qbOut()};
function qbResolve(v){v=v.trim();if(!v)return -1;const i=keyToIdx(v);if(i>=0)return i;const r=qbAcSearch(v);
  if(r.length===1)return r[0].i;toast(r.length?'Уточните «'+v+'»: найдено '+r.length+' — выберите из списка':'Таблица «'+v+'» не найдена','err');return -1}
$('#qbGo').onclick=()=>{const a=qbResolve($('#qbA').value),b=qbResolve($('#qbB').value);if(a<0||b<0)return;$('#qbPathPop').classList.remove('on');qbPath(a,b)};
qbAcBind($('#qbAdd'),n=>{$('#qbAdd').value='';qbJoinAny(n.i);$('#qbAdd').focus()});
qbAcBind($('#qbA'),n=>{$('#qbA').value=n.key;$('#qbB').focus()});
qbAcBind($('#qbB'),n=>{$('#qbB').value=n.key;if($('#qbA').value.trim())$('#qbGo').click()});
$('#qbCF').addEventListener('input',e=>{QB.cf=e.target.value;if(QB.D)qbRenderTabs(QB.D)});
$('#qbAdv').addEventListener('click',e=>{const b=e.target.closest('[data-fix]');if(b&&QB.fixes[+b.dataset.fix])QB.fixes[+b.dataset.fix]()});
/* левая панель */
$('#qbTabs').addEventListener('click',e=>{
  const T=e.target.closest('.qbT'),b=e.target.closest('[data-a]');if(!T||!b)return;const t=qbTab(+T.dataset.id);if(!t)return;const a=b.dataset.a,st=$('#qbTabs').scrollTop;
  if(a==='tog'){t.open=!t.open;qbSave();qbRenderTabs(QB.D);$('#qbTabs').scrollTop=st}
  else if(a==='rm')qbRemove(t.id);
  else if(a==='join')qbJoinMenu(b,t.id);
  else if(a==='goto'){qbClose();gotoTable(t.i)}
  else if(a==='fmenu'){e.preventDefault();const r=b.getBoundingClientRect();qbFieldMenu(r.left,r.bottom+2,t.id,b.dataset.c)}
  else if((a==='all'||a==='none')&&QB.cf.trim()){const n=S.nodes[t.i],cfT=normS(QB.cf.trim()).split(/\s+/).filter(Boolean);
    for(const c of n.cols){const h=normS(c.n+' '+qbDesc(n,c));if(cfT.every(x=>h.includes(x)))qbPick(t.id,c.n,a==='all')}qbSave();qbRender()}
  else if(['all','none','pk','def'].includes(a)){const n=S.nodes[t.i];
    for(const c of n.cols)qbPick(t.id,c.n,false);
    const names=a==='all'?n.cols.map(c=>c.n):a==='pk'?n.cols.filter(c=>c.pk).map(c=>c.n):a==='def'?qbDefCols(n,QB.tabs[0]===t):[];
    for(const c of names)qbPick(t.id,c,true);qbSave();qbRender()}});
$('#qbTabs').addEventListener('contextmenu',e=>{const r=e.target.closest('.qbC'),T=e.target.closest('.qbT');if(!r||!T)return;e.preventDefault();richTipHide();qbFieldMenu(e.clientX,e.clientY,+T.dataset.id,r.dataset.tc)});
$('#qbTabs').addEventListener('change',e=>{
  const T=e.target.closest('.qbT'),a=e.target.dataset.a;if(!T||!a)return;const t=qbTab(+T.dataset.id);if(!t)return;
  if(a==='pick'){qbPick(t.id,e.target.dataset.c,e.target.checked);e.target.closest('.qbC').classList.toggle('on',e.target.checked);QBU.col.delete('cols');qbSave();qbMidRefresh();qbOut()}
  else if(a==='alias'){t.alias=e.target.value.trim();qbSave();qbRender()}});
$('#qbTabs').addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.dataset.a==='alias')e.target.blur()});
/* центр */
function qbSubList(el){const P=el.closest('[data-p]'),R=el.closest('.qc[data-k]');if(P){const w=qbWAt(P.dataset.p);return w&&w.node.ex?{n:S.nodeByKey.get(w.node.ex.key),L:w.node.ex.w||(w.node.ex.w=[])}:null}
  if(R){const c=QB.cols[+R.dataset.k];return c&&c.sq?{n:S.nodeByKey.get(c.sq.key),L:c.sq.w||(c.sq.w=[])}:null}return null}
function qbCondTarget(el,pf){if(pf==='w'){const P=el.closest('[data-p]'),w=P&&qbWAt(P.dataset.p);return w?w.node:null}
  if(pf==='h'){const H=el.closest('[data-h]');return H?QB.having[+H.dataset.h]:null}
  if(pf==='o'){const O=el.closest('[data-ow]');return O&&QB.outer?QB.outer.w[+O.dataset.ow]:null}
  const I=el.closest('[data-i]'),S2=qbSubList(el);return I&&S2?S2.L[+I.dataset.i]:null}
/* столбец, к которому относится условие: по нему проверяется значение */
function qbCondCol(el,pf,w){const D=QB.D;
  if(pf==='w'){const it=D.byId.get(w.t);return it&&qbCol(it.n,w.c)}
  if(pf==='h'){const c=qbSel(D).find(x=>x.id===w.col);return c&&qbOutType(c,D)}
  if(pf==='o'){const sel=qbSel(D),k=qbNames(sel,D,true).findIndex(n=>n.name===w.name);return k<0?null:qbOutType(sel[k],D)}
  const s=qbSubList(el);return s&&s.n?qbCol(s.n,w.c):null}
$('#qbMidScr').addEventListener('click',e=>{
  const b=e.target.closest('[data-a]');if(!b)return;const a=b.dataset.a,R=b.closest('.qc[data-k]'),k=R?+R.dataset.k:-1,J=b.closest('.qj[data-id]'),t=J?qbTab(+J.dataset.id):null,P=b.closest('[data-p]'),D=QB.D;
  if(a==='stog'){if(e.target.closest('button,select,input'))return;const s=b.closest('.qs').dataset.s;QBU.col.has(s)?QBU.col.delete(s):QBU.col.add(s);qbUiSave();qbMidRefresh();return}
  if(a==='eadd'){qbJoinAny(+b.dataset.i);return}
  if(a==='epath'){$('#qbPathBtn').click();return}
  if(a==='esv'){const x=qbSavedList()[+b.dataset.sv];if(x){qbSetState(x.st);QB.name=x.name;qbSave();qbRender()}return}
  /* соединения */
  if(a==='jadd'){qbJoinMenu(b,null);return}
  if(t&&a==='rm'){qbRemove(t.id);return}
  if(t&&a==='jroot'){qbReroot(t.id);return}
  if(t&&(a==='jpadd'||a==='jpdel')){const it=D.byId.get(t.id),pairs=(it.j.opt?it.j.opt.pairs:[]).map(p=>p.slice());
    if(a==='jpadd'){const f=it.j.from.n,used=new Set(pairs.map(p=>p[1]));let g=null;for(const y of it.n.cols){if(used.has(y.n))continue;const x=f.cols.find(x=>normS(x.n)===normS(y.n));if(x){g=[x.n,y.n];break}}pairs.push(g||[f.cols[0].n,it.n.cols[0].n])}
    else pairs.splice(+b.closest('[data-pi]').dataset.pi,1);const fk=it.j.opts.find(o=>!o.manual&&JSON.stringify(o.pairs)===JSON.stringify(pairs));if(fk){t.fk=fk.id;t.on=null}else{t.fk='on';t.on=pairs}qbSave();qbRender();return}
  /* столбцы */
  if(a==='cfield'){qbFieldPick(b,(ti,c)=>{qbPick(ti,c,true);qbSave();qbRender()},'Добавить поле в результат');return}
  if(a==='cexpr'){QB.cols.push({id:QB.seq++,e:'',as:'',agg:''});qbSave();qbRender();qbFocusExpr(QB.cols.length-1);return}
  if(a==='cnt'){if(!QB.cols.some(qbIsStar))QB.cols.push({id:QB.seq++,c:'*',as:'',agg:''});else toast('COUNT(*) уже есть в столбцах');qbSave();qbRender();return}
  if(a==='csq'){qbJoinMenu(b,null,r=>{QB.cols.push({id:QB.seq++,sq:{key:r.t.key,from:r.it.t.id,pairs:r.o.pairs,fn:'COUNT',c:'',w:[]},as:'',agg:''});qbSave();qbRender()},'Столбец-подзапрос: из какой связанной таблицы');return}
  if(a==='clr'){QB.cols=[];QB.order=QB.order.filter(x=>x.col==null);QB.having=[];qbSave();qbRender();return}
  if(a==='del'&&R){qbColDel(k);qbSave();qbRender();return}
  if(a==='cgone'){const i=QB.cols.findIndex(c=>c.id===+b.dataset.id);if(i>=0)qbColDel(i);qbSave();qbRender();return}
  if(a==='sort'&&R){const c=QB.cols[k];if(!c)return;const pl=qbIsPlain(c),i=pl?QB.order.findIndex(x=>x.col==null&&x.t===c.t&&x.c===c.c):QB.order.findIndex(x=>x.col===c.id);
    if(i<0)QB.order.push(pl?{t:c.t,c:c.c,d:'ASC'}:{col:c.id,d:'ASC'});else if(QB.order[i].d==='ASC')QB.order[i].d='DESC';else QB.order.splice(i,1);qbSave();qbRender();return}
  if(a==='cmenu'&&R){const c=QB.cols[k],r=b.getBoundingClientRect();if(qbIsPlain(c))qbFieldMenu(r.left,r.bottom+2,c.t,c.c,k);
    else showCtx(r.left,r.bottom+2,[{h:qbColLabel(c,D)},{t:'⧉ Дублировать столбец',f:()=>{QB.cols.splice(k+1,0,JSON.parse(JSON.stringify(Object.assign({},c,{id:QB.seq++,as:''}))));qbSave();qbRender()}},{t:'↑ В начало списка',f:()=>{QB.cols.unshift(QB.cols.splice(k,1)[0]);qbSave();qbRender()}},{t:'↓ В конец списка',f:()=>{QB.cols.push(QB.cols.splice(k,1)[0]);qbSave();qbRender()}}]);return}
  if(a==='xfield'){qbInsArm(b);qbFieldPick(b,(ti,c)=>{const it=QB.D.byId.get(ti);qbInsExpr(it.a+'.'+(/^[\p{L}_][\p{L}\p{N}_]*$/u.test(c)?c:'['+c+']'))},'Вставить поле в выражение');return}
  if(a==='xfn'){qbInsArm(b);qbFnMenu(b);return}
  /* фильтры */
  if(a==='rconn'){QB.o.wg=b.dataset.v;qbSave();qbRender();return}
  if(a==='wadd'){const g=P?qbWAt(P.dataset.p):null,arr=g&&g.node.g?g.node.items:QB.where,path=g&&g.node.g?P.dataset.p:null;qbFieldPick(b,(ti,c)=>qbAddCond(arr,ti,c,path),'Условие: по какому полю');return}
  if(a==='gadd'){qbFieldPick(b,(ti,c)=>{const g={g:QB.o.wg==='AND'?'OR':'AND',items:[]};QB.where.push(g);qbAddCond(g.items,ti,c,String(QB.where.length-1))},'Новая группа условий: первое поле');return}
  if(a==='wxadd'){QB.where.push({x:''});qbSave();qbRender();const el=$('#qbMidScr').querySelectorAll('[data-s=where] input[data-a=wx]');if(el.length)el[el.length-1].focus();return}
  if(a==='exnew'){qbJoinMenu(b,null,r=>{QB.where.push({ex:{key:r.t.key,from:r.it.t.id,pairs:r.o.pairs,not:false,w:[]}});qbSave();qbRender()},'Есть / нет записей: в какой связанной таблице');return}
  if(a==='wdel'&&P){const w=qbWAt(P.dataset.p);if(!w)return;w.arr.splice(w.k,1);const pp=P.dataset.p.split('.');if(pp.length>1&&!w.arr.length){const g=qbWAt(pp.slice(0,-1).join('.'));if(g)g.arr.splice(g.k,1)}qbSave();qbRender();return}
  if(a==='exadd'||a==='sqadd'){const s=qbSubList(b);if(!s||!s.n)return;const c=s.n.cols.find(c=>!c.pk)||s.n.cols[0];s.L.push({c:c.n,op:qbDefOp(c),v:'',v2:''});qbSave();qbRender();return}
  if(a==='exdel'||a==='sqwdel'){const s=qbSubList(b);if(!s)return;s.L.splice(+b.closest('[data-i]').dataset.i,1);qbSave();qbRender();return}
  /* итоги */
  if(a==='gfield'){qbFieldPick(b,(ti,c)=>{qbPick(ti,c,true);qbSave();qbRender()},'Группировать по полю');return}
  if(a==='gagg'){const r=b.getBoundingClientRect(),pick=agg=>()=>setTimeout(()=>qbFieldPick(b,(ti,c)=>{QB.cols.push({id:QB.seq++,t:ti,c,as:'',agg});qbSave();qbRender()},'Итог '+agg+': по какому полю'),20);
    showCtx(r.left,r.bottom+2,[{h:'какой итог добавить'},{t:'Количество строк',s:'COUNT(*)',f:()=>{if(!QB.cols.some(qbIsStar))QB.cols.push({id:QB.seq++,c:'*',as:'',agg:''});qbSave();qbRender()}},{t:'Сумма по полю…',s:'SUM',f:pick('SUM')},{t:'Среднее по полю…',s:'AVG',f:pick('AVG')},{t:'Минимум…',s:'MIN',f:pick('MIN')},{t:'Максимум…',s:'MAX',f:pick('MAX')},{t:'Количество уникальных…',s:'COUNT DISTINCT',f:pick('COUNT DISTINCT')}]);return}
  if(a==='gclr'){QB.cols=QB.cols.filter(c=>!qbIsAgg(c));const ids=new Set(QB.cols.map(c=>c.id));QB.having=[];QB.order=QB.order.filter(x=>x.col==null||ids.has(x.col));qbSave();qbRender();return}
  if(a==='sc'){qbScenario(b.dataset.v,b);return}
  if(a==='hadd'){const c=qbSel(D).find(qbIsAgg);if(!c)return;QB.having.push({col:c.id,op:'>',v:'',v2:''});qbSave();qbRender();return}
  if(a==='hdel'){QB.having.splice(+b.closest('[data-h]').dataset.h,1);qbSave();qbRender();return}
  if(a==='hconn'){QB.o.hg=b.dataset.v;qbSave();qbRender();return}
  /* сортировка, ограничение */
  if(a==='oadd'){qbFieldPick(b,(ti,c)=>qbOrd(ti,c,'ASC'),'Сортировать по полю');return}
  if(a==='odel'){e.stopPropagation();QB.order.splice(+b.closest('[data-ok]').dataset.ok,1);qbSave();qbRender();return}
  if(a==='odir'){const x=QB.order[+b.dataset.ok];if(x){x.d=x.d==='DESC'?'ASC':'DESC';qbSave();qbRender()}return}
  if(a==='top'){QB.o.top=+b.dataset.v;qbSave();qbRender();return}
  if(a==='owadd'){const nm=qbNames(qbSel(D),D,true);if(!nm.length)return toast('Сначала выберите столбцы результата','err');QB.outer.w.push({name:nm[nm.length-1].name,op:'=',v:'',v2:''});qbSave();qbRender();return}
  if(a==='owdel'){QB.outer.w.splice(+b.closest('[data-ow]').dataset.ow,1);qbSave();qbRender();return}});
$('#qbMidScr').addEventListener('input',e=>{
  const el=e.target,a=el.dataset.a,R=el.closest('.qc[data-k]');
  if(el.dataset.o==='top'){QB.o.top=Math.max(0,parseInt(el.value)||0);qbSave(1);qbOut();return}
  if(!a)return;
  if(a==='as'&&R){QB.cols[+R.dataset.k].as=el.value.trim();qbSave(1);qbOut();return}
  if(a==='expr'&&R){const c=QB.cols[+R.dataset.k];c.e=qbExprParse(el.value,QB.D);const m=R.querySelector('.qcMsg');if(m)m.textContent=c.e.trim()?qbExprCheck(c.e,QB.D):'';qbSave(1);qbOut();return}
  if(a==='wx'){const P=el.closest('[data-p]'),w=qbWAt(P.dataset.p);if(!w)return;w.node.x=qbExprParse(el.value,QB.D);const m=P.querySelector('.qcMsg');if(m)m.textContent=w.node.x.trim()?qbExprCheck(w.node.x,QB.D):'';qbSave(1);qbOut();return}
  const m=/^(w|ex|sqw|h|o)(v2|v)$/.exec(a);if(m&&el.tagName==='INPUT'){const w=qbCondTarget(el,m[1]);if(!w)return;w[m[2]]=el.value;const col=qbCondCol(el,m[1],w),bad=col?qbValMsg(col,w,QB.D):'';el.title=bad;el.classList.toggle('bad',!el.value.trim()||!!bad);qbSave(1);qbOut()}});
$('#qbMidScr').addEventListener('change',e=>{
  const el=e.target,a=el.dataset.a,R=el.closest('.qc[data-k]'),J=el.closest('.qj[data-id]'),t=J?qbTab(+J.dataset.id):null,D=QB.D;
  if(el.dataset.o==='distinct'){QB.o.distinct=el.checked;qbSave();qbRender();return}
  if(el.dataset.o==='cte'){QB.o.cte=el.value==='1';qbSave();qbRender();return}
  if(!a)return;
  if(a==='outer'){QB.outer=QB.outer||{on:false,w:[]};QB.outer.on=el.checked;qbSave();qbRender();return}
  if(t&&a==='jtype'){t.type=el.value;qbSave();qbRender();return}
  if(t&&a==='jfk'){t.fk=el.value;const it=D.byId.get(t.id),o=it&&it.j.opts.find(x=>x.id===t.fk);if(o&&!o.manual)t.type=qbEffLeft(qbTab(t.from))?'LEFT':qbDefType(it.j.from.n.i,t.i,o);qbSave();qbRender();return}
  if(t&&(a==='jl'||a==='jr')){const it=D.byId.get(t.id),pairs=it.j.opt.pairs.map(p=>p.slice()),pi=+el.closest('[data-pi]').dataset.pi;pairs[pi][a==='jl'?0:1]=el.value;
    const fk=it.j.opts.find(o=>!o.manual&&JSON.stringify(o.pairs)===JSON.stringify(pairs));if(fk){t.fk=fk.id;t.on=null}else{t.fk='on';t.on=pairs}qbSave();qbRender();return}
  if(t&&a==='jfrom'){const nf=qbTab(+el.value);if(!nf)return;t.from=nf.id;const opts=qbJoinOpts(nf.i,t.i);
    if(opts.length){t.fk=opts[0].id;t.on=null}else{const A=S.nodes[nf.i],B=S.nodes[t.i];let g=[];for(const y of B.cols){const x=A.cols.find(x=>normS(x.n)===normS(y.n)&&typeCat(x.y)===typeCat(y.y));if(x){g=[[x.n,y.n]];break}}t.fk='on';t.on=g}
    /* порядок: родитель всегда раньше потомка */
    const done=new Set(),out=[];let guard=0;while(out.length<QB.tabs.length&&guard++<999)for(const x of QB.tabs)if(!done.has(x.id)&&(x.from==null||done.has(x.from))){done.add(x.id);out.push(x)}
    if(out.length===QB.tabs.length)QB.tabs=out;qbSave();qbRender();return}
  if(a==='agg'&&R){const c=QB.cols[+R.dataset.k];c.agg=el.value;if(!c.agg)qbColGone(c.id);QBU.col.delete('group');qbSave();qbRender();return}
  if(a==='sqfn'&&R){const c=QB.cols[+R.dataset.k];c.sq.fn=el.value;if(el.value!=='COUNT'&&!c.sq.c){const n=S.nodeByKey.get(c.sq.key),x=n.cols.find(x=>['int','dec','float'].includes(typeCat(x.y))&&!x.pk&&!x.fk)||n.cols[0];c.sq.c=x.n}qbSave();qbRender();return}
  if(a==='sqc'&&R){QB.cols[+R.dataset.k].sq.c=el.value;qbSave();qbRender();return}
  if(a==='gconn'){const w=qbWAt(el.closest('[data-p]').dataset.p);if(w){w.node.g=el.value;qbSave();qbRender()}return}
  if(a==='wcol'){const w=qbWAt(el.closest('[data-p]').dataset.p);if(!w)return;const i=el.value.indexOf('|');w.node.t=+el.value.slice(0,i);w.node.c=el.value.slice(i+1);const it=D.byId.get(w.node.t),col=qbCol(it.n,w.node.c);
    if(!qbOpsFor(col).some(o=>o[0]===w.node.op)){w.node.op=qbDefOp(col);w.node.v='';w.node.v2=''}qbSave();qbRender();return}
  if(a==='exnot'){const w=qbWAt(el.closest('[data-p]').dataset.p);if(w){w.node.ex.not=el.value==='1';qbSave();qbRender()}return}
  if(a==='exc'||a==='sqwc'){const s=qbSubList(el),w=s&&s.L[+el.closest('[data-i]').dataset.i];if(!w)return;w.c=el.value;const col=qbCol(s.n,w.c);if(!qbOpsFor(col).some(o=>o[0]===w.op)){w.op=qbDefOp(col);w.v='';w.v2=''}qbSave();qbRender();return}
  if(a==='hcol'){const h=QB.having[+el.closest('[data-h]').dataset.h];if(h){h.col=+el.value;qbSave();qbRender()}return}
  if(a==='owname'){const w=QB.outer.w[+el.closest('[data-ow]').dataset.ow];if(w){w.name=el.value;qbSave();qbRender()}return}
  const m=/^(w|ex|sqw|h|o)(op|v2|v)$/.exec(a);
  if(m){const w=qbCondTarget(el,m[1]);if(!w)return;if(m[2]==='op'){w.op=el.value;if(w.op==='PRESET')w.v=QB_PRE.some(p=>p[0]===w.v)?w.v:'d30';else if(QB_PRE.some(p=>p[0]===w.v))w.v='';qbSave();qbRender()}
    else if(el.tagName==='SELECT'){w[m[2]]=el.value;el.classList.toggle('bad',!el.value);qbSave();qbOut()}}});
/* вставка столбца из Excel в список IN */
$('#qbMidScr').addEventListener('paste',e=>{const el=e.target;if(el.tagName!=='INPUT'||!/v$/.test(el.dataset.a||''))return;const tx=(e.clipboardData||window.clipboardData).getData('text');if(!/[\n\t]/.test(tx.trim()))return;
  e.preventDefault();const v=tx.split(/[\r\n\t]+/).map(s=>s.trim()).filter(Boolean).join(', ');el.setRangeText(v,el.selectionStart,el.selectionEnd,'end');el.dispatchEvent(new Event('input',{bubbles:true}))});
/* перетаскивание: порядок столбцов и сортировки */
$('#qbMidScr').addEventListener('dragstart',e=>{const g=e.target.closest('.grip'),o=e.target.closest('[data-ok]');
  if(g){QBU.drag={kind:'c',k:+g.closest('.qc').dataset.k};e.dataTransfer.effectAllowed='move';e.dataTransfer.setData('text/plain','');g.closest('.qc').classList.add('drg')}
  else if(o){QBU.drag={kind:'o',k:+o.dataset.ok};e.dataTransfer.effectAllowed='move';e.dataTransfer.setData('text/plain','')}else e.preventDefault()});
$('#qbMidScr').addEventListener('dragover',e=>{const d=QBU.drag;if(!d)return;const el=d.kind==='c'?e.target.closest('.qc'):e.target.closest('[data-ok]');if(!el)return;e.preventDefault();
  $('#qbMidScr').querySelectorAll('.dov,.dovb').forEach(x=>x.classList.remove('dov','dovb'));const r=el.getBoundingClientRect(),after=d.kind==='c'?e.clientY>r.top+r.height/2:e.clientX>r.left+r.width/2;el.classList.add(after?'dovb':'dov')});
$('#qbMidScr').addEventListener('drop',e=>{const d=QBU.drag;QBU.drag=null;if(!d)return;e.preventDefault();const el=d.kind==='c'?e.target.closest('.qc'):e.target.closest('[data-ok]');if(!el)return;
  const r=el.getBoundingClientRect(),arr=d.kind==='c'?QB.cols:QB.order;let to=d.kind==='c'?+el.dataset.k:+el.dataset.ok;const after=d.kind==='c'?e.clientY>r.top+r.height/2:e.clientX>r.left+r.width/2;
  if(after)to++;const it=arr.splice(d.k,1)[0];if(d.k<to)to--;arr.splice(to,0,it);qbSave();qbRender()});
$('#qbMidScr').addEventListener('dragend',()=>{QBU.drag=null;$('#qbMidScr').querySelectorAll('.dov,.dovb,.drg').forEach(x=>x.classList.remove('dov','dovb','drg'))});
addEventListener('keydown',e=>{if(!qbIsOpen()||$('#jpDlg').classList.contains('on'))return;
  if(e.key==='Escape'){e.stopImmediatePropagation();e.preventDefault();
    if($('#ctx').classList.contains('on'))hideCtx();else if(qbAcEl.classList.contains('on'))qbAcHide();else if(qbPopEl.classList.contains('on'))qbPopHide();else if($('#qbPathPop').classList.contains('on'))$('#qbPathPop').classList.remove('on');else qbClose();return}
  const tg=e.target.tagName,txt=tg==='TEXTAREA'||(tg==='INPUT'&&!['checkbox','radio','number'].includes(e.target.type));
  if((e.ctrlKey||e.metaKey)&&!txt&&!e.altKey){const k=e.key.toLowerCase();
    if(k==='z'&&!e.shiftKey||e.code==='KeyZ'&&!e.shiftKey){e.preventDefault();e.stopImmediatePropagation();qbHistGo(false)}
    else if(k==='y'||e.code==='KeyY'||((k==='z'||e.code==='KeyZ')&&e.shiftKey)){e.preventDefault();e.stopImmediatePropagation();qbHistGo(true)}}},true);
addEventListener('keydown',e=>{const tg=e.target.tagName;if(tg==='INPUT'||tg==='TEXTAREA'||tg==='SELECT'||e.ctrlKey||e.metaKey||e.altKey)return;
  if(isKey(e,'Q')&&S.nodes.length&&!document.querySelector('.mdl.on')&&!$('#pal').classList.contains('on')){e.preventDefault();qbOpen()}});

