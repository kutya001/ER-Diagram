/* ================= модальное окно «Все таблицы» ================= */
const TR=30,THD=34,CHEAD=26,CR=24;
const TD={q:'',sch:'',kind:'',noDesc:0,noPk:0,note:0,open:new Set(),flat:[],Y:[0],tot:0,list:[],toks:[],fkOut:new Map(),fkIn:new Map(),W:0};
const fmtLu=lu=>lu?new Date(lu).toLocaleDateString('ru-RU'):'';
const tnoteOf=n=>S.notes.tables[n.key]||{};
const TCOLS=[
 {k:'star',t:'★',w:36},
 {k:'s',t:'Схема',w:104,get:n=>n.s},
 {k:'t',t:'Таблица',w:230,get:n=>n.t,sort:n=>n.t.toLowerCase()},
 {k:'y',t:'Тип',w:70,get:n=>n.type==='V'?'VIEW':'TABLE'},
 {k:'rows',t:'Строк',w:96,num:1,get:n=>n.rows,fmt:fmtN},
 {k:'kb',t:'Размер',w:90,num:1,get:n=>n.kb||0,fmt:fmtKb},
 {k:'cols',t:'Колонок',w:80,num:1,get:n=>n.cols.length},
 {k:'pk',t:'PK',w:160,get:n=>n.cols.filter(c=>c.pk).map(c=>c.n).join(', ')},
 {k:'deg',t:'Связей',w:72,num:1,get:(n,i)=>S.deg[i]|0},
 {k:'up',t:'Родит. ↖',w:84,num:1,get:(n,i)=>S.up[i].length},
 {k:'dn',t:'Дети ↙',w:78,num:1,get:(n,i)=>S.dn[i].length},
 {k:'ixc',t:'Индексов',w:84,num:1,get:n=>n.ixc<0?'':n.ixc},
 {k:'lu',t:'Обращение',w:110,get:n=>fmtLu(n.lu),sort:n=>n.lu?+new Date(n.lu):0},
 {k:'dep',t:'В коде',w:76,num:1,get:n=>(S.depBy.get(n.key)||{}).m|0},{k:'depw',t:'Пишут',w:66,num:1,get:n=>(S.tabMods.get(n.i)||[]).filter(x=>/w/.test(x.rw)).length},
 {k:'d',t:'Описание',w:320,edit:'d',get:n=>descOf(n)},
 {k:'dbd',t:'Описание из БД',w:260,off:1,get:n=>n.d||''},
 {k:'n',t:'Заметка',w:260,edit:'n',get:n=>tnoteOf(n).n||''},
 {k:'tg',t:'Теги',w:160,edit:'tg',get:n=>tnoteOf(n).tg||''}];
const CCOLS=[
 {t:'#',w:44,num:1},{t:'Колонка',w:210},{t:'Тип',w:140},{t:'NULL',w:64},{t:'Ключи',w:140},{t:'Identity',w:72},{t:'По умолчанию',w:160},
 {t:'FK → родитель',w:260},{t:'Ссылаются',w:96},{t:'Описание (БД)',w:250},{t:'Описание / заметка',w:300},{t:'★',w:36}];
let tdVisSaved=false;
try{const v=JSON.parse(localStorage.getItem('erdq.tcols')||'null');if(Array.isArray(v)){TD.vis=new Set(v);tdVisSaved=true}}catch(e){}
if(!TD.vis)TD.vis=new Set(TCOLS.filter(c=>!c.off).map(c=>c.k));
/* вид списка: порядок и ширина столбцов, сортировка по нескольким столбцам, группировка, фильтры, итоги */
const TDV={ord:null,cw:{},srt:[{k:'s',dir:1}],grp:[],agg:{rows:'sum',kb:'sum',cols:'sum'},cf:{},gcol:new Set()};
try{const v=JSON.parse(localStorage.getItem('erdq.tview')||'null');if(v&&typeof v==='object'){if(Array.isArray(v.ord))TDV.ord=v.ord;if(v.cw)TDV.cw=v.cw;if(Array.isArray(v.srt)&&v.srt.length)TDV.srt=v.srt;if(Array.isArray(v.grp))TDV.grp=v.grp;if(v.agg)TDV.agg=v.agg}}catch(e){}
function tdViewSave(){try{localStorage.setItem('erdq.tview',JSON.stringify({ord:TDV.ord,cw:TDV.cw,srt:TDV.srt,grp:TDV.grp,agg:TDV.agg}))}catch(e){}saveSet()/* фильтры столбцов — в настройках базы */}
const TD_AGG={sum:'сумма',avg:'среднее',min:'минимум',max:'максимум'};
const tdColBy=k=>TCOLS.find(c=>c.k===k);
function tdCols(){if(TD._c)return TD._c;const by=new Map(TCOLS.map(c=>[c.k,c])),ord=(TDV.ord||[]).filter(k=>by.has(k));for(const c of TCOLS)if(!ord.includes(c.k))ord.push(c.k);
  return TD._c=ord.filter(k=>TD.vis.has(k)).map(k=>Object.assign({},by.get(k),{w:Math.max(30,TDV.cw[k]||by.get(k).w)}))}
const tdInv=()=>{TD._c=null};
const tdW=()=>34+tdCols().reduce((q,c)=>q+c.w,0);
const tdRaw=(c,n,i)=>c.k==='star'?(isStar(n)?'★':''):c.get(n,i);
const tdShow=(c,v)=>v===''||v==null?'':c.fmt?c.fmt(v):String(v);
function tdMaps(){
  TD.fkOut=new Map();TD.fkIn=new Map();
  for(const f of S.db.fks){const a=f.cs+'.'+f.ct+'|'+f.cc,b=f.ps+'.'+f.pt+'|'+f.pc;
    (TD.fkOut.get(a)||TD.fkOut.set(a,[]).get(a)).push(f.ps+'.'+f.pt+'.'+f.pc+(f.virt?' (?)':''));
    (TD.fkIn.get(b)||TD.fkIn.set(b,[]).get(b)).push(f.cs+'.'+f.ct+'.'+f.cc)}}
function tdHeadHtml(){const E=escapeHtml,si=k=>{const i=TDV.srt.findIndex(s=>s.k===k);return i<0?'':`<span class="thS">${TDV.srt[i].dir>0?'▲':'▼'}${TDV.srt.length>1?i+1:''}</span>`};
  return `<div class="th" style="width:34px"></div>`+tdCols().map(c=>`<div class="th${c.num?' num':''}${TDV.cf[c.k]?' flt':''}${TDV.grp.includes(c.k)?' grp':''}" style="width:${c.w}px" data-k="${c.k}" draggable="true" title="${E(c.t)} · клик — сортировка (с Shift — добавить к сортировке) · перетащите, чтобы поменять местами или сгруппировать"><span class="thT">${E(c.t)}</span>${si(c.k)}${c.k==='star'?'':'<span class="thM" data-a="menu" title="Фильтр, группировка, итог, ширина">▾</span>'}<span class="thR" data-a="rsz" title="Потяните — ширина · двойной клик — по содержимому"></span></div>`).join('')}
function tdBar(){const E=escapeHtml,g=TDV.grp.map(k=>tdColBy(k)).filter(Boolean),f=Object.keys(TDV.cf).map(k=>[tdColBy(k),TDV.cf[k]]).filter(x=>x[0]);
  const fl=(c,x)=>x.t==='num'?(x.a!=null?'≥ '+fmtN(x.a):'')+(x.a!=null&&x.b!=null?' и ':'')+(x.b!=null?'≤ '+fmtN(x.b):''):x.t==='set'?(x.vals.length>2?x.vals.length+' знач.':x.vals.map(v=>v||'(пусто)').join(', ')):(x.v?'«'+x.v+'»':'')+(x.e===1?' заполнено':x.e===2?' пусто':'');
  $('#tdGrpChips').innerHTML=(g.length?g.map(c=>`<span class="pchip on" data-g="${c.k}" title="Убрать из группировки">▤ ${E(c.t)}<span class="px" data-a="gdel">✕</span></span>`).join('<span class="m2">›</span>'):'<span class="tdDrop">перетащите сюда заголовок столбца — строки сгруппируются</span>')+
    (g.length?'<button class="miniBtn" data-a="gall" title="Свернуть / развернуть все группы">⇕ группы</button>':'')+
    (f.length?'<span class="m2" style="margin-left:10px">Фильтры:</span>'+f.map(([c,x])=>`<span class="pchip" data-f="${c.k}" title="Изменить фильтр">${E(c.t)} ${E(fl(c,x))}<span class="px" data-a="fdel">✕</span></span>`).join(''):'')}
function tdPass(n,i){for(const k in TDV.cf){const c=tdColBy(k),f=TDV.cf[k];if(!c)continue;const v=tdRaw(c,n,i);
    if(f.t==='num'){const x=typeof v==='number'?v:parseFloat(v);if(isNaN(x)||(f.a!=null&&x<f.a)||(f.b!=null&&x>f.b))return false}
    else if(f.t==='set'){if(!f.vals.includes(String(v==null?'':v)))return false}
    else{const s=String(v==null?'':v);if(f.e===1&&!s)return false;if(f.e===2&&s)return false;if(f.v&&!normS(s).includes(normS(f.v)))return false}}
  return true}
function tdAggOf(rows){const out={};for(const c of tdCols()){const fn=TDV.agg[c.k];if(!fn||!c.num)continue;let s=0,n=0,mn=Infinity,mx=-Infinity;
    for(const i of rows){const v=c.get(S.nodes[i],i);if(typeof v!=='number')continue;s+=v;n++;if(v<mn)mn=v;if(v>mx)mx=v}
    out[c.k]=!n?'':fn==='sum'?s:fn==='avg'?Math.round(s/n*10)/10:fn==='min'?mn:mx}
  return out}
function tdBuild(){
  const toks=normS(TD.q).split(/\s+/).filter(Boolean);TD.toks=toks;const L=[];
  for(const n of S.nodes){
    if(TD.sch&&n.s!==TD.sch)continue;if(TD.kind&&(TD.kind==='V')!==(n.type==='V'))continue;
    if(TD.noDesc&&descOf(n))continue;if(TD.noPk&&(n.type==='V'||n.cols.some(c=>c.pk)))continue;if(TD.note&&!hasNote(n))continue;
    if(toks.length){const h=hayOf(n,'all');let ok=true;for(const t of toks)if(!h.includes(t)){ok=false;break}if(!ok)continue}
    if(!tdPass(n,n.i))continue;
    L.push(n.i)}
  const srt=TDV.srt.map(s=>({c:tdColBy(s.k),dir:s.dir})).filter(s=>s.c),vals=srt.map(s=>{const f=s.c.sort||(s.c.k==='star'?n=>isStar(n)?0:1:s.c.get),m=new Map();for(const i of L)m.set(i,f(S.nodes[i],i));return m});
  const cmp=(x,y)=>(typeof x==='number'&&typeof y==='number')?x-y:(x===''||x==null)!==(y===''||y==null)?((x===''||x==null)?1:-1):String(x).localeCompare(String(y),'ru',{numeric:true});
  L.sort((a,b)=>{for(let k=0;k<srt.length;k++){const r=cmp(vals[k].get(a),vals[k].get(b));if(r)return r*srt[k].dir}return S.nodes[a].key.localeCompare(S.nodes[b].key)});
  TD.list=L;TD.total=tdAggOf(L);
  const gcols=TDV.grp.map(tdColBy).filter(Boolean),s0=srt[0];
  const mk=(rows,lvl,path)=>{const c=gcols[lvl],m=new Map();for(const i of rows){const v=tdShow(c,tdRaw(c,S.nodes[i],i));(m.get(v)||m.set(v,[]).get(v)).push(i)}
    const G=[...m].map(([v,r])=>({v,c,lvl,path:path+'\u0001'+v,rows:r,n:r.length,agg:tdAggOf(r)}));
    if(s0&&s0.c.k!==c.k&&s0.c.num&&TDV.agg[s0.c.k])G.sort((a,b)=>((+a.agg[s0.c.k]||0)-(+b.agg[s0.c.k]||0))*s0.dir||cmp(a.v,b.v));
    else{const d=s0&&s0.c.k===c.k?s0.dir:1,raw=g=>c.num?tdRaw(c,S.nodes[g.rows[0]],g.rows[0]):g.v;G.sort((a,b)=>cmp(raw(a),raw(b))*d)}
    if(lvl+1<gcols.length)for(const g of G)g.sub=mk(g.rows,lvl+1,g.path);return G};
  TD.tree=gcols.length?mk(L,0,''):null;tdFlat();tdBar();tdFoot()}
function tdFlat(){
  TD.flat=[];const Y=[];let y=0,ng=0;
  const row=i=>{TD.flat.push({i,k:0});Y.push(y);y+=TR;if(TD.open.has(i)){TD.flat.push({i,k:1});Y.push(y);y+=CHEAD+S.nodes[i].cols.length*CR+10}};
  const walk=G=>{for(const g of G){ng++;TD.flat.push({k:2,g});Y.push(y);y+=TR;if(TDV.gcol.has(g.path))continue;if(g.sub)walk(g.sub);else g.rows.forEach(row)}};
  if(TD.tree)walk(TD.tree);else TD.list.forEach(row);
  Y.push(y);TD.Y=Y;TD.tot=y;
  const nc=TD.list.reduce((q,i)=>q+(TD.open.has(i)?S.nodes[i].cols.length:0),0);
  $('#tdInfo').textContent=fmtN(TD.list.length)+' из '+fmtN(S.nodes.length)+(ng?' · групп: '+fmtN(ng):'')+(nc?' · раскрыто колонок: '+fmtN(nc):'')}
/* строка с итогами: подпись занимает место до первого столбца с итогом */
function tdAggRow(cls,style,attr,label,agg){const cs=tdCols();let k=0,w=0;while(k<cs.length&&!(TDV.agg[cs[k].k]&&cs[k].num&&k>0)){w+=cs[k].w;k++}
  let h=`<div class="${cls}" style="${style}" ${attr}>${label(w)}`;for(;k<cs.length;k++){const c=cs[k],v=agg[c.k];h+=`<div class="td num ag" style="width:${c.w}px" title="${TDV.agg[c.k]&&c.num?TD_AGG[TDV.agg[c.k]]+' по столбцу «'+escapeHtml(c.t)+'»':''}">${v===''||v==null?'':escapeHtml(tdShow(c,v))}</div>`}
  return h+'</div>'}
function tdGRow(g,y){const cl=TDV.gcol.has(g.path);
  return tdAggRow('tr gr',`top:${y}px;height:${TR}px;width:${TD.W}px`,`data-g="${escapeHtml(g.path)}"`,w=>`<div class="td exp" style="width:34px" data-a="gtog">${cl?'▸':'▾'}</div><div class="td gl" style="width:${w}px;padding-left:${8+g.lvl*18}px" data-a="gtog"><span class="m2">${escapeHtml(g.c.t)}:</span> <b>${g.c.k==='s'?`<span class="dot" style="background:${S.schemaColor[g.v]||'#999'}"></span>`:''}${escapeHtml(g.v||'(пусто)')}</b> <span class="gn">${fmtN(g.n)}</span></div>`,g.agg)}
function tdFoot(){const any=tdCols().some(c=>c.num&&TDV.agg[c.k]);
  $('#tdFoot').innerHTML=tdAggRow('tr ft',`height:${TR}px;width:${tdW()}px;position:relative`,'',w=>`<div class="td" style="width:34px"></div><div class="td gl" style="width:${w}px"><b>Итого: ${fmtN(TD.list.length)} ${TD.list.length%10===1&&TD.list.length%100!==11?'таблица':'табл.'}</b>${any?'':' <span class="m2">· итоги по числовым столбцам включаются в меню ▾ столбца</span>'}</div>`,TD.total||{})}
let tdRaf=0;function tdDraw(){cancelAnimationFrame(tdRaf);tdRaf=requestAnimationFrame(tdPaint)}
function tdPaint(){
  const sc=$('#tdScroll'),box=$('#tdBox'),W=tdW(),Y=TD.Y,n=TD.flat.length;
  TD.W=W;box.style.height=TD.tot+'px';box.style.width=W+'px';$('#tdHead').style.width=W+'px';const ft=$('#tdFoot').firstChild;if(ft)ft.style.width=W+'px';
  const st=sc.scrollTop-THD,en=sc.scrollTop+sc.clientHeight;
  let lo=0,hi=n;while(lo<hi){const m=(lo+hi)>>1;if(Y[m+1]<=st)lo=m+1;else hi=m}
  let h='';for(let k=Math.max(0,lo-2);k<n&&Y[k]<en+200;k++){const it=TD.flat[k];h+=it.k===0?tdRow(it.i,Y[k]):it.k===1?tdBlock(it.i,Y[k],Y[k+1]-Y[k]):tdGRow(it.g,Y[k])}
  box.innerHTML=h||'<div class="emptyNote" style="padding:30px 20px;font-size:13px">Ничего не найдено. Измените поиск или сбросьте фильтры столбцов.</div>'}
function tdCell(c,n,i){
  const w=`style="width:${c.w}px"`;
  switch(c.k){
   case 'star':return `<div class="td st" ${w} data-a="star">${isStar(n)?'<span style="color:#d9a514">★</span>':'☆'}</div>`;
   case 's':return `<div class="td" ${w}><span class="dot" style="background:${S.schemaColor[n.s]||'#999'}"></span>${hlHtml(n.s,TD.toks)}</div>`;
   case 't':return `<div class="td nm" ${w} data-a="go" title="${escapeHtml(n.key)}">${hlHtml(n.t,TD.toks)}</div>`;
  }
  if(c.edit){const t=tnoteOf(n),v=c.edit==='d'?(t.d||n.d||''):(t[c.edit]||'');return `<div class="td" ${w}><input class="tdin" data-f="${c.edit}" value="${escapeHtml(v)}" placeholder="—"></div>`}
  const v=c.get(n,i),txt=c.fmt?c.fmt(v):v;
  return `<div class="td${c.num?' num':''}" ${w} title="${escapeHtml(txt)}">${c.k==='dbd'?hlHtml(txt,TD.toks):escapeHtml(txt)}</div>`}
function tdRow(i,y){const n=S.nodes[i];
  return `<div class="tr${S.sel===i?' sel':''}" style="top:${y}px;height:${TR}px;width:${TD.W}px" data-i="${i}"><div class="td exp" style="width:34px" data-a="exp">${TD.open.has(i)?'▾':'▸'}</div>${tdCols().map(c=>tdCell(c,n,i)).join('')}</div>`}
function tdBlock(i,y,h){
  const n=S.nodes[i];let r=`<div class="cblk" style="top:${y}px;height:${h}px;width:${TD.W}px" data-i="${i}"><div class="chd">${CCOLS.map(c=>`<div class="td${c.num?' num':''}" style="width:${c.w}px">${c.t}</div>`).join('')}</div>`;
  n.cols.forEach((c,ci)=>{
    const key=n.key+'|'+c.n,out=TD.fkOut.get(key),inn=TD.fkIn.get(key),isUq=c.uq||S.uqCols.has(key),cd=S.notes.cols[key],ty=eFmt(c);
    const bd=(c.pk?'<span class="bdg pk">PK</span>':'')+(c.fk||out?`<span class="bdg fk">FK</span>`:'')+(isUq?'<span class="bdg uq">UQ</span>':'');
    r+=`<div class="cr" data-cn="${escapeHtml(c.n)}">
     <div class="td num" style="width:${CCOLS[0].w}px">${c.i}</div>
     <div class="td nm" style="width:${CCOLS[1].w}px" title="${escapeHtml(c.n)}"><span style="color:${typeColor(c.y)}">●</span> ${hlHtml(c.n,TD.toks)}</div>
     <div class="td" style="width:${CCOLS[2].w}px;font-family:var(--mono)" title="${escapeHtml(ty)}">${escapeHtml(ty)}</div>
     <div class="td" style="width:${CCOLS[3].w}px">${c.nul?'NULL':'<span class="bdg nn">NOT NULL</span>'}</div>
     <div class="td" style="width:${CCOLS[4].w}px">${bd}</div>
     <div class="td" style="width:${CCOLS[5].w}px">${c.idn?'<span class="bdg id">IDENTITY</span>':''}</div>
     <div class="td" style="width:${CCOLS[6].w}px;font-family:var(--mono)" title="${escapeHtml(c.def||'')}">${escapeHtml(c.def||'')}</div>
     <div class="td" style="width:${CCOLS[7].w}px;font-family:var(--mono)" title="${escapeHtml((out||[]).join('\n'))}">${escapeHtml((out||[]).join(', '))}</div>
     <div class="td" style="width:${CCOLS[8].w}px" title="${escapeHtml((inn||[]).slice(0,25).join('\n'))}">${inn?inn.length+' '+(inn.length===1?'таблица':'табл.'):''}</div>
     <div class="td" style="width:${CCOLS[9].w}px" title="${escapeHtml(c.d||'')}">${hlHtml(c.d||'',TD.toks)}</div>
     <div class="td" style="width:${CCOLS[10].w}px"><input class="tdin" data-cn="${escapeHtml(c.n)}" value="${escapeHtml(cd==null?(c.d||''):cd)}" placeholder="—"></div>
     <div class="td st" style="width:${CCOLS[11].w}px;text-align:center" data-a="cstar">${(S.notes.cstar||{})[key]?'<span style="color:#d9a514">★</span>':'☆'}</div></div>`});
  return r+'</div>'}
let tdRefT=0;
function tdOpen(){
  if(!S.nodes.length)return toast('Сначала загрузите базу');
  tdMaps();
  if(!tdVisSaved&&!S.db.tables.some(t=>t.lu))TD.vis.delete('lu');
  const sel=$('#tdSch');sel.innerHTML='<option value="">все схемы</option>'+[...S.schemaIdx.keys()].map(k=>`<option value="${escapeHtml(k)}"${TD.sch===k?' selected':''}>${escapeHtml(k)} (${S.schemaCnt[k]})</option>`).join('');
  $('#tblDlg').classList.add('on');$('#tdHead').innerHTML=tdHeadHtml();tdBuild();$('#tdScroll').scrollTop=0;tdPaint();$('#tdQ').focus();}
function tdClose(){$('#tblDlg').classList.remove('on');$('#tdColMenu').classList.remove('on');clearTimeout(tdRefT);refreshTableList();if(S.sel>=0)renderInsp();S.needDraw=true}
const tdRebuild=(keep)=>{const t=$('#tdScroll').scrollTop;tdBuild();$('#tdScroll').scrollTop=keep?t:0;tdPaint()};
$('#btnTbl').onclick=tdOpen;$('#fTables').onclick=tdOpen;$('#tdX').onclick=tdClose;
$('#tblDlg').addEventListener('mousedown',e=>{if(e.target.id==='tblDlg')tdClose()});
$('#tdScroll').addEventListener('scroll',tdDraw,{passive:true});
let tdQT=0;$('#tdQ').addEventListener('input',e=>{clearTimeout(tdQT);tdQT=setTimeout(()=>{TD.q=e.target.value;tdRebuild(false)},160)});
$('#tdSch').onchange=e=>{TD.sch=e.target.value;tdRebuild(false)};$('#tdKind').onchange=e=>{TD.kind=e.target.value;tdRebuild(false)};
for(const [id,k] of [['tdNoDesc','noDesc'],['tdNoPk','noPk'],['tdNote','note']])$('#'+id).onchange=e=>{TD[k]=e.target.checked?1:0;tdRebuild(false)};
$('#tdExpAll').onclick=()=>{const nc=TD.list.reduce((q,i)=>q+S.nodes[i].cols.length,0);if(nc>60000&&!confirm('Раскрыть '+fmtN(nc)+' колонок? Окно останется быстрым, но список будет очень длинным.'))return;TD.open=new Set(TD.list);tdRebuild(false)};
$('#tdColAll').onclick=()=>{TD.open.clear();tdRebuild(false)};
const tdHeadRefresh=()=>{tdInv();$('#tdHead').innerHTML=tdHeadHtml()};
function tdSetSort(k,dir,add){const i=TDV.srt.findIndex(s=>s.k===k),c=tdColBy(k);
  if(dir==null)dir=i>=0?-TDV.srt[i].dir:(c.num?-1:1);
  if(add){if(i>=0)TDV.srt[i].dir=dir;else TDV.srt.push({k,dir})}else TDV.srt=[{k,dir}];tdViewSave();tdHeadRefresh();tdRebuild(false)}
function tdGrpToggle(k,on){const i=TDV.grp.indexOf(k);if(on==null)on=i<0;if(on&&i<0)TDV.grp.push(k);else if(!on&&i>=0)TDV.grp.splice(i,1);TDV.gcol.clear();tdViewSave();tdHeadRefresh();tdRebuild(false)}
function tdAutoFit(k){const c=tdCols().find(x=>x.k===k);if(!c)return;const cv=document.createElement('canvas').getContext('2d'),idx=tdCols().indexOf(c),cell=document.querySelector(`#tdBox .tr:not(.gr) .td:nth-child(${idx+2})`);
  cv.font=cell?getComputedStyle(cell).font:'12px sans-serif';let w=cv.measureText(c.t.toUpperCase()).width+46;
  for(const i of TD.list.slice(0,3000)){const n=S.nodes[i],v=c.edit?(c.edit==='d'?descOf(n):(tnoteOf(n)[c.edit]||'')):tdShow(c,tdRaw(c,n,i));const x=cv.measureText(String(v)).width+(c.k==='s'?34:22);if(x>w)w=x}
  TDV.cw[k]=Math.round(clamp(w,44,620));tdViewSave();tdHeadRefresh();tdFoot();tdPaint()}
let tdRz=null,tdDragK=null,tdRzLast=null;
$('#tdHead').addEventListener('mousedown',e=>{const r=e.target.closest('.thR');if(!r)return;e.preventDefault();e.stopPropagation();const th=r.closest('.th'),k=th.dataset.k,now=Date.now();
  if(tdRzLast&&tdRzLast.k===k&&now-tdRzLast.t<400){tdRzLast=null;tdAutoFit(k);return}tdRzLast={k,t:now};tdRz={k,x:e.clientX,w:th.offsetWidth,th,mv:false};document.body.style.cursor='col-resize'});
addEventListener('mousemove',e=>{if(!tdRz||Math.abs(e.clientX-tdRz.x)<2&&!tdRz.mv)return;tdRz.mv=true;const w=Math.round(clamp(tdRz.w+e.clientX-tdRz.x,36,900));TDV.cw[tdRz.k]=w;tdRz.th.style.width=w+'px';tdInv();tdDraw()});
addEventListener('mouseup',()=>{if(!tdRz)return;const mv=tdRz.mv;tdRz=null;document.body.style.cursor='';if(!mv)return;tdViewSave();tdHeadRefresh();tdFoot();tdPaint()});
$('#tdHead').addEventListener('click',e=>{const h=e.target.closest('.th[data-k]');if(!h||e.target.closest('.thR'))return;const k=h.dataset.k;
  if(e.target.closest('.thM')){e.stopPropagation();tdColMenu(k,h);return}tdSetSort(k,null,e.shiftKey)});
$('#tdHead').addEventListener('contextmenu',e=>{const h=e.target.closest('.th[data-k]');if(!h||h.dataset.k==='star')return;e.preventDefault();tdColMenu(h.dataset.k,h)});
$('#tdHead').addEventListener('dragstart',e=>{const h=e.target.closest('.th[data-k]');if(!h||tdRz){e.preventDefault();return}tdDragK=h.dataset.k;e.dataTransfer.effectAllowed='move';e.dataTransfer.setData('text/plain',h.dataset.k);$('#tdGrp').classList.add('dz')});
$('#tdHead').addEventListener('dragover',e=>{if(!tdDragK)return;const h=e.target.closest('.th[data-k]');if(!h)return;e.preventDefault();$('#tdHead').querySelectorAll('.dl,.dr').forEach(x=>x.classList.remove('dl','dr'));const r=h.getBoundingClientRect();h.classList.add(e.clientX>r.left+r.width/2?'dr':'dl')});
$('#tdHead').addEventListener('drop',e=>{const h=e.target.closest('.th[data-k]');if(!tdDragK||!h)return;e.preventDefault();const k=tdDragK,to=h.dataset.k;if(k===to)return;
  const ord=tdColsAll().filter(x=>x!==k),r=h.getBoundingClientRect();let i=ord.indexOf(to);if(e.clientX>r.left+r.width/2)i++;ord.splice(i,0,k);TDV.ord=ord;tdViewSave();tdHeadRefresh();tdFoot();tdPaint()});
function tdColsAll(){const by=new Set(TCOLS.map(c=>c.k)),ord=(TDV.ord||[]).filter(k=>by.has(k));for(const c of TCOLS)if(!ord.includes(c.k))ord.push(c.k);return ord}
addEventListener('dragend',()=>{if(tdDragK==null)return;tdDragK=null;$('#tdGrp').classList.remove('dz','ov');$('#tdHead').querySelectorAll('.dl,.dr').forEach(x=>x.classList.remove('dl','dr'))});
$('#tdGrp').addEventListener('dragover',e=>{if(!tdDragK||tdDragK==='star')return;e.preventDefault();$('#tdGrp').classList.add('ov')});
$('#tdGrp').addEventListener('dragleave',()=>$('#tdGrp').classList.remove('ov'));
$('#tdGrp').addEventListener('drop',e=>{if(!tdDragK||tdDragK==='star')return;e.preventDefault();const k=tdDragK;tdDragK=null;$('#tdGrp').classList.remove('dz','ov');tdGrpToggle(k,true)});
$('#tdGrp').addEventListener('click',e=>{const b=e.target.closest('[data-a]'),g=e.target.closest('[data-g]'),f=e.target.closest('[data-f]');
  if(b&&b.dataset.a==='gdel'&&g){tdGrpToggle(g.dataset.g,false);return}
  if(b&&b.dataset.a==='fdel'&&f){delete TDV.cf[f.dataset.f];tdViewSave();tdHeadRefresh();tdRebuild(false);return}
  if(b&&b.dataset.a==='gall'){const all=[];(function w(G){for(const x of G){all.push(x.path);if(x.sub)w(x.sub)}})(TD.tree||[]);const anyOpen=all.some(p=>!TDV.gcol.has(p));TDV.gcol=new Set(anyOpen?all:[]);tdFlat();$('#tdScroll').scrollTop=0;tdPaint();return}
  if(b&&b.dataset.a==='vreset'){TDV.ord=null;TDV.cw={};TDV.srt=[{k:'s',dir:1}];TDV.grp=[];TDV.agg={rows:'sum',kb:'sum',cols:'sum'};TDV.cf={};TDV.gcol.clear();tdViewSave();tdHeadRefresh();tdRebuild(false);toast('Вид списка сброшен','ok');return}
  if(f){const th=$('#tdHead').querySelector(`.th[data-k="${f.dataset.f}"]`);tdColMenu(f.dataset.f,th||f)}});
/* меню столбца: сортировка, группировка, итог, фильтр */
function tdColMenu(k,anchor){const c=tdColBy(k),m=$('#tdColMenu'),E=escapeHtml,f=TDV.cf[k]||{};if(!c)return;TD.menuK=k;
  const vals=new Map();if(!c.num&&!c.edit){for(const n of S.nodes){const v=String(tdShow(c,tdRaw(c,n,n.i)));vals.set(v,(vals.get(v)||0)+1);if(vals.size>60)break}}
  const asSet=vals.size>0&&vals.size<=60,cur=f.t==='set'?new Set(f.vals):null;
  m.innerHTML=`<div class="cap">Столбец «${E(c.t)}»</div>
    <div class="tdm" data-a="sa">▲ Сортировать по возрастанию</div><div class="tdm" data-a="sd">▼ Сортировать по убыванию</div>
    <div class="tdm" data-a="grp">${TDV.grp.includes(k)?'✕ Убрать из группировки':'▤ Группировать по этому столбцу'}</div>
    ${c.num?`<div class="tdmL">Итог в группах и внизу <select data-a="agg"><option value="">нет</option>${Object.keys(TD_AGG).map(a=>`<option value="${a}"${TDV.agg[k]===a?' selected':''}>${TD_AGG[a]}</option>`).join('')}</select></div>`:''}
    <div class="cap" style="margin-top:8px">Фильтр</div>
    ${c.num?`<div class="tdmL"><input type="number" data-a="fa" placeholder="от" value="${f.a!=null?f.a:''}"><span>—</span><input type="number" data-a="fb" placeholder="до" value="${f.b!=null?f.b:''}"></div>`
      :`<input type="text" data-a="fv" placeholder="содержит…" value="${E(f.v||'')}" autocomplete="off"><div class="tdmL"><select data-a="fe"><option value="0">любые значения</option><option value="1"${f.e===1?' selected':''}>только заполненные</option><option value="2"${f.e===2?' selected':''}>только пустые</option></select></div>
      ${asSet?`<div class="tdmV"><div class="tdmL"><button class="miniBtn" data-a="vall">все</button><button class="miniBtn" data-a="vnone">ничего</button></div>${[...vals].sort((a,b)=>String(a[0]).localeCompare(String(b[0]),'ru',{numeric:true})).map(([v,n])=>`<label><input type="checkbox" data-v="${E(v)}"${!cur||cur.has(v)?' checked':''}> ${E(v||'(пусто)')} <small>${fmtN(n)}</small></label>`).join('')}</div>`:''}`}
    <div class="tdm" data-a="fclr" style="margin-top:6px">✕ Сбросить фильтр столбца</div>
    <hr><div class="tdm" data-a="fit">↔ Ширина по содержимому</div>${k==='t'?'':'<div class="tdm" data-a="hide">⊘ Скрыть столбец</div>'}`;
  const r=anchor.getBoundingClientRect(),br=$('#tblDlg .box').getBoundingClientRect();m.classList.add('on','colm');m.style.left=Math.max(4,Math.min(r.left-br.left,br.width-m.offsetWidth-8))+'px';m.style.top=(r.bottom-br.top+2)+'px';
  const inp=m.querySelector('input[type=text],input[type=number]');if(inp)setTimeout(()=>inp.focus(),10)}
let tdFT=0;
function tdFilterFromMenu(){const m=$('#tdColMenu'),k=TD.menuK,c=tdColBy(k);if(!c)return;let f=null;
  if(c.num){const a=m.querySelector('[data-a=fa]').value,b=m.querySelector('[data-a=fb]').value;if(a!==''||b!=='')f={t:'num',a:a===''?null:+a,b:b===''?null:+b}}
  else{const v=m.querySelector('[data-a=fv]').value.trim(),e=+m.querySelector('[data-a=fe]').value,cb=[...m.querySelectorAll('.tdmV input[data-v]')];
    if(cb.length&&cb.some(x=>!x.checked))f={t:'set',vals:cb.filter(x=>x.checked).map(x=>x.dataset.v)};else if(v||e)f={t:'txt',v,e}}
  if(f)TDV.cf[k]=f;else delete TDV.cf[k];tdViewSave();clearTimeout(tdFT);tdFT=setTimeout(()=>{$('#tdHead').querySelectorAll('.th').forEach(th=>th.classList.toggle('flt',!!TDV.cf[th.dataset.k]));tdRebuild(false)},140)}
$('#tdColMenu').addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(!b||!$('#tdColMenu').classList.contains('colm'))return;const a=b.dataset.a,k=TD.menuK,m=$('#tdColMenu'),close=()=>m.classList.remove('on','colm');
  if(a==='sa'||a==='sd'){close();tdSetSort(k,a==='sa'?1:-1,e.shiftKey)}
  else if(a==='grp'){close();tdGrpToggle(k)}
  else if(a==='fit'){close();tdAutoFit(k)}
  else if(a==='hide'){close();TD.vis.delete(k);tdVisSaved=true;try{localStorage.setItem('erdq.tcols',JSON.stringify([...TD.vis]))}catch(x){}tdHeadRefresh();tdFoot();tdPaint()}
  else if(a==='fclr'){close();delete TDV.cf[k];tdViewSave();tdHeadRefresh();tdRebuild(false)}
  else if(a==='vall'||a==='vnone'){m.querySelectorAll('.tdmV input[data-v]').forEach(x=>x.checked=a==='vall');tdFilterFromMenu()}});
$('#tdColMenu').addEventListener('input',e=>{if(!$('#tdColMenu').classList.contains('colm'))return;const a=e.target.dataset.a;
  if(a==='agg'){const k=TD.menuK;if(e.target.value)TDV.agg[k]=e.target.value;else delete TDV.agg[k];tdViewSave();tdRebuild(true);return}
  if(a==='fa'||a==='fb'||a==='fv'||a==='fe'||e.target.dataset.v!=null)tdFilterFromMenu()});
$('#tdColMenu').addEventListener('keydown',e=>{if(e.key==='Enter'&&$('#tdColMenu').classList.contains('colm')){e.preventDefault();$('#tdColMenu').classList.remove('on','colm')}});
$('#tdColsBtn').onclick=e=>{const m=$('#tdColMenu');if(m.classList.contains('on')&&!m.classList.contains('colm')){m.classList.remove('on');return}m.classList.remove('colm');m.style.width='';
  m.innerHTML=TCOLS.filter(c=>c.k!=='star'&&c.k!=='t').map(c=>`<label><input type="checkbox" data-k="${c.k}" ${TD.vis.has(c.k)?'checked':''}> ${escapeHtml(c.t)}</label>`).join('');
  const r=e.currentTarget.getBoundingClientRect(),br=$('#tblDlg .box').getBoundingClientRect();m.style.left=(r.left-br.left)+'px';m.style.top=(r.bottom-br.top+4)+'px';m.classList.add('on')};
$('#tdColMenu').addEventListener('change',e=>{const k=e.target.dataset.k;if(!k||$('#tdColMenu').classList.contains('colm'))return;e.target.checked?TD.vis.add(k):TD.vis.delete(k);tdVisSaved=true;
  try{localStorage.setItem('erdq.tcols',JSON.stringify([...TD.vis]))}catch(x){}tdHeadRefresh();tdFoot();tdPaint()});
$('#tblDlg').addEventListener('mousedown',e=>{if(!e.target.closest('#tdColMenu')&&e.target.id!=='tdColsBtn'&&!e.target.closest('.thM'))$('#tdColMenu').classList.remove('on')});
$('#tdScroll').addEventListener('click',e=>{
  const gr=e.target.closest('.tr.gr');if(gr){const g=gr.dataset.g;TDV.gcol.has(g)?TDV.gcol.delete(g):TDV.gcol.add(g);tdFlat();tdPaint();return}
  const a=e.target.closest('[data-a]');if(!a)return;
  const rowEl=a.closest('[data-i]');if(!rowEl)return;const i=+rowEl.dataset.i,n=S.nodes[i];
  if(a.dataset.a==='exp'){TD.open.has(i)?TD.open.delete(i):TD.open.add(i);tdFlat();tdPaint()}
  else if(a.dataset.a==='go'){tdClose();gotoTable(i)}
  else if(a.dataset.a==='star'){toggleStar(i);tdPaint()}
  else if(a.dataset.a==='cstar'){const cn=a.closest('[data-cn]').dataset.cn;toggleColStar(i,cn);tdPaint()}});
$('#tdScroll').addEventListener('input',e=>{
  const el=e.target;if(!el.classList.contains('tdin'))return;const rowEl=el.closest('[data-i]');if(!rowEl)return;const n=S.nodes[+rowEl.dataset.i];
  if(el.dataset.cn!=null){const k=n.key+'|'+el.dataset.cn;if(el.value)S.notes.cols[k]=el.value;else delete S.notes.cols[k]}
  else{const t=tnote(n.key);t[el.dataset.f]=el.value}
  saveNotes();clearTimeout(tdRefT);tdRefT=setTimeout(()=>{refreshTableList();tagRender&&tagRender();S.needDraw=true},500)});
$('#tdScroll').addEventListener('contextmenu',e=>{const cr=e.target.closest('.cr[data-cn]');if(cr){e.preventDefault();const ii=+cr.closest('[data-i]').dataset.i,cn=cr.dataset.cn;
    showCtx(e.clientX,e.clientY,[{h:'поле · '+cn},{t:'⋈ JOIN по полю…',f:()=>openJoinPicker(ii,cn)},{t:'⧉ Копировать имя',f:()=>copyTxt(cn)}]);return}
  const rowEl=e.target.closest('[data-i]');if(!rowEl)return;e.preventDefault();
  const i=+rowEl.dataset.i,n=S.nodes[i];showCtx(e.clientX,e.clientY,[{h:n.key},{t:'◎ Показать в графе',f:()=>{tdClose();gotoTable(i)}},{t:'ℹ Инспектор',f:()=>{tdClose();selectNode(i,true)}},
   {t:isStar(n)?'☆ Снять отметку':'★ Отметить',f:()=>{toggleStar(i);tdPaint()}},{t:TD.open.has(i)?'▾ Свернуть колонки':'▸ Раскрыть колонки',f:()=>{TD.open.has(i)?TD.open.delete(i):TD.open.add(i);tdFlat();tdPaint()}},
   {t:'＋ В конструктор запросов',f:()=>{if(typeof qbAddTable==='function'){tdClose();qbAddTable(i,true)}}},{t:'⧉ Копировать имя',f:()=>copyTxt(n.key)},{t:'⧉ SELECT TOP 100',f:()=>copyTxt(`SELECT TOP 100 * FROM ${qbQ(n.s)}.${qbQ(n.t)};`)}])});
const csvEsc=v=>{v=v==null?'':String(v);return /[";\n\r]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v};
$('#tdCsv').onclick=()=>{const cs=tdCols().filter(c=>c.k!=='star');
  let o=cs.map(c=>csvEsc(c.t)).join(';')+'\n';for(const i of TD.list){const n=S.nodes[i];o+=cs.map(c=>csvEsc(c.k==='lu'?(n.lu||''):c.get(n,i))).join(';')+'\n'}
  download('erd_tables.csv','﻿'+o,'text/csv');toast('Строк в CSV: '+TD.list.length,'ok')};
$('#tdCsv2').onclick=()=>{tdMaps();let o=['Схема','Таблица','Тип объекта','Строк','#','Колонка','Тип','Длина','Точность','Масштаб','NULL','PK','UQ','Identity','По умолчанию','FK → родитель','Ссылаются','Описание таблицы','Описание колонки (БД)','Заметка к колонке'].join(';')+'\n',cnt=0;
  for(const i of TD.list){const n=S.nodes[i];for(const c of n.cols){const key=n.key+'|'+c.n;cnt++;
    o+=[n.s,n.t,n.type==='V'?'VIEW':'TABLE',n.rows,c.i,c.n,c.y,c.len==null?'':c.len,c.prec==null?'':c.prec,c.scale==null?'':c.scale,c.nul?'YES':'NO',c.pk?'YES':'',(c.uq||S.uqCols.has(key))?'YES':'',c.idn?'YES':'',c.def||'',(TD.fkOut.get(key)||[]).join(', '),(TD.fkIn.get(key)||[]).length||'',descOf(n),c.d||'',S.notes.cols[key]||''].map(csvEsc).join(';')+'\n'}}
  download('erd_columns.csv','﻿'+o,'text/csv');toast('Строк (колонок) в CSV: '+fmtN(cnt),'ok')};
addEventListener('keydown',e=>{if(e.key==='Escape'&&$('#tblDlg').classList.contains('on')&&!$('#jpDlg').classList.contains('on')&&!qbIsOpen()&&!$('#edDlg').classList.contains('on')){e.stopImmediatePropagation();e.preventDefault();if($('#tdColMenu').classList.contains('on'))$('#tdColMenu').classList.remove('on');else tdClose()}},true);
addEventListener('keydown',e=>{const tg=e.target.tagName;if(tg==='INPUT'||tg==='TEXTAREA'||tg==='SELECT'||e.ctrlKey||e.metaKey||e.altKey)return;if(isKey(e,'T')&&S.nodes.length&&!document.querySelector('.mdl.on')&&!$('#pal').classList.contains('on')){e.preventDefault();tdOpen()}});

