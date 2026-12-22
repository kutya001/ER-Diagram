/* ---------- наведение, Ctrl+клик, контекстное меню ---------- */
function edTipAt(e,html){jpTipEl.innerHTML=html;jpTipEl.classList.add('on');richTipMove(e)}
edTa.addEventListener('mouseover',e=>{const ev={clientX:e.clientX,clientY:e.clientY,buttons:e.buttons};setTimeout(()=>{SE.hov=-2;edHover(ev)},0)});
edTa.addEventListener('mousemove',e=>edHover(e));
function edHover(e){if(e.buttons||!SE.ana)return;const off=edOffAt(e.clientX,e.clientY),k=off<0?-1:edTokAt(off);if(k===SE.hov&&(k<0||jpTipEl.classList.contains('on')||SE.hovNone))return;SE.hovNone=false;SE.hov=k;
  if(k<0){richTipHide();return}const I=SE.ana.info[k],L=SE.ana.lt.get(k),t=SE.ana.T[k];
  if(L){edTipAt(e,`<div class="t1">${L.sev==='e'?'⛔ Ошибка':'⚠ Внимание'}</div><div class="d">${escapeHtml(L.msg)}</div>`);return}
  if(I&&I.n!=null&&S.nodes[I.n]){richTipShow(e,S.nodes[I.n],I.col||null);return}
  if(I&&I.m){const m=I.m,T=mtOf(m);edTipAt(e,`<div class="t1"><span style="color:${T.c}">■</span> ${escapeHtml(m.key)}<small>${escapeHtml(T.l)}</small></div><div class="d${mDesc(m)?'':' no'}">${escapeHtml(mDesc(m)||'нет описания')}</div>${(m.prm||[]).length?'<div class="fk">'+escapeHtml(m.prm.filter(p=>p.n).map(p=>p.n+' '+(p.y||'')+(p.out?' OUT':'')).join(', '))+'</div>':''}`);return}
  if(t.t==='id'){const u=SE.ana.text.slice(t.s,t.e).toUpperCase();if(ED_FNS[u]){edTipAt(e,`<div class="t1">${escapeHtml(ED_FNS[u][0])}</div><div class="d">${escapeHtml(ED_FNS[u][1])}</div>`);return}}
  SE.hovNone=true;richTipHide()}
edTa.addEventListener('mouseleave',()=>{SE.hov=-1;richTipHide()});
edScroll.addEventListener('scroll',()=>{SE.hov=-1;if(SE.acOn)edAcPlace();if(SE.hlR&&SE.ana){const top=Math.floor(edScroll.scrollTop/ED_LH),vis=Math.ceil(edScroll.clientHeight/ED_LH);if(top-20<SE.hlR[0]&&SE.hlR[0]>0||top+vis+20>SE.hlR[1]&&SE.hlR[1]<SE.lines-1)edPaint()}},{passive:true});
function edRefAt(off){if(!SE.ana)return null;const k=edTokAt(off,true);if(k<0)return null;const I=SE.ana.info[k];if(!I)return null;if(I.n!=null&&S.nodes[I.n])return {n:I.n,col:I.col||null};if(I.m)return {m:I.m};return null}
function edGoDef(off){const r=edRefAt(off);if(!r){toast('Под курсором нет таблицы, колонки или модуля из выгрузки');return}edShowObj(r,false,true)}
edTa.addEventListener('click',e=>{if(e.ctrlKey||e.metaKey)edGoDef(edTa.selectionStart)});
edTa.addEventListener('contextmenu',e=>{const off=edOffAt(e.clientX,e.clientY);const r=off>=0?edRefAt(off):null;if(!r)return;e.preventDefault();richTipHide();
  if(r.m){const m=r.m;showCtx(e.clientX,e.clientY,[{h:m.key},{t:'ℹ Подробности справа',f:()=>edShowObj(r,false,true)},{t:'{ } Открыть код',f:()=>openCode(m)},{t:'⇄ Зависимости',f:()=>openDep({m})},{t:'⧉ Копировать имя',f:()=>copyTxt(m.key)}]);return}
  const n=S.nodes[r.n],A=[];if(r.col)A.push({h:'поле · '+r.col},{t:'⋈ JOIN по полю…',f:()=>openJoinPicker(n.i,r.col)});
  A.push({h:n.key},{t:'ℹ Подробности справа',f:()=>edShowObj(r,false,true)},{t:'⋈ JOIN с другой таблицей…',f:()=>openJoinPicker(n.i,r.col)},{t:'SELECT TOP 100 — новый запрос ниже',f:()=>edInsertBlock(edSelSql(n))},
    {t:'⌗ Добавить в конструктор',f:()=>{qbAddTable(n.i,true)}},{t:'◎ Показать на графе',f:()=>{edClose();gotoTable(n.i)}},{t:'⧉ Копировать имя',f:()=>copyTxt(n.key)});showCtx(e.clientX,e.clientY,A)});
function edSelSql(n,al){al=al||edMkAlias(n,null);const cols=qbDefCols(n,true);return `SELECT TOP (100)\n    ${cols.length&&cols.length<n.cols.length?cols.map(c=>al+'.'+qbQ(c)).join(',\n    '):al+'.*'}\nFROM ${edQN(n)} ${al};`}

/* ---------- правая панель ---------- */
function edShowObj(o,auto,force){const key=o?(o.n!=null?'n'+o.n+'|'+(o.col||''):o.m?'m'+o.m.key:''):'';if(auto&&key===SE.objKey)return;SE.obj=o;SE.objKey=key;if(force||SE.rt==='obj'){SE.rt='obj';edRightRender()}}
function edObjAuto(off){if(!SE.ana||!edIsOpen())return;const r=edRefAt(off)||edRefAt(off+1);if(r)edShowObj(r,true)}
function edRightRender(){document.querySelectorAll('.edRT button').forEach(b=>b.classList.toggle('on',b.dataset.rt===SE.rt));const B=$('#edRB');
  B.innerHTML=SE.rt==='obj'?edObjHtml():SE.rt==='use'?edUseHtml():edLintHtml()}
function edObjHtml(){const o=SE.obj;if(!o||(o.n!=null&&!S.nodes[o.n]))return `<div class="erEmpty">Поставьте курсор на таблицу или колонку в коде — здесь появятся её описание, колонки и связи.<br><br>Ctrl+клик или F2 — открыть объект под курсором.<br>Или выберите таблицу в списке слева.</div>`;
  if(o.m){const m=o.m,T=mtOf(m);return `<div class="erH">${escapeHtml(m.key)}</div><div class="m2" style="color:${T.c};font-weight:700">${escapeHtml(T.l)}</div><div class="erD">${escapeHtml(mDesc(m)||'нет описания')}</div>
    <div class="erB">${m.y==='P'||m.y==='PC'?'<button class="miniBtn" data-a="exec">EXEC — вставить вызов</button>':m.y==='V'||m.y==='IF'||m.y==='TF'?'<button class="miniBtn" data-a="mselect">SELECT из объекта</button>':''}<button class="miniBtn" data-a="code">{ } Код</button><button class="miniBtn" data-a="dep">⇄ Зависимости</button></div>
    ${(m.prm||[]).length?'<div class="qbSh2" style="font:700 10.5px var(--mono);color:#46586a;margin:6px 0">ПАРАМЕТРЫ</div>'+m.prm.map(p=>`<div class="erC" data-ins="${escapeHtml(p.n||'')}"><b>${escapeHtml(p.n||'RETURNS')}</b><em>${escapeHtml((p.y||'')+(p.out?' OUTPUT':''))}</em></div>`).join(''):''}
    ${(m.refs||[]).some(r=>r.ti>=0)?'<div style="font:700 10.5px var(--mono);color:#46586a;margin:10px 0 4px">ТАБЛИЦЫ</div>'+m.refs.filter(r=>r.ti>=0).slice(0,40).map(r=>{const n=S.nodes[r.ti];return n?`<div class="erL" data-n="${n.i}" data-tt="${n.i}">${escapeHtml(n.key)} <small>${escapeHtml(RW_L[r.rw]||'')}</small></div>`:''}).join(''):''}`}
  const n=S.nodes[o.n],g=edSegAt(edTa.selectionStart),al=edAliasOf(n.i,g),inQ=g&&g.refs.some(r=>r.n===n.i),d=descOf(n);
  let h=`<div class="erH" data-tt="${n.i}"><span style="color:${S.schemaColor[n.s]||'#5b6b7b'}">■</span> ${escapeHtml(n.key)}</div><div class="erD">${escapeHtml(d||'нет описания')}</div>
  <div class="m2" style="margin-bottom:6px">${n.type==='V'?'VIEW · ':''}${fmtN(n.rows)} строк · ${n.cols.length} колонок${inQ?' · в запросе'+(al?' как <b>'+escapeHtml(al)+'</b>':''):''}</div>
  <div class="erB"><button class="miniBtn" data-a="name" title="Вставить имя в позицию курсора">↧ Имя</button><button class="miniBtn" data-a="sel" title="Новый запрос ниже курсора">SELECT TOP 100</button><button class="miniBtn" data-a="jp">⋈ JOIN…</button><button class="miniBtn" data-a="qb">⌗ В конструктор</button><button class="miniBtn" data-a="graph">◎ На графе</button></div>`;
  const rel=[];for(const x of (S.adj&&S.adj[n.i])||[]){const t=S.nodes[x.o];if(!t)continue;const E=S.edges[x.e];const nm=new Set(E.fks.map(f=>f.name));for(const fn of nm){const fs=E.fks.filter(f=>f.name===fn);const up=fs[0].cs+'.'+fs[0].ct===n.key&&!E.self;rel.push({t,up,fn,fs,e:x.e,virt:fs.every(f=>f.virt)})}}
  if(rel.length){h+=`<div style="font:700 10.5px var(--mono);color:#46586a;margin:8px 0 4px">СВЯЗИ · клик — вставить JOIN</div>`+rel.slice(0,60).map((r,k)=>`<div class="erL" data-a="rjoin" data-k="${k}" data-tt="${r.t.i}">${r.up?'→':'←'} ${escapeHtml(r.t.key)}${r.virt?' <small>догадка</small>':''}<br><small>${escapeHtml(r.fs.map(f=>(r.up?f.cc+' = '+f.pc:f.pc+' = '+f.cc)).join(' AND '))}</small></div>`).join('')}
  SE.objRel=rel;
  h+=`<div style="font:700 10.5px var(--mono);color:#46586a;margin:10px 0 4px">КОЛОНКИ · клик — вставить${al?' как '+escapeHtml(al)+'.колонка':''}</div>`+n.cols.map(c=>{const cd=qbDesc(n,c);return `<div class="erC${o.col===c.n?' on':''}" data-c="${escapeHtml(c.n)}" data-tt="${n.i}" data-tc="${escapeHtml(c.n)}"${o.col===c.n?' style="background:#ffe9e0"':''}><b>${c.pk?'🔑 ':c.fk?'🔗 ':''}${escapeHtml(c.n)}</b><em>${escapeHtml(eFmt(c))}</em><span>${escapeHtml(cd)}</span></div>`}).join('');
  return h}
function edUseHtml(){if(!SE.ana)return '';const m=new Map(),un=[];for(const g of SE.ana.segs)for(const r of g.refs){if(r.n!=null){const x=m.get(r.n)||{al:new Set(),c:0};x.c++;if(r.alias)x.al.add(r.alias);m.set(r.n,x)}else if(r.unres&&!r.isAlias&&r.kind!=='intoNew')un.push(r.parts.join('.'))}
  if(!m.size&&!un.length)return '<div class="erEmpty">В скрипте пока нет таблиц из выгрузки.</div>';
  let h=`<div class="erB"><button class="miniBtn" data-a="useGraph">◎ Показать на графе</button><button class="miniBtn" data-a="useQb" title="Таблицы текущего запроса (под курсором) — в конструктор">⌗ Запрос → конструктор</button></div>`;
  h+=[...m].map(([i,x])=>{const n=S.nodes[i];return `<div class="erL" data-n="${i}" data-tt="${i}"><b style="font:600 11.5px var(--mono)">${escapeHtml(n.key)}</b>${x.al.size?' <small>как '+escapeHtml([...x.al].join(', '))+'</small>':''}<br><small>${escapeHtml(clip(descOf(n)||'',80))}</small></div>`}).join('');
  if(un.length)h+=`<div style="font:700 10.5px var(--mono);color:#b58900;margin:10px 0 4px">НЕ НАЙДЕНЫ В ВЫГРУЗКЕ</div>`+[...new Set(un)].map(u=>`<div class="erL w">${escapeHtml(u)}</div>`).join('');return h}
function edLintHtml(){const L=SE.ana?SE.ana.lint:[];if(!L.length)return '<div class="erEmpty">✓ Проблем не найдено.<br><br>Редактор проверяет: незакрытые скобки и строки, неизвестные псевдонимы и колонки, таблицы вне выгрузки, JOIN без ON, UPDATE/DELETE без WHERE.</div>';
  return L.map((l,k)=>`<div class="erL ${l.sev}" data-l="${k}">${l.sev==='e'?'⛔':'⚠'} ${escapeHtml(l.msg)}<br><small>строка ${edLineOf(l.s)+1}</small></div>`).join('')}
function edLintUI(){const n=SE.ana?SE.ana.lint.length:0;$('#edLintN').textContent=n?(n>99?'99+':n):'';if(SE.rt==='lint')edRightRender()}
document.querySelectorAll('.edRT button').forEach(b=>b.onclick=()=>{SE.rt=b.dataset.rt;edRightRender()});
$('#edRB').addEventListener('click',e=>{const el=e.target.closest('[data-a],[data-c],[data-n],[data-l],[data-ins]');if(!el)return;const o=SE.obj,a=el.dataset.a;
  if(el.dataset.l!=null){const l=SE.ana.lint[+el.dataset.l];if(l){edTa.focus({preventScroll:true});edTa.setSelectionRange(l.s,l.e);edCaretUI(true)}return}
  if(el.dataset.n!=null&&!a){edShowObj({n:+el.dataset.n},false,true);return}
  if(el.dataset.ins!=null){if(el.dataset.ins)edInsert(el.dataset.ins);return}
  if(a==='useGraph'){const ids=[];for(const g of SE.ana.segs)for(const r of g.refs)if(r.n!=null&&!ids.includes(r.n))ids.push(r.n);if(!ids.length)return;edClose();ids.length===1?gotoTable(ids[0]):setLocalCustom(ids,'Таблицы SQL-скрипта');return}
  if(a==='useQb'){const g=edSegAt(edTa.selectionStart),ids=[];if(g)for(const r of g.refs)if(r.n!=null&&!ids.includes(r.n))ids.push(r.n);if(!ids.length)return toast('В текущем запросе нет таблиц из выгрузки','err');
    if(QB.key!==qbKey())qbLoad();const have=new Set(QB.tabs.map(t=>t.i));let add=0;for(const i of ids)if(!have.has(i)){qbAddTable(i,false);add++}qbOpen();toast(add?'В конструктор добавлено таблиц: '+add:'Эти таблицы уже в конструкторе');return}
  if(o&&o.m){const m=o.m;if(a==='exec')edInsertBlock('EXEC '+qbQ(m.s)+'.'+qbQ(m.n)+((m.prm||[]).filter(p=>p.n).length?'\n'+m.prm.filter(p=>p.n).map(p=>ED_IND+p.n+' = '+(p.out?p.n+' OUTPUT':'NULL')+'  -- '+(p.y||'')).join(',\n').replace(/,(\s+--[^\n]*)\n/g,'$1,\n'):'')+';');
    else if(a==='mselect')edInsertBlock('SELECT TOP (100) *\nFROM '+qbQ(m.s)+'.'+qbQ(m.n)+(m.y==='V'?'':'('+(m.prm||[]).filter(p=>p.n).map(()=> 'NULL').join(', ')+')')+' x;');
    else if(a==='code')openCode(m);else if(a==='dep')openDep({m});return}
  if(!o||o.n==null)return;const n=S.nodes[o.n],g=edSegAt(edTa.selectionStart);
  if(el.dataset.c!=null){const al=edAliasOf(n.i,g);edInsert((al?(/^[\p{L}_][\p{L}\p{N}_]*$/u.test(al)?al:qbQ(al))+'.':'')+qbQ(el.dataset.c));return}
  if(a==='name')edInsert(edQN(n));else if(a==='sel')edInsertBlock(edSelSql(n,edMkAlias(n,null)));else if(a==='jp')openJoinPicker(n.i,o.col);
  else if(a==='qb'){qbAddTable(n.i,true)}else if(a==='graph'){edClose();gotoTable(n.i)}
  else if(a==='rjoin'){const r=SE.objRel[+el.dataset.k];if(!r)return;const base=edAliasOf(n.i,g)||(g&&g.refs.some(x=>x.n===n.i)?n.t:'');
    const bAl=base||edMkAlias(n,g),tAl=edMkAlias(r.t,g,[normS(bAl)]);const cond=r.fs.map(f=>r.up?`${tAl}.${qbQ(f.pc)} = ${bAl}.${qbQ(f.cc)}`:`${tAl}.${qbQ(f.cc)} = ${bAl}.${qbQ(f.pc)}`).join(' AND ');
    if(base)edAddJoin(g,`LEFT JOIN ${edQN(r.t)} ${tAl} ON ${cond}`);else edInsertBlock(`SELECT TOP (100) *\nFROM ${edQN(n)} ${bAl}\nLEFT JOIN ${edQN(r.t)} ${tAl} ON ${cond};`)}});

/* ---------- список объектов слева ---------- */
const ED_OBH=32;
function edObjBuild(){const q=normS($('#edObjQ').value.trim()),R=[],nodes=S.nodes||[];const hid=n=>S.hiddenNodes&&S.hiddenNodes.has(n.key);
  if(!nodes.length){SE.obRows=[];$('#edObj').innerHTML='<div class="erEmpty">Загрузите JSON со схемой базы — здесь появятся таблицы, колонки и процедуры для подсказок.</div>';SE.obVL=null;$('#edObjCnt').textContent='';return}
  if(!q){const by=new Map();for(const n of nodes){if(hid(n))continue;(by.get(n.s)||by.set(n.s,[]).get(n.s)).push(n)}
    if(by.size<=1)for(const s of by.keys())SE.schOpen.add(s);
    for(const s of [...by.keys()].sort()){const L=by.get(s),op=SE.schOpen.has(s);R.push({k:'s',s,cnt:L.length,op});if(op){L.sort((a,b)=>a.t.localeCompare(b.t));for(const n of L){R.push({k:'t',n});if(SE.exp.has(n.i))for(const c of n.cols)R.push({k:'c',n,c})}}}
    const ms=(S.mods||[]).filter(m=>m.node<0);if(ms.length){const op=SE.schOpen.has('\u0001');R.push({k:'s',s:'\u0001',cnt:ms.length,op});if(op)for(const m of ms.slice().sort((a,b)=>a.key.localeCompare(b.key)))R.push({k:'m',m})}}
  else{const tk=q.split(/\s+/).filter(Boolean),hits=[];for(const n of nodes){if(hid(n))continue;const h=hayOf(n,'nd');if(!tk.every(t=>h.includes(t)))continue;const nm=normS(n.t);hits.push({n,sc:nm===tk[0]?0:nm.startsWith(tk[0])?1:nm.includes(tk[0])?2:3})}
    hits.sort((a,b)=>a.sc-b.sc||b.n.rows-a.n.rows);if(hits.length)R.push({k:'h',t:'Таблицы · '+hits.length});for(const x of hits.slice(0,300)){R.push({k:'t',n:x.n});if(SE.exp.has(x.n.i))for(const c of x.n.cols)R.push({k:'c',n:x.n,c})}
    const mh=[];for(const m of S.mods||[]){if(m.node>=0)continue;const h=normS(m.key+' '+mDesc(m));if(tk.every(t=>h.includes(t)))mh.push(m);if(mh.length>=150)break}if(mh.length){R.push({k:'h',t:'Код · '+mh.length});mh.forEach(m=>R.push({k:'m',m}))}
    if(q.length>=3){const ch=[];for(const n of nodes){if(hid(n))continue;for(const c of n.cols){const h=normS(c.n+' '+qbDesc(n,c));if(tk.every(t=>h.includes(t))){ch.push({k:'c',n,c,full:true});if(ch.length>=200)break}}if(ch.length>=200)break}
      if(ch.length){R.push({k:'h',t:'Колонки · '+(ch.length>=200?'200+':ch.length)});R.push(...ch)}}
    if(!R.length)R.push({k:'h',t:'Ничего не найдено'})}
  SE.obRows=R;SE.obQ=tk0(q);$('#edObjCnt').textContent=fmtN(nodes.length)+' табл';
  if(!SE.obVL){$('#edObj').innerHTML='';SE.obVL=vlist($('#edObj'),ED_OBH,edObjRow)}SE.obVL.render=edObjRow;SE.obVL.set(R.length)}
const tk0=q=>q?q.split(/\s+/).filter(Boolean):[];
function edObjRow(i){const r=SE.obRows[i],st=`height:${ED_OBH}px;box-sizing:border-box;overflow:hidden`,T=SE.obQ;if(!r)return '';
  if(r.k==='h')return `<div class="eoS" style="${st};cursor:default">${escapeHtml(r.t)}</div>`;
  if(r.k==='s'){const mods=r.s==='\u0001';return `<div class="eoS" data-r="${i}" style="${st}"><i style="background:${mods?'#3f6fd8':S.schemaColor[r.s]||'#5b6b7b'}"></i>${r.op?'▾':'▸'} ${mods?'Процедуры, функции, view':escapeHtml(r.s)}<small>${fmtN(r.cnt)}</small></div>`}
  if(r.k==='t'){const n=r.n,d=descOf(n);return `<div class="eoT${SE.obj&&SE.obj.n===n.i?' on':''}" data-r="${i}" draggable="true" style="${st}"><b data-tt="${n.i}"><span style="color:#8493a2">${SE.exp.has(n.i)?'▾':'▸'}</span> ${n.type==='V'?'<span class="ty" style="background:#0f8b8d">V</span>':''}${hlHtml(n.t,T)} <span style="color:#8493a2;font-weight:400;font-size:10px">${escapeHtml(n.s)} · ${compact(n.rows)}</span></b><small>${d?hlHtml(d,T):'—'}</small></div>`}
  if(r.k==='c'){const c=r.c,d=qbDesc(r.n,c);return `<div class="eoT" data-r="${i}" draggable="true" style="${st};padding-left:${r.full?16:30}px" data-tt="${r.n.i}" data-tc="${escapeHtml(c.n)}"><b style="font-weight:500"><span style="color:${typeColor(c.y)}">●</span> ${r.full?escapeHtml(r.n.t)+'.':''}${hlHtml(c.n,T)} <span style="color:#8493a2;font-size:10px">${escapeHtml(eFmt(c))}${c.pk?' · PK':c.fk?' · FK':''}</span></b><small>${d?hlHtml(d,T):''}</small></div>`}
  if(r.k==='m'){const m=r.m,M=mtOf(m);return `<div class="eoT" data-r="${i}" draggable="true" style="${st}"><b><span class="ty" style="background:${M.c}">${M.s}</span>${hlHtml(m.key,T)}</b><small>${escapeHtml(mDesc(m)||M.l)}</small></div>`}return ''}
function edObjText(r,forDrop){if(r.k==='t')return edQN(r.n);if(r.k==='c'){const al=edAliasOf(r.n.i,edSegAt(edTa.selectionStart));return (al?al+'.':'')+qbQ(r.c.n)}if(r.k==='m')return qbQ(r.m.s)+'.'+qbQ(r.m.n);return ''}
$('#edObj').addEventListener('click',e=>{const el=e.target.closest('[data-r]');if(!el)return;const r=SE.obRows[+el.dataset.r];if(!r)return;
  if(r.k==='s'){SE.schOpen.has(r.s)?SE.schOpen.delete(r.s):SE.schOpen.add(r.s);edObjBuild();return}
  if(r.k==='t'){SE.exp.has(r.n.i)?SE.exp.delete(r.n.i):SE.exp.add(r.n.i);edShowObj({n:r.n.i},false,true);edObjBuild();return}
  if(r.k==='c'){edShowObj({n:r.n.i,col:r.c.n},false,true);return}if(r.k==='m')edShowObj({m:r.m},false,true)});
$('#edObj').addEventListener('dblclick',e=>{const el=e.target.closest('[data-r]');if(!el)return;const r=SE.obRows[+el.dataset.r];if(!r||r.k==='s'||r.k==='h')return;
  if(r.k==='t'){SE.exp.has(r.n.i)?SE.exp.delete(r.n.i):SE.exp.add(r.n.i);edObjBuild()}edInsert(edObjText(r));edFocus()});
$('#edObj').addEventListener('dragstart',e=>{const el=e.target.closest('[data-r]');if(!el)return;const r=SE.obRows[+el.dataset.r];const t=r?edObjText(r):'';if(!t){e.preventDefault();return}e.dataTransfer.setData('text/plain',t);e.dataTransfer.effectAllowed='copy';richTipHide()});
let edObjT=0;$('#edObjQ').addEventListener('input',()=>{clearTimeout(edObjT);edObjT=setTimeout(()=>{$('#edObj').scrollTop=0;edObjBuild()},120)});
$('#edObjQ').addEventListener('keydown',e=>{if(e.key==='Enter'){const r=SE.obRows.find(x=>x.k==='t'||x.k==='m');if(r){if(r.k==='t')edShowObj({n:r.n.i},false,true);else edShowObj({m:r.m},false,true)}}else if(e.key==='ArrowDown'){e.preventDefault();edFocus()}});

