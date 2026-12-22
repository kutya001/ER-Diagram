/* ================= selection & inspector ================= */
function selectNode(i,open){
  if(!(i>=0&&i<S.nodes.length))i=-1;
  if(i>=0&&S.modSel){S.modSel=null;S.modHL=null;$('#minsp').classList.remove('open');if(typeof modVL!=='undefined'&&modVL)modVL.refresh()}
  S.sel=i;S.hlEdge=-1;computeNb();S.needDraw=true;
  /* таблицу из скрытой схемы показываем, пока открыта её карточка */
  const rev=i>=0&&isHid(S.nodes[i])?i:-1;if(rev!==S.reveal){S.reveal=rev;computeVis();if(rev>=0)toast('Таблица скрыта на графе — показана, пока открыта её карточка')}
  if(i>=0){const fh=document.querySelector('.firstHint');if(fh){fh.remove();try{localStorage.setItem('erdq.hint1','1')}catch(e){}}}
  if(i>=0){renderInsp();if(open!==false)$('#insp').classList.add('open')}
  else closeInsp();
  refreshTableList();
}
function closeInsp(){$('#insp').classList.remove('open');if(S.sel>=0){S.sel=-1;computeNb();S.needDraw=true}if(S.reveal>=0){S.reveal=-1;computeVis()}}
$('#inspClose').onclick=()=>selectNode(-1,false);
$('#nbSel').onchange=e=>{S.nbMode=e.target.value;computeNb();refreshTableList();S.needDraw=true};
$('#btnHideNode').onclick=()=>{if(S.sel<0)return;const k=S.nodes[S.sel].key;S.hiddenNodes.add(k);saveNotes();computeVis();selectNode(-1,false)};
$('#tblColor').oninput=e=>{if(S.sel<0)return;tnote(S.nodes[S.sel].key).c=e.target.value;saveNotes();S.needDraw=true;mmDirty=true};

let colVL=null;
function renderInsp(){
  const n=S.nodes[S.sel];if(!n)return;
  $('#iSchema').textContent=n.s;$('#iSchema').style.background=S.schemaColor[n.s]||'#5b6b7b';
  $('#iTypeCrumb').textContent=n.type==='V'?'VIEW':'TABLE';
  $('#iName').textContent=n.t;
  let bd=`<span class="tag type">${n.type==='V'?'view':'table'}</span>`;
  if(n.rows)bd+=`<span class="tag rows">${fmtN(n.rows)} строк</span>`;
  if(n.kb)bd+=`<span class="tag size">${fmtKb(n.kb)}</span>`;
  bd+=`<span class="tag type">${n.cols.length} col</span>`;
  if(n.d)bd+=`<span class="tag" style="background:#e8f5e9;color:#2e6b34">есть описание БД</span>`;
  $('#iBadges').innerHTML=bd;
  {let ex='';if(n.lu){const dd=Math.round((Date.now()-new Date(n.lu))/864e5);ex+=`Последнее обращение: <b>${new Date(n.lu).toLocaleDateString('ru-RU')}</b> (${dd} дн. назад)<br>`}
   const dp=S.mods.length?null:S.depBy.get(n.key);if(dp)ex+=`Упоминается в модулях БД: <b>${dp.m}</b>${dp.n?`<br><span style="font:10.5px var(--mono)">${escapeHtml(dp.n.split(',').join(' · '))}</span>`:''}<br>`;
   if(n.ixc>=0)ex+=`Индексов: <b>${n.ixc}</b>`;$('#iExtra').innerHTML=ex}
  const nt=S.notes.tables[n.key]||{};
  $('#iDesc').value=nt.d||n.d||'';
  $('#tblColor').value=nt.c&&/^#[0-9a-f]{6}$/i.test(nt.c)?nt.c:'#ffffff';
  $('#iNote').value=nt.n||'';$('#iTags').value=nt.tg||'';$('#btnStar').textContent=nt.s?'★ отмечена':'☆ отметить';$('#btnStar').classList.toggle('on',!!nt.s);$('#bPin').textContent=S.pin[S.sel]?'📌 Открепить':'📌 Закрепить';
  // columns
  $('#iColCnt').textContent=n.cols.length;
  const cont=$('#colList');cont.scrollTop=0;
  colVL=vlist(cont,54,ci=>{
    const c=n.cols[ci],tc=typeColor(c.y);
    let fl='';if(c.pk)fl+='<i class="pk">PK</i>';if(c.fk)fl+=c.fkv?'<i class="fk" title="предполагаемая связь">FK?</i>':'<i class="fk">FK</i>';
    if(c.uq||S.uqCols.has(n.key+'|'+c.n))fl+='<i class="uq">UQ</i>';
    if(c.idn)fl+='<i class="id">ID</i>';
    if(!c.nul)fl+='<i class="nn">NN</i>';
    const cd=S.notes.cols[n.key+'|'+c.n]||c.d||'';
    return `<div class="crow" data-ci="${ci}">
      <span class="cn">${escapeHtml(c.n)}</span><button class="cst${(S.notes.cstar||{})[n.key+'|'+c.n]?' on':''}" data-cs="${escapeHtml(c.n)}" title="Отметить поле">★</button>
      <span class="ct" style="background:${tc}">${escapeHtml(c.y)}</span>
      <span class="fl">${fl}</span>
      ${c.def?`<span class="def">def ${escapeHtml(c.def)}</span>`:''}
      <input type="text" placeholder="заметка к полю…" value="${escapeHtml(cd)}" data-col="${escapeHtml(c.n)}">
    </div>`;
  });
  colVL.set(n.cols.length);
  // relations
  let upHtml='',dnHtml='',uc=0,dc=0;const sk=n.key;
  const row=(e,o,dir,fks)=>{const other=S.nodes[o],names=[...new Set(fks.map(f=>f.name))];
    const maps=fks.map(f=>`<span class="map">${dir==='dn'?escapeHtml(f.ct)+'.':''}${escapeHtml(f.cc)} → ${dir==='up'?escapeHtml(f.ps+'.'+f.pt)+'.':''}${escapeHtml(f.pc)}</span>`).join('');
    const rule=fks.some(f=>f.del&&f.del!=='NO_ACTION'),virt=fks.every(f=>f.virt);
    return `<div class="relrow" data-e="${e}" data-n="${o}">
      <span class="dir ${dir}" title="${dir==='up'?'эта таблица ссылается на':dir==='dn'?'ссылается на эту таблицу':'ссылается сама на себя (иерархия)'}">${dir==='up'?'↖':dir==='dn'?'↙':'↺'}</span>
      <div style="min-width:0;flex:1"><b>${escapeHtml(other.key)}${dir==='sf'?' <small style="font-weight:600;color:#8a6410">· сама на себя</small>':''}</b>${maps}<input class="rnote" data-rel="${escapeHtml(relKey(fks[0]))}" placeholder="заметка к связи…" value="${escapeHtml(S.notes.rel[relKey(fks[0])]||'')}"></div>
      ${virt?'<span class="rb" style="background:#fff3d6;color:#8a6410">догадка</span>':''}${rule?'<span class="rb x">CASCADE</span>':''}${names.length>1?`<span class="rb" title="${escapeHtml(names.join(', '))}">×${names.length}</span>`:''}
    </div>`};
  const se=S.selfE.get(S.sel);if(se!=null){upHtml+=row(se,S.sel,'sf',S.edges[se].fks);uc++}
  for(const {o,e} of S.adj[S.sel]){const ee=S.edges[e];
    const up=ee.fks.filter(f=>f.cs+'.'+f.ct===sk),dn=ee.fks.filter(f=>f.ps+'.'+f.pt===sk);
    if(up.length){upHtml+=row(e,o,'up',up);uc++}
    if(dn.length){dnHtml+=row(e,o,'dn',dn);dc++}}
  $('#iUp').innerHTML=upHtml||'<div class="emptyNote">нет — таблица не имеет внешних ключей наружу</div>';
  $('#iDn').innerHTML=dnHtml||'<div class="emptyNote">нет — на таблицу никто не ссылается</div>';
  $('#iUpCnt').textContent=uc;$('#iDnCnt').textContent=dc;
  const kind=x=>x.pk?'PK':ixUniq(x)?'UQ':'IX',KT={PK:'первичный ключ',UQ:'уникальный индекс',IX:'обычный индекс'},rank={PK:0,UQ:1,IX:2};
  const ixs=(S.ixByTable.get(n.key)||[]).slice().sort((a,b)=>rank[kind(a)]-rank[kind(b)]);
  $('#iIxCnt').textContent=ixs.length;
  $('#iIx').innerHTML=ixs.length?ixs.map(x=>`<div class="relrow" style="cursor:default"><span class="dir ix${kind(x)}" title="${KT[kind(x)]}">${kind(x)}</span><div><b>${escapeHtml(x.n)}</b><span class="map">${escapeHtml((x.cols||'').split(',').join(', '))}${/^CLUSTERED/i.test(x.k||'')?' · кластерный':/COLUMNSTORE/i.test(x.k||'')?' · columnstore':''}${x.flt?' · с фильтром':''}</span></div></div>`).join(''):'<div class="emptyNote">'+(S.ixFull||!(S.db.idx||[]).length?'индексов нет':'уникальных индексов нет')+'</div>';
  renderInspMods(n);
}
$('#iDesc').addEventListener('input',()=>{if(S.sel<0)return;tnote(S.nodes[S.sel].key).d=$('#iDesc').value;saveNotes()});
$('#iUp').addEventListener('click',e=>{if(e.target.tagName==='INPUT')return;const r=e.target.closest('.relrow');if(!r)return;jumpRel(r)});
$('#iDn').addEventListener('click',e=>{if(e.target.tagName==='INPUT')return;const r=e.target.closest('.relrow');if(!r)return;jumpRel(r)});
for(const id of ['#iUp','#iDn'])$(id).addEventListener('input',e=>{const t=e.target;if(!t.dataset.rel)return;S.notes.rel=S.notes.rel||{};if(t.value)S.notes.rel[t.dataset.rel]=t.value;else delete S.notes.rel[t.dataset.rel];saveNotes()});
function jumpRel(r){
  const ni=+r.dataset.n,ei=+r.dataset.e;
  if(S.vm==='erd'&&!S.eIn[ni])erdBuild([ni],true,0);
  selectNode(ni,false);S.hlEdge=ei;S.needDraw=true;centerOn(ni,Math.max(S.view.k,S.vm==='erd'?.7:.9));
}

