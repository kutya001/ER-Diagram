/* --- вкладка «Код»: список модулей --- */
const MF={q:'',code:false,type:'',flt:'',sort:'name',list:[]};
const MFLT={'':'все модули',w:'пишут в таблицы',r:'только читают',dyn:'динамический SQL',miss:'ссылки на несуществующие объекты',orph:'никто не вызывает',nodesc:'без описания',cur:'курсоры',nolock:'NOLOCK / READUNCOMMITTED',tran:'транзакция без TRY/CATCH',nocount:'процедуры без SET NOCOUNT ON',ext:'ссылки в другие БД',dis:'отключённые триггеры'};
function modInfo(){const el=$('#mInfo');if(!el)return;
  if(!S.mods.length){el.innerHTML='';return}
  el.innerHTML=`${fmtN(MF.list.length)} из ${fmtN(S.mods.length)}${S.modBusy?' · <span class="mBusy">разбор кода…</span>':''}`}
function modMatch(m){
  if(MF.type&&mGroup(m.y)!==MF.type)return false;
  const F=m.fl||{};
  switch(MF.flt){case 'w':if(!m.nW)return false;break;case 'r':if(m.nW||!m.nT)return false;break;case 'dyn':if(!F.dyn)return false;break;
    case 'miss':if(!m.miss.length)return false;break;case 'orph':if(m.by.length||m.y==='TR')return false;break;
    case 'nodesc':if(mDesc(m))return false;break;case 'cur':if(!F.cur)return false;break;case 'nolock':if(!F.nolock)return false;break;
    case 'tran':if(!(F.tran&&!F.tryc))return false;break;case 'nocount':if(!F.nocount)return false;break;case 'ext':if(!m.ext.length)return false;break;case 'dis':if(!m.dis)return false;break}
  if(MF.toks&&MF.toks.length){
    if(m._hv!==S.modVer+'|'+S.sIdxV){m._h=normS(m.key+' '+mDesc(m)+' '+mNote(m)+' '+m.refs.map(r=>r.k).join(' ')+' '+m.prm.map(p=>p.n||'').join(' '));m._hc=null;m._hv=S.modVer+'|'+S.sIdxV}
    if(!MF.toks.every(t=>m._h.includes(t))){
      if(!MF.code||!m.def)return false;
      if(!m._hc)m._hc=normS(m.def);
      if(!MF.toks.every(t=>m._h.includes(t)||m._hc.includes(t)))return false}}
  return true}
let modVL=null;
function modListRender(){
  const wrap=$('#modList');if(!wrap)return;
  if(!S.mods.length){wrap.innerHTML='';$('#modEmpty').style.display='';modInfo();return}
  $('#modEmpty').style.display='none';
  MF.toks=normS(MF.q).split(/\s+/).filter(Boolean);
  const L=S.mods.filter(modMatch);
  const cmp={name:(a,b)=>a.key.localeCompare(b.key),tabs:(a,b)=>b.nT-a.nT||a.key.localeCompare(b.key),w:(a,b)=>b.nW-a.nW||b.nT-a.nT,
    by:(a,b)=>b.by.length-a.by.length||a.key.localeCompare(b.key),md:(a,b)=>(b.md||'').localeCompare(a.md||''),size:(a,b)=>(b.ln||0)-(a.ln||0)}[MF.sort]||((a,b)=>a.key.localeCompare(b.key));
  L.sort(cmp);MF.list=L;
  const hl=MF.toks;
  wrap.scrollTop=0;
  modVL=vlist(wrap,62,k=>{const m=MF.list[k];if(!m)return '';const T=mtOf(m),F=m.fl||{},ds=mDesc(m);
    let codeHit='';if(hl.length&&MF.code&&m._hc&&!hl.every(t=>m._h.includes(t))){const t=hl.find(t=>!m._h.includes(t)),p=m._hc.indexOf(t);
      if(p>=0)codeHit='<span class="mCode">{ } '+hlHtml(m.def.slice(Math.max(0,p-24),p+t.length+40).replace(/\s+/g,' '),hl)+'</span>'}
    return `<div class="mrow${S.modSel===m?' sel':''}" data-mi="${m.mi}"><span class="mty" style="background:${T.c}">${T.s}</span>
      <div class="mc"><span class="mn">${hlHtml(m.key,hl)}${m.dis?' <i class="mfl" title="триггер отключён">off</i>':''}${F.dyn?' <i class="mfl" title="динамический SQL — зависимости могут быть неполными">DYN</i>':''}${m.miss.length?' <i class="mfl er" title="ссылки на несуществующие объекты">⚠ '+m.miss.length+'</i>':''}</span>
      <span class="mst">${m.nT?`<b>${m.nT}</b> табл`:'—'}${m.nW?` · <b style="color:#e0452c">✎ ${m.nW}</b>`:''}${m.calls.length?` · ↗ <b>${m.calls.length}</b>`:''}${m.by.length?` · ↙ <b>${m.by.length}</b>`:''}${m.ptI>=0?' · на '+escapeHtml(S.nodes[m.ptI].t):''}${m.md?' · '+m.md.slice(0,10):''}</span>
      <span class="mds">${codeHit||(ds?hlHtml(ds,hl):'<span style="opacity:.5">нет описания</span>')}</span></div></div>`});
  modVL.set(L.length);wrap.classList.toggle('empty',!L.length);modInfo()}
function modRefreshUI(){if($('#paneCode').classList.contains('on'))modListRender();else modInfo();
  if(S.modSel&&$('#minsp').classList.contains('open'))renderMinsp();if(S.sel>=0&&$('#insp').classList.contains('open'))renderInspMods(S.nodes[S.sel])}
let mqT=0;
$('#mQ').addEventListener('input',e=>{MF.q=e.target.value;clearTimeout(mqT);mqT=setTimeout(modListRender,MF.code?220:60)});
$('#mInCode').onchange=e=>{MF.code=e.target.checked;modListRender()};
$('#mTypes').addEventListener('click',e=>{const c=e.target.closest('.pchip');if(!c)return;MF.type=c.dataset.t;document.querySelectorAll('#mTypes .pchip').forEach(x=>x.classList.toggle('on',x===c));modListRender()});
$('#mFlt').innerHTML=Object.entries(MFLT).map(([k,v])=>`<option value="${k}">${v}</option>`).join('');
$('#mFlt').onchange=e=>{MF.flt=e.target.value;modListRender()};
$('#mSort').onchange=e=>{MF.sort=e.target.value;modListRender()};
$('#tabCode').onclick=()=>{setSideTab('paneCode','tabCode');modListRender()};
$('#modList').addEventListener('click',e=>{const r=e.target.closest('.mrow');if(r)openMod(S.mods[+r.dataset.mi])});
$('#modList').addEventListener('contextmenu',e=>{const r=e.target.closest('.mrow');if(!r)return;e.preventDefault();showCtx(e.clientX,e.clientY,modMenu(S.mods[+r.dataset.mi]))});
$('#mGoSql').onclick=()=>showScreen('welcome');

/* --- карточка модуля --- */
function modMenu(m){const T=mtOf(m);return [{h:T.l+' · '+m.key},{t:'Открыть карточку',f:()=>openMod(m)},{t:'{ } Показать код',f:()=>openCode(m)},{t:'⇄ Диаграмма зависимостей',f:()=>openDep({m})},
  {t:'◎ Таблицы модуля на графе',f:()=>modTablesLocal(m)},'-',{t:'⧉ Копировать имя',f:()=>copyTxt(m.key)},{t:'⧉ Шаблон вызова',f:()=>copyTxt(modCallTpl(m))}]}
function modCallTpl(m){const q=qbQ,nm=q(m.s)+'.'+q(m.n),ps=m.prm.filter(p=>p.i>0&&p.n);
  const val=p=>p.dv||(p.ro?'@'+p.n.slice(1)+'_tvp':'NULL');
  if(m.y==='P'||m.y==='PC'){const outs=ps.filter(p=>p.out);
    return (outs.length?outs.map(p=>`DECLARE ${p.n} ${prmType(p)};`).join('\n')+'\n':'')+`EXEC ${nm}`+(ps.length?'\n    '+ps.map(p=>`${p.n} = ${p.out?p.n+' OUTPUT':val(p)}`).join(',\n    '):'')+';'+(outs.length?'\nSELECT '+outs.map(p=>p.n).join(', ')+';':'')}
  if(m.y==='FN'||m.y==='FS')return `SELECT ${nm}(${ps.map(val).join(', ')}) AS [result];`;
  if(m.y==='IF'||m.y==='TF'||m.y==='FT')return `SELECT TOP 100 *\nFROM ${nm}(${ps.map(val).join(', ')});`;
  if(m.y==='V')return `SELECT TOP 100 *\nFROM ${nm};`;
  return `-- триггер ${nm} срабатывает на ${m.ev||'DML'} таблицы ${m.pt||''}`}
function prmType(p){let t=p.y||'';if(/char|binary/i.test(t)&&p.len)t+=p.len<0?'(max)':'('+p.len+')';else if(/decimal|numeric/i.test(t)&&p.prec)t+=`(${p.prec},${p.scale||0})`;return t}
function openMod(m){
  if(!m)return;
  if(S.sel>=0)selectNode(-1,false);S.modSel=m;
  const hl=new Map();for(const r of m.refs)if(r.ti>=0)hl.set(r.ti,r.rw);if(m.ptI>=0)hl.set(m.ptI,'trg');if(m.node>=0)hl.set(m.node,'self');
  S.modHL=hl.size?hl:null;S.needDraw=true;
  renderMinsp();$('#minsp').classList.add('open');$('#insp').classList.remove('open');
  if(hl.size&&S.vm==='graph')fitNodes([...hl.keys()]);
  if($('#paneCode').classList.contains('on')&&modVL)modVL.refresh()}
function closeMod(){S.modSel=null;S.modHL=null;$('#minsp').classList.remove('open');S.needDraw=true;if(modVL)modVL.refresh()}
function fitNodes(ids){ids=ids.filter(i=>S.vis[i]);if(!ids.length)return;let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;
  for(const i of ids){const r=S.rad[i]+20;x0=Math.min(x0,S.px[i]-r);x1=Math.max(x1,S.px[i]+r);y0=Math.min(y0,S.py[i]-r);y1=Math.max(y1,S.py[i]+r)}
  const W=vw-($('#minsp').classList.contains('open')?400:0),k=clamp(Math.min(W/(x1-x0+120),vh/(y1-y0+120)),.08,1.6);
  S.view.k=k;S.view.x=W/2-(x0+x1)/2*k;S.view.y=vh/2-(y0+y1)/2*k;S.needDraw=true;mmDirty=true}
function modTablesLocal(m){const ids=[...new Set(m.refs.filter(r=>r.ti>=0).map(r=>r.ti).concat(m.ptI>=0?[m.ptI]:[]))];
  if(!ids.length)return toast('Модуль не ссылается на таблицы');if(S.vm!=='graph')setVM('graph');setLocalCustom(ids,mtOf(m).s+' '+m.n)}
const rwB=rw=>`<span class="rwb rw-${rw==='?'?'q':rw}" title="${RW_L[rw]||rw}">${rw==='rw'?'R/W':rw==='w'?'W':rw==='r'?'R':rw==='trg'?'TRG':'·'}</span>`;
function renderMinsp(){
  const m=S.modSel;if(!m)return;const T=mtOf(m),F=m.fl||{};
  $('#mSchema').textContent=m.s;$('#mSchema').style.background=S.schemaColor[m.s]||'#5b6b7b';
  $('#mType').textContent=T.l.toUpperCase();$('#mName').textContent=m.n;
  let bd=`<span class="tag" style="background:${T.c};color:#fff">${T.s}</span>`;
  if(m.lines||m.ln)bd+=`<span class="tag type">${m.lines?fmtN(m.lines)+' строк кода':fmtN(m.ln)+' симв.'}</span>`;
  if(m.md)bd+=`<span class="tag type" title="создан ${m.cr}">изм. ${m.md}</span>`;
  if(m.enc)bd+='<span class="tag" style="background:#fde3dc;color:#b8260d" title="WITH ENCRYPTION или у пользователя нет права VIEW DEFINITION">текст недоступен</span>';
  if(F.dyn)bd+='<span class="tag" style="background:#fdf0d2;color:#8a5b00" title="EXEC(@sql) / sp_executesql: реальные зависимости могут быть шире">динамический SQL</span>';
  if(F.cur)bd+='<span class="tag" style="background:#eee7fb;color:#6a3cb8">курсор</span>';
  if(F.nolock)bd+='<span class="tag" style="background:#fdf0d2;color:#8a5b00">NOLOCK</span>';
  if(F.tran&&!F.tryc)bd+='<span class="tag" style="background:#fde3dc;color:#b8260d" title="BEGIN TRAN без BEGIN TRY">транзакция без TRY</span>';
  if(F.nocount)bd+='<span class="tag type" title="нет SET NOCOUNT ON">без NOCOUNT</span>';
  if(F.star)bd+='<span class="tag type">SELECT *</span>';
  if(F.tmp)bd+=`<span class="tag type">#temp × ${F.tmp}</span>`;
  if(m.dis)bd+='<span class="tag" style="background:#eee;color:#666">отключён</span>';
  $('#mBadges').innerHTML=bd;
  let ex='';if(m.y==='TR'){ex+=`Триггер ${m.io?'<b>INSTEAD OF</b>':'<b>AFTER</b>'} <b>${escapeHtml(m.ev||'?')}</b> на таблице ${m.ptI>=0?`<a href="#" data-goto="${m.ptI}">${escapeHtml(m.pt)}</a>`:escapeHtml(m.pt||'?')}<br>`}
  if(!m.def&&!m.enc&&!m.an&&(m.ln||m.y!=='PC'))ex+='<span style="opacity:.7">Текст кода не выгружен — включите «Текст кода» в параметрах SQL, чтобы видеть код и чтение/запись.</span><br>';
  if(m.cr)ex+=`Создан: ${escapeHtml(m.cr)}`;
  $('#mExtra').innerHTML=ex;
  const nt=(S.notes.mods||{})[m.key]||{};$('#mDescTa').value=nt.d||m.d||'';$('#mNoteTa').value=nt.n||'';
  $('#mBtnCode').disabled=!m.def;
  // параметры
  const ps=m.prm.filter(p=>p.n||p.i===0);$('#mPrmCnt').textContent=ps.filter(p=>p.i>0).length;
  $('#mPrm').innerHTML=ps.length?ps.map(p=>p.i===0?`<div class="prow"><span class="pn" style="color:#7a4fd0">RETURNS</span><span class="pt">${escapeHtml(prmType(p))}</span></div>`:
    `<div class="prow"><span class="pn">${escapeHtml(p.n)}</span><span class="pt" style="color:${typeColor(p.y)}">${escapeHtml(prmType(p))}</span>${p.out?'<i class="pf">OUTPUT</i>':''}${p.ro?'<i class="pf">READONLY</i>':''}${p.dv!=null?`<span class="pd" title="значение по умолчанию">= ${escapeHtml(p.dv)}</span>`:''}</div>`).join(''):'<div class="emptyNote">без параметров</div>';
  // таблицы
  const tr=m.refs.filter(r=>r.ti>=0).sort((a,b)=>({w:0,rw:1,r:2,'?':3}[a.rw]-{w:0,rw:1,r:2,'?':3}[b.rw])||a.k.localeCompare(b.k));
  $('#mTabCnt').textContent=tr.length;
  $('#mTabs').innerHTML=tr.length?tr.map(r=>{const n=S.nodes[r.ti],ds=descOf(n);return `<div class="relrow" data-ti="${r.ti}">${rwB(r.rw)}<div style="min-width:0;flex:1"><b>${escapeHtml(r.k)}</b><span class="map">${ds?escapeHtml(clip(ds,70)):fmtN(n.rows)+' строк'}</span></div></div>`}).join(''):'<div class="emptyNote">не ссылается на таблицы</div>';
  const mrow=x=>{const T2=mtOf(x),ds=mDesc(x);return `<div class="relrow" data-mi="${x.mi}"><span class="mty" style="background:${T2.c}">${T2.s}</span><div style="min-width:0;flex:1"><b>${escapeHtml(x.key)}</b><span class="map">${ds?escapeHtml(clip(ds,70)):T2.l}</span></div></div>`};
  $('#mCallCnt').textContent=m.calls.length;$('#mCalls').innerHTML=m.calls.length?m.calls.map(mrow).join(''):'<div class="emptyNote">не вызывает других модулей</div>';
  $('#mByCnt').textContent=m.by.length;$('#mBy').innerHTML=m.by.length?m.by.map(mrow).join(''):`<div class="emptyNote">${m.y==='TR'?'вызывается автоматически при изменении таблицы':'никто из модулей БД не вызывает (может вызываться приложением)'}</div>`;
  const oth=[...m.miss.map(x=>`<div class="relrow" style="cursor:default"><span class="rwb rw-er">?</span><div><b>${escapeHtml(x)}</b><span class="map">объект не найден в выгрузке (удалён, синоним, временная таблица или другая схема)</span></div></div>`),
    ...m.ext.map(x=>`<div class="relrow" style="cursor:default"><span class="rwb rw-q">DB</span><div><b>${escapeHtml(x)}</b><span class="map">другая база данных</span></div></div>`)];
  $('#mOtherSec').style.display=oth.length?'':'none';$('#mOther').innerHTML=oth.join('');
}
$('#minspClose').onclick=closeMod;
$('#minsp').addEventListener('click',e=>{
  const g=e.target.closest('[data-goto]');if(g){e.preventDefault();const i=+g.dataset.goto;closeMod();gotoTable(i);return}
  const r=e.target.closest('.relrow');if(!r)return;
  if(r.dataset.ti!=null){const i=+r.dataset.ti;gotoTable(i)}
  else if(r.dataset.mi!=null)openMod(S.mods[+r.dataset.mi])});
$('#mDescTa').addEventListener('input',e=>{if(!S.modSel)return;const v=e.target.value;const t=mnote(S.modSel.key);if(v&&v!==S.modSel.d)t.d=v;else delete t.d;saveNotes()});
$('#mNoteTa').addEventListener('input',e=>{if(!S.modSel)return;const t=mnote(S.modSel.key);if(e.target.value)t.n=e.target.value;else delete t.n;saveNotes()});
$('#mBtnCode').onclick=()=>S.modSel&&openCode(S.modSel);
$('#mBtnDep').onclick=()=>S.modSel&&openDep({m:S.modSel});
$('#mBtnGraph').onclick=()=>S.modSel&&modTablesLocal(S.modSel);
$('#mBtnErd').onclick=()=>{const m=S.modSel;if(!m)return;const ids=[...new Set(m.refs.filter(r=>r.ti>=0).map(r=>r.ti).concat(m.ptI>=0?[m.ptI]:[]))];if(!ids.length)return toast('Нет таблиц');
  setVM('erd');S.eRoots=[];S.eList=ids.slice(0,80);S.eIn.fill(0);S.eList.forEach(v=>S.eIn[v]=1);S.eMan.clear();erdLayout();erdFit();eInfo()};
$('#mBtnTpl').onclick=()=>S.modSel&&copyTxt(modCallTpl(S.modSel));

/* --- раздел «Код» в карточке таблицы --- */
function renderInspMods(n){
  const sec=$('#iModSec');if(!sec)return;
  if(!S.mods.length){sec.style.display='none';return}sec.style.display='';
  const a=(S.tabMods.get(n.i)||[]).slice().sort((x,y)=>({w:0,rw:1,r:2,'?':3}[x.rw]-{w:0,rw:1,r:2,'?':3}[y.rw])||x.m.key.localeCompare(y.m.key));
  const trg=S.tabTrg.get(n.i)||[],self=S.modByKey.get(n.key);
  const nw=a.filter(x=>/w/.test(x.rw)).length;
  $('#iModCnt').textContent=a.length+trg.length;
  let h='';
  if(self)h+=`<div class="relrow" data-mi="${self.mi}"><span class="mty" style="background:${mtOf(self).c}">${mtOf(self).s}</span><div style="min-width:0;flex:1"><b>Код этого представления</b><span class="map">${self.refs.filter(r=>r.ti>=0).length} табл · нажмите, чтобы открыть</span></div></div>`;
  h+=trg.map(m=>`<div class="relrow" data-mi="${m.mi}">${rwB('trg')}<div style="min-width:0;flex:1"><b>${escapeHtml(m.key)}</b><span class="map">триггер ${m.io?'INSTEAD OF':'AFTER'} ${escapeHtml(m.ev||'')}${m.dis?' · отключён':''}</span></div></div>`).join('');
  h+=a.map(x=>{const T=mtOf(x.m),ds=mDesc(x.m);return `<div class="relrow" data-mi="${x.m.mi}">${rwB(x.rw)}<div style="min-width:0;flex:1"><b><span class="mty sm" style="background:${T.c}">${T.s}</span> ${escapeHtml(x.m.key)}</b><span class="map">${ds?escapeHtml(clip(ds,70)):T.l}</span></div></div>`}).join('');
  $('#iMods').innerHTML=h||'<div class="emptyNote">ни один модуль не ссылается на таблицу (возможно, используется приложением или динамическим SQL)</div>';
  $('#iModSum').textContent=a.length?`пишут ${nw} · читают ${a.length-nw}`:'';
}
$('#iMods').addEventListener('click',e=>{const r=e.target.closest('.relrow');if(r&&r.dataset.mi!=null)openMod(S.mods[+r.dataset.mi])});
$('#iModDep').onclick=()=>{if(S.sel>=0)openDep({t:S.sel})};

/* --- просмотр кода --- */
const SQL_KW2=new Set(('ADD ALL ALTER AND ANY AS ASC AUTHORIZATION BACKUP BEGIN BETWEEN BREAK BY CASCADE CASE CATCH CHECK CLOSE CLUSTERED COALESCE COLLATE COLUMN COMMIT CONSTRAINT CONTINUE CONVERT CREATE CROSS CURRENT CURSOR DEALLOCATE DECLARE DEFAULT DELETE DENY DESC DISTINCT DROP ELSE END ESCAPE EXCEPT EXEC EXECUTE EXISTS FETCH FOR FOREIGN FROM FULL FUNCTION GO GOTO GRANT GROUP HAVING IF IN INDEX INNER INSERT INSTEAD INTERSECT INTO IS JOIN KEY LEFT LIKE MERGE NEXT NOCOUNT NOCHECK NONCLUSTERED NOT NULL OF OFF ON OPEN OPTION OR ORDER OUTER OUTPUT OVER PARTITION PERCENT PIVOT PRIMARY PRINT PROC PROCEDURE RAISERROR READONLY RETURN RETURNS REVERT RIGHT ROLLBACK ROWCOUNT SAVE SCHEMA SELECT SET SOME TABLE THEN THROW TO TOP TRAN TRANSACTION TRIGGER TRUNCATE TRY UNION UNIQUE UNPIVOT UPDATE USE USING VALUES VIEW WAITFOR WHEN WHERE WHILE WITH AFTER MATCHED TARGET SOURCE NOLOCK RECOMPILE APPLY XACT_ABORT OUT VARYING ENCRYPTION SCHEMABINDING EXECUTE_AS CALLER OWNER ROWS ONLY OFFSET FIRST LAST LOCAL STATIC FAST_FORWARD READ_ONLY FORWARD_ONLY ISOLATION LEVEL COMMITTED UNCOMMITTED SNAPSHOT SERIALIZABLE REPEATABLE').split(' '));
const CD={m:null,q:'',hits:[],cur:-1};
function codeHtml(text,m,q){
  const refs=new Map();
  for(const r of m.refs){const nm=normS(r.k.slice(r.k.indexOf('.')+1));if(!refs.has(nm))refs.set(nm,r.mo&&r.ti<0?'m'+r.mo.mi:'t'+r.ti)}
  const toks=q?[q]:null,E=s=>toks?hlHtml(s,toks):escapeHtml(s);
  const wrap=(cls,s,attr)=>s.split('\n').map(p=>p?`<span class="${cls}"${attr||''}>${E(p)}</span>`:'').join('\n');
  const re=/(--[^\n]*|\/\*[\s\S]*?(?:\*\/|$))|(N?'(?:[^']|'')*'?)|(\[(?:[^\]]|\]\])*\]?)|(@@?[\p{L}\p{N}_#$]+)|(#{1,2}[\p{L}\p{N}_]+)|(\b\d+(?:\.\d+)?\b)|([\p{L}_][\p{L}\p{N}_$]*)/gu;
  let out='',last=0,mm;
  while((mm=re.exec(text))){
    if(mm.index>last)out+=E(text.slice(last,mm.index));last=re.lastIndex;const t=mm[0];
    if(mm[1])out+=wrap('sc',t);else if(mm[2])out+=wrap('ss',t);else if(mm[4])out+=wrap('sv',t);else if(mm[5])out+=wrap('st',t);else if(mm[6])out+=wrap('sn',t);
    else{const nm=normS(mm[3]?t.slice(1,-1):t),ref=refs.get(nm);
      if(ref)out+=wrap('sr'+(ref[0]==='m'?' srm':''),t,` data-r="${ref}"`);
      else if(mm[3])out+=wrap('si',t);
      else if(SQL_KW2.has(t.toUpperCase()))out+=wrap('sk',t);
      else if(text[last]==='(')out+=wrap('sf',t);
      else out+=E(t)}}
  return out+E(text.slice(last))}
function openCode(m){
  if(!m)return;if(!m.def){toast(m.enc?'Текст недоступен: модуль зашифрован (WITH ENCRYPTION) или нет права VIEW DEFINITION':'Текст кода не выгружен: включите «Текст кода» в параметрах SQL','err');return}
  CD.m=m;const T=mtOf(m);
  $('#cdType').textContent=T.s;$('#cdType').style.background=T.c;$('#cdName').textContent=m.key;
  $('#cdInfo').textContent=`${fmtN(m.lines||m.def.split('\n').length)} строк · ${T.l}${mDesc(m)?' · '+clip(mDesc(m),80):''}`;
  $('#codeDlg').classList.add('on');cdRender(true);setTimeout(()=>$('#cdQ').focus(),30)}
function cdRender(top){
  const m=CD.m,q=normS(CD.q.trim());
  const txt=m.def.replace(/\r\n?/g,'\n'),n=txt.split('\n').length;
  $('#cdLn').textContent=Array.from({length:n},(_,i)=>i+1).join('\n');
  $('#cdCode').innerHTML=codeHtml(txt,m,q||null);
  CD.hits=[...$('#cdCode').querySelectorAll('mark')];CD.cur=-1;
  $('#cdCnt').textContent=q?(CD.hits.length?CD.hits.length+' совп.':'нет'):'';
  if(top)$('#cdScroll').scrollTop=0;if(q&&CD.hits.length)cdGo(1)}
function cdGo(d){if(!CD.hits.length)return;if(CD.cur>=0)CD.hits[CD.cur].classList.remove('cur');CD.cur=(CD.cur+d+CD.hits.length)%CD.hits.length;
  const h=CD.hits[CD.cur];h.classList.add('cur');h.scrollIntoView({block:'center',inline:'nearest'});$('#cdCnt').textContent=(CD.cur+1)+' / '+CD.hits.length}
function closeCode(){$('#codeDlg').classList.remove('on')}
let cdT=0;
$('#cdQ').addEventListener('input',e=>{CD.q=e.target.value;clearTimeout(cdT);cdT=setTimeout(()=>cdRender(false),140)});
$('#cdQ').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();cdGo(e.shiftKey?-1:1)}});
$('#cdNext').onclick=()=>cdGo(1);$('#cdPrev').onclick=()=>cdGo(-1);
$('#cdCopy').onclick=()=>CD.m&&copyTxt(CD.m.def);
$('#cdDl').onclick=()=>CD.m&&download(CD.m.key+'.sql',CD.m.def,'text/plain');
$('#cdDep').onclick=()=>{if(CD.m){const m=CD.m;closeCode();openDep({m})}};
$('#cdX').onclick=closeCode;
$('#codeDlg').addEventListener('mousedown',e=>{if(e.target.id==='codeDlg')closeCode()});
$('#cdCode').addEventListener('click',e=>{const r=e.target.closest('[data-r]');if(!r)return;const v=r.dataset.r;
  if(v[0]==='m'){const m=S.mods[+v.slice(1)];if(m.def)openCode(m);else{closeCode();closeDep();openMod(m)}}
  else{const ti=+v.slice(1);closeCode();closeDep();closeMod();gotoTable(ti)}});

