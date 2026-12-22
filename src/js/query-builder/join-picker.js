/* ================= JOIN по полю (ПКМ на столбце) ================= */
const JP={i:-1,c:'',tg:[],sel:0,L:new Set(),R:new Set(),type:'LEFT',srcTab:null,fL:'',fR:'',man:[]};
/* --- подсказка с описаниями таблицы и поля --- */
const jpTipEl=$('#jpTip');
function richTipHtml(n,cn){
  const td=descOf(n),tn=(S.notes.tables[n.key]||{}).n||'';
  let h=`<div class="t1"><span style="color:${S.schemaColor[n.s]||'#9fe0e2'}">■</span> ${escapeHtml(n.key)}<small>${n.type==='V'?'VIEW · ':''}${fmtN(n.rows)} стр · ${n.cols.length} кол</small></div>
    <div class="d${td?'':' no'}">${escapeHtml(td||'нет описания таблицы')}</div>${tn&&tn!==td?`<div class="d">✎ ${escapeHtml(clip(tn,240))}</div>`:''}`;
  const c=cn!=null&&qbCol(n,cn);
  if(c){const cd=S.notes.cols[n.key+'|'+c.n]||c.d||'',fk=S.db.fks.find(f=>f.cs+'.'+f.ct===n.key&&f.cc===c.n),
      refs=S.db.fks.filter(f=>f.ps+'.'+f.pt===n.key&&f.pc===c.n);
    h+=`<hr><div class="c1">${escapeHtml(c.n)}<span>${escapeHtml(eFmt(c))}</span>${c.pk?'<i class="bd">PK</i>':''}${c.fk?'<i class="bd">FK</i>':''}${c.uq||S.uqCols.has(n.key+'|'+c.n)?'<i class="bd">UQ</i>':''}${c.idn?'<i class="bd">IDENTITY</i>':''}<i class="bd">${c.nul?'NULL':'NOT NULL'}</i></div>
      <div class="d${cd?'':' no'}">${escapeHtml(cd||'нет описания поля')}</div>${c.def?`<div class="fk" style="color:#f5c26b">по умолчанию ${escapeHtml(c.def)}</div>`:''}
      ${fk?`<div class="fk">→ ${escapeHtml(fk.ps+'.'+fk.pt+'.'+fk.pc)}${fk.virt?' (догадка)':''}</div>`:''}${refs.length?`<div class="fk" style="color:#8fd694">← ссылаются: ${escapeHtml(refs.slice(0,4).map(f=>f.ct+'.'+f.cc).join(', '))}${refs.length>4?' …+'+(refs.length-4):''}</div>`:''}`}
  return h}
function richTipShow(e,n,cn){jpTipEl.innerHTML=richTipHtml(n,cn);jpTipEl.classList.add('on');richTipMove(e)}
function richTipMove(e){const w=jpTipEl.offsetWidth,h=jpTipEl.offsetHeight;jpTipEl.style.left=clamp(e.clientX+16,6,innerWidth-w-6)+'px';jpTipEl.style.top=clamp(e.clientY+14,6,innerHeight-h-6)+'px'}
function richTipHide(){jpTipEl.classList.remove('on')}
/* общий обработчик: элементы с data-tt="nodeIdx" и необязательным data-tc="колонка" */
document.addEventListener('mouseover',e=>{const el=e.target.closest&&e.target.closest('[data-tt]');if(!el||e.target.matches('input[type=text],input:not([type]),select,button,textarea')){if(jpTipEl.classList.contains('on'))richTipHide();return}
  const n=S.nodes[+el.dataset.tt];if(!n)return;if(el.hasAttribute('title'))el.removeAttribute('title');richTipShow(e,n,el.dataset.tc!=null?el.dataset.tc:null)});
document.addEventListener('mousemove',e=>{if(jpTipEl.classList.contains('on'))richTipMove(e)},{passive:true});
document.addEventListener('mousedown',richTipHide,true);addEventListener('wheel',richTipHide,{passive:true});

/* --- куда можно соединить поле --- */
const JP_GENERIC=/^(name|title|code|date|status|type|description|descr|comment|note|created|updated|modified|isdeleted|deleted|active|sort|value|amount|qty|price|ts|guid|rowguid|version)$/;
function jpTargets(i,col){
  const n=S.nodes[i],out=[],seen=new Set(),grp=new Map();
  for(const f of S.db.fks){const ck=f.cs+'.'+f.ct,pk=f.ps+'.'+f.pt;
    if(ck===n.key){const k='u|'+f.name+'|'+pk;(grp.get(k)||grp.set(k,{k:'up',name:f.name,tk:pk,virt:!!f.virt,rows:[]}).get(k)).rows.push(f)}
    if(pk===n.key){const k='d|'+f.name+'|'+ck;(grp.get(k)||grp.set(k,{k:'down',name:f.name,tk:ck,virt:!!f.virt,rows:[]}).get(k)).rows.push(f)}}
  for(const g of grp.values()){
    if(!(g.k==='up'?g.rows.some(f=>f.cc===col):g.rows.some(f=>f.pc===col)))continue;
    const t=S.nodeByKey.get(g.tk);if(!t)continue;
    out.push({k:g.k,name:g.name,t:t.i,virt:g.virt,pairs:g.rows.map(f=>g.k==='up'?[f.cc,f.pc]:[f.pc,f.cc])});seen.add(t.i+'|'+g.k)}
  const c=qbCol(n,col);
  if(c){const ln=normS(col),cat=typeCat(c.y),base=normS(n.t),sing=base.replace(/(ies)$/,'y').replace(/(ses|xes)$/,s=>s.slice(0,-2)).replace(/s$/,'');
    const keyish=/(id|code|key|guid|no|num|nr)$/.test(ln)||c.pk;
    if(keyish&&!JP_GENERIC.test(ln)){let k=0;
      const want=ln==='id'?new Set([base+'id',sing+'id',base+'_id',sing+'_id']):new Set([ln]);
      for(const t of S.nodes){if(t.i===i||S.hiddenNodes.has(t.key))continue;
        const x=t.cols.find(x=>want.has(normS(x.n))&&typeCat(x.y)===cat);if(!x)continue;
        if(out.some(o=>o.t===t.i))continue;
        out.push({k:'name',name:'совпадение имени',t:t.i,pairs:[[col,x.n]]});if(++k>=60)break}}}
  for(const m of JP.man)if(m.src===i+'|'+col)out.push(m);
  const ord={up:0,down:1,manual:2,name:3};
  out.sort((a,b)=>ord[a.k]-ord[b.k]||(S.nodes[b.t].rows-S.nodes[a.t].rows));
  return out}
function openJoinPicker(i,col,srcTab){
  const n=S.nodes[i];if(!n)return;
  if(!col||!qbCol(n,col)){const c=n.cols.find(c=>c.fk)||n.cols.find(c=>c.pk)||n.cols[0];if(!c)return toast('В таблице нет столбцов','err');col=c.n}
  JP.i=i;JP.c=col;JP.srcTab=srcTab==null?null:srcTab;JP.fL='';JP.fR='';$('#jpLF').value='';$('#jpRF').value='';
  JP.L=new Set([col,...n.cols.filter(c=>c.pk).map(c=>c.n),...qbDefCols(n,false)]);
  $('#jpCol').innerHTML=n.cols.map(c=>`<option value="${escapeHtml(c.n)}"${c.n===col?' selected':''}>${escapeHtml(c.n)}${c.pk?' · PK':''}${c.fk?' · FK':''}</option>`).join('');
  jpSetTargets();$('#jpNoBrk').checked=!SQLF.brk;$('#jpDlg').classList.add('on')}
function jpSetTargets(){JP.tg=jpTargets(JP.i,JP.c);JP.sel=0;jpPickDefaults();jpRender()}
function jpPickDefaults(){const tg=JP.tg[JP.sel];JP.R=new Set();if(!tg)return;const t=S.nodes[tg.t];for(const c of qbDefCols(t,false))JP.R.add(c)}
function closeJP(){$('#jpDlg').classList.remove('on');richTipHide();if(typeof qbAcHide==='function')qbAcHide()}
const JP_ARR={up:'→',down:'←',name:'≈',manual:'✎'},JP_TIP={up:'поле ссылается на эту таблицу (FK)',down:'эта таблица ссылается на поле (FK)',name:'совпадение по имени и типу — FK нет',manual:'добавлено вручную'};
function jpRows(side,n,set,filter,keys){
  const f=normS(filter.trim()).split(/\s+/).filter(Boolean);
  return n.cols.map(c=>{const d=S.notes.cols[n.key+'|'+c.n]||c.d||'';if(f.length){const h=normS(c.n+' '+d);if(!f.every(t=>h.includes(t)))return ''}
    const on=set.has(c.n),jk=keys.includes(c.n);
    return `<label class="jpC${on?' on':''}${jk?' jk':''}" data-tt="${n.i}" data-tc="${escapeHtml(c.n)}"><input type="checkbox" data-side="${side}" data-c="${escapeHtml(c.n)}"${on?' checked':''}><span class="dt" style="background:${typeColor(c.y)}"></span><span class="cn">${jk?'🔗 ':''}${hlHtml(c.n,f)}</span><span class="ty">${escapeHtml(eFmt(c))}</span>${c.pk?'<span class="bdg pk">PK</span>':''}${c.fk?'<span class="bdg fk">FK</span>':''}<span class="cd">${hlHtml(d,f)}</span></label>`}).join('')||'<div class="emptyNote">нет столбцов по фильтру</div>'}
function jpHead(n,a){const d=descOf(n);return `<span class="al" style="background:${S.schemaColor[n.s]||'#5b6b7b'}">${escapeHtml(a)}</span><b data-tt="${n.i}">${escapeHtml(n.key)}</b><span class="m2">${fmtN(n.rows)} стр · ${n.cols.length} кол</span><i data-tt="${n.i}">${escapeHtml(d||'нет описания')}</i>`}
function jpState(){
  const tg=JP.tg[JP.sel];if(!tg)return null;
  let fk='on';if(tg.k==='up'||tg.k==='down'){const o=qbJoinOpts(JP.i,tg.t).find(o=>o.name===tg.name&&o.dir===tg.k);if(o)fk=o.id}
  const a={id:1,key:S.nodes[JP.i].key,i:JP.i,from:null,fk:null,type:'INNER',open:true,alias:''},
    b={id:2,key:S.nodes[tg.t].key,i:tg.t,from:1,fk,on:fk==='on'?tg.pairs:null,type:JP.type,open:true,alias:''};
  const L=[...JP.L],cols=L.map(c=>({t:1,c,as:'',agg:''})),ln=new Set(L.map(c=>c.toLowerCase()));
  for(const c of JP.R)cols.push({t:2,c,as:ln.has(c.toLowerCase())?S.nodes[tg.t].t+'_'+c:'',agg:''});
  return {tabs:[a,b],cols,fk,tg}}
function jpSql(){const st=jpState();if(!st)return null;const bak={tabs:QB.tabs,cols:QB.cols,where:QB.where,order:QB.order,having:QB.having,outer:QB.outer};
  try{QB.tabs=st.tabs;QB.cols=st.cols;QB.where=[];QB.order=[];QB.having=[];QB.outer=null;const D=qbDerive(),sql=qbGen(D);return {sql,html:qbHl(sql,D),D}}finally{Object.assign(QB,bak)}}
function jpRender(){
  const n=S.nodes[JP.i],c=qbCol(n,JP.c);
  $('#jpSrc').innerHTML=`<span data-tt="${n.i}" data-tc="${escapeHtml(JP.c)}"><b>${escapeHtml(n.key)}</b>.<b style="color:var(--acc)">${escapeHtml(JP.c)}</b> <span class="m2">${escapeHtml(eFmt(c))}</span></span>`;
  $('#jpTg').innerHTML=JP.tg.length?JP.tg.map((g,k)=>{const t=S.nodes[g.t];return `<span class="pchip${k===JP.sel?' on':''}${g.k==='name'?' nm':''}" data-k="${k}" data-tt="${t.i}" title="${escapeHtml(JP_TIP[g.k])}">${JP_ARR[g.k]} ${escapeHtml(t.key)}<small>${g.k==='up'||g.k==='down'?escapeHtml(g.name)+(g.virt?' · догадка':''):escapeHtml(g.pairs.map(p=>p[1]).join(','))}</small></span>`}).join('')
    :'<span class="m2" style="padding-top:4px">У поля нет FK и совпадений по имени — выберите «другую таблицу» справа.</span>';
  const tg=JP.tg[JP.sel],res=jpSql(),D=res&&res.D;
  const aL=D?D.list[0].a:'t1',aR=D&&D.list[1]?D.list[1].a:'t2';
  $('#jpLH').innerHTML=jpHead(n,aL);
  $('#jpL').innerHTML=jpRows('L',n,JP.L,JP.fL,tg?tg.pairs.map(p=>p[0]):[JP.c]);
  if(tg){const t=S.nodes[tg.t];$('#jpRH').innerHTML=jpHead(t,aR);$('#jpR').innerHTML=jpRows('R',t,JP.R,JP.fR,tg.pairs.map(p=>p[1]))}
  else{$('#jpRH').innerHTML='<b>—</b>';$('#jpR').innerHTML='<div class="emptyNote" style="padding:16px">Выберите таблицу вверху или укажите «✎ другая таблица…» — соединение по выбранному полю.</div>'}
  $('#jpSql').innerHTML=res?res.html:'';
  $('#jpInfo').textContent=tg?(D&&D.list[1]&&D.list[1].card?D.list[1].card+' · ':'')+JP_TIP[tg.k]:'';
  $('#jpQb').disabled=!tg;$('#jpCopy').disabled=!tg}
function jpRefreshSql(){const res=jpSql();$('#jpSql').innerHTML=res?res.html:''}
$('#jpTg').addEventListener('click',e=>{const c=e.target.closest('.pchip[data-k]');if(!c)return;JP.sel=+c.dataset.k;jpPickDefaults();jpRender()});
$('#jpCol').onchange=e=>{JP.c=e.target.value;JP.L.add(JP.c);jpSetTargets()};
$('#jpNoBrk').onchange=e=>setBrk(!e.target.checked);
$('#jpType').onchange=e=>{JP.type=e.target.value;jpRefreshSql()};
for(const s of ['L','R'])$('#jp'+s).addEventListener('change',e=>{const c=e.target.dataset.c;if(!c)return;const set=s==='L'?JP.L:JP.R;e.target.checked?set.add(c):set.delete(c);e.target.closest('.jpC').classList.toggle('on',e.target.checked);jpRefreshSql()});
$('#jpLF').addEventListener('input',e=>{JP.fL=e.target.value;jpRender()});$('#jpRF').addEventListener('input',e=>{JP.fR=e.target.value;jpRender()});
document.querySelectorAll('#jpDlg .jpBar button').forEach(b=>b.onclick=()=>{const [s,a]=b.dataset.q.split('|'),tg=JP.tg[JP.sel],n=s==='L'?S.nodes[JP.i]:tg&&S.nodes[tg.t];if(!n)return;
  const set=s==='L'?JP.L:JP.R,f=normS((s==='L'?JP.fL:JP.fR).trim()).split(/\s+/).filter(Boolean),vis=n.cols.filter(c=>{const h=normS(c.n+' '+(S.notes.cols[n.key+'|'+c.n]||c.d||''));return f.every(t=>h.includes(t))});
  if(a==='all')vis.forEach(c=>set.add(c.n));else if(a==='none')vis.forEach(c=>set.delete(c.n));else{set.clear();(s==='L'?[JP.c,...n.cols.filter(c=>c.pk).map(c=>c.n),...qbDefCols(n,false)]:qbDefCols(n,false)).forEach(c=>set.add(c))}
  jpRender()});
qbAcBind($('#jpOther'),t=>{$('#jpOther').value=t.key;$('#jpOther').dataset.i=t.i;const sel=$('#jpOtherCol');
  const same=t.cols.find(c=>normS(c.n)===normS(JP.c))||t.cols.find(c=>c.pk)||t.cols[0];
  sel.innerHTML=t.cols.map(c=>`<option value="${escapeHtml(c.n)}"${c===same?' selected':''}>${escapeHtml(c.n)} · ${escapeHtml(eFmt(c))}</option>`).join('');sel.style.display='';$('#jpOtherAdd').style.display=''});
$('#jpOtherAdd').onclick=()=>{const ti=+$('#jpOther').dataset.i,cn=$('#jpOtherCol').value;if(!(ti>=0)||!cn)return;
  const m={k:'manual',name:'вручную',t:ti,pairs:[[JP.c,cn]],src:JP.i+'|'+JP.c};JP.man.push(m);JP.tg=jpTargets(JP.i,JP.c);JP.sel=JP.tg.indexOf(JP.tg.find(x=>x===m));if(JP.sel<0)JP.sel=0;jpPickDefaults();
  $('#jpOther').value='';$('#jpOtherCol').style.display='none';$('#jpOtherAdd').style.display='none';jpRender()};
$('#jpCopy').onclick=()=>{const r=jpSql();if(r)copyTxt(r.sql)};
$('#jpQb').onclick=()=>{
  const st=jpState();if(!st)return;const tg=st.tg;
  if($('#tblDlg').classList.contains('on'))tdClose();
  closeJP();qbOpen();
  let src=JP.srcTab!=null?qbTab(JP.srcTab):QB.tabs.find(t=>t.i===JP.i);
  if(!src&&QB.tabs.length){src=qbAddTable(JP.i,false,{quiet:true});if(src)for(const c of [...QB.cols])if(c.t===src.id)qbPick(src.id,c.c,false)}
  if(!src){if(QB.tabs.length){qbBackup();qbReset();toast('Начат новый запрос (прежний можно вернуть кнопкой «↶ Вернуть»)')}src=qbNewTab(JP.i,null,null)}
  let dst=QB.tabs.find(t=>t.i===tg.t&&t.from===src.id&&(st.fk==='on'?JSON.stringify(t.on)===JSON.stringify(tg.pairs):t.fk===st.fk));
  if(!dst){dst=qbNewTab(tg.t,src.id,st.fk,JP.type);if(st.fk==='on')dst.on=tg.pairs}else dst.type=JP.type;
  for(const c of JP.L)qbPick(src.id,c,true);
  const ln=new Set(QB.cols.filter(c=>qbIsPlain(c)&&c.t!==dst.id).map(c=>c.c.toLowerCase()));/* выражения и подзапросы имени поля не имеют */
  for(const c of JP.R){qbPick(dst.id,c,true);const x=QB.cols.find(q=>q.t===dst.id&&q.c===c);if(x&&!x.as&&ln.has(c.toLowerCase()))x.as=S.nodes[tg.t].t+'_'+c}
  qbSave();qbRender();toast('JOIN добавлен: '+S.nodes[JP.i].t+' ⋈ '+S.nodes[tg.t].t,'ok')};
$('#jpX').onclick=closeJP;
$('#jpDlg').addEventListener('mousedown',e=>{if(e.target.id==='jpDlg')closeJP()});
addEventListener('keydown',e=>{if(e.key==='Escape'&&$('#jpDlg').classList.contains('on')){e.stopImmediatePropagation();e.preventDefault();if(qbAcEl.classList.contains('on'))qbAcHide();else closeJP()}},true);
/* --- точки входа: ПКМ по полю --- */
$('#colList').addEventListener('contextmenu',e=>{const r=e.target.closest('.crow');if(!r||S.sel<0)return;e.preventDefault();const i=S.sel,ci=+r.dataset.ci,c=S.nodes[i].cols[ci];
  showCtx(e.clientX,e.clientY,[{h:'поле · '+c.n},{t:'⋈ JOIN по полю…',f:()=>openJoinPicker(i,c.n)},{t:'✎ Заметка к полю',f:()=>focusColNote(i,ci)},{t:(S.notes.cstar||{})[S.nodes[i].key+'|'+c.n]?'☆ Снять отметку':'★ Отметить поле',f:()=>toggleColStar(i,c.n)},{t:'⧉ Копировать имя',f:()=>copyTxt(c.n)}])});

/* подсказки в конструкторе: столбцы таблиц и строки результата */
$('#qbTabs').addEventListener('mouseover',e=>{const r=e.target.closest('.qbC'),T=e.target.closest('.qbT');if(!r||!T||r.dataset.tt)return;const t=qbTab(+T.dataset.id);if(!t)return;r.dataset.tt=t.i;r.dataset.tc=r.querySelector('input').dataset.c;r.removeAttribute('title');richTipShow(e,S.nodes[t.i],r.dataset.tc)},true);
$('#qbTabs').addEventListener('mouseover',e=>{const b=e.target.closest('.qbTn'),T=e.target.closest('.qbT');if(!b||!T||b.dataset.tt)return;const t=qbTab(+T.dataset.id);if(!t)return;b.dataset.tt=t.i;b.querySelectorAll('[title]').forEach(x=>x.removeAttribute('title'));richTipShow(e,S.nodes[t.i])},true);
$('#qbMidScr').addEventListener('mouseover',e=>{const r=e.target.closest('.qbR');if(!r||r.dataset.tt)return;const c=QB.cols[+r.dataset.k];if(!c||c.c==='*')return;const t=qbTab(c.t);if(!t)return;
  r.dataset.tt=t.i;r.dataset.tc=c.c;r.querySelectorAll('[title]').forEach(x=>{if(!x.matches('input,select,button'))x.removeAttribute('title')});richTipShow(e,S.nodes[t.i],c.c)},true);


