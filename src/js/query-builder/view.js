/* --- интерфейс конструктора --- */
function qbLead(n){
  const s=new Set(),all=[];
  for(const ix of S.ixByTable.get(n.key)||[]){const cs=(ix.cols||'').split(',').map(x=>x.trim()).filter(Boolean);if(cs.length){s.add(cs[0]);all.push(cs)}}
  const pk=n.cols.filter(c=>c.pk);if(pk.length){s.add(pk[0].n);all.push(pk.map(c=>c.n))}
  return {s,all}}
const QBU={col:new Set(),adv:true,ins:null,drag:null};
try{const u=JSON.parse(localStorage.getItem('erdq.qbui')||'{}');if(Array.isArray(u.col))QBU.col=new Set(u.col);if(u.adv===false)QBU.adv=false}catch(e){}
const qbUiSave=()=>{try{localStorage.setItem('erdq.qbui',JSON.stringify({col:[...QBU.col],adv:QBU.adv}))}catch(e){}};
const QB_AGGL=[['','— без функции'],['COUNT','COUNT — количество'],['COUNT DISTINCT','COUNT DISTINCT — уникальных'],['SUM','SUM — сумма'],['AVG','AVG — среднее'],['MIN','MIN — минимум'],['MAX','MAX — максимум']];
const QB_JT={INNER:'INNER — только совпадения',LEFT:'LEFT — все строки слева',RIGHT:'RIGHT — все строки справа',FULL:'FULL — все строки обеих'};
const QB_JTT={INNER:'В результат попадают только строки, для которых нашлась пара в обеих таблицах',LEFT:'Все строки таблицы слева (к которой присоединяем); если пары нет — поля присоединённой таблицы будут NULL',RIGHT:'Все строки присоединяемой таблицы; если пары слева нет — её поля будут NULL',FULL:'Все строки обеих таблиц; где пары нет — NULL'};
const QB_FN=[['Дата и время',[['Год','YEAR($)'],['Месяц','MONTH($)'],['День','DAY($)'],['Дата без времени','CAST($ AS date)'],['Первое число месяца','DATEFROMPARTS(YEAR($), MONTH($), 1)'],['Прибавить дни','DATEADD(day, 1, $)'],['Разница в днях','DATEDIFF(day, $, GETDATE())'],['Сейчас','GETDATE()'],['Формат дд.мм.гггг','CONVERT(varchar(10), $, 104)']]],
  ['Строки',[['Склеить','CONCAT($, \' \', )'],['Верхний регистр','UPPER($)'],['Нижний регистр','LOWER($)'],['Без пробелов по краям','LTRIM(RTRIM($))'],['Длина','LEN($)'],['Слева n символов','LEFT($, 10)'],['Подстрока','SUBSTRING($, 1, 10)'],['Заменить','REPLACE($, \'что\', \'на что\')']]],
  ['Числа',[['Округлить','ROUND($, 2)'],['Модуль','ABS($)'],['Доля (без деления на 0)','$ * 1.0 / NULLIF(, 0)'],['В десятичное','CAST($ AS decimal(18, 2))'],['Процент','$ * 100.0 / NULLIF(, 0)']]],
  ['Пустые значения',[['Заменить NULL','ISNULL($, 0)'],['Первое непустое','COALESCE($, )'],['NULL, если равно','NULLIF($, 0)']]],
  ['Условия',[['Если … то … иначе','CASE WHEN $ THEN 1 ELSE 0 END'],['Несколько вариантов','CASE $ WHEN 1 THEN \'A\' WHEN 2 THEN \'B\' ELSE \'—\' END'],['IIF','IIF($, 1, 0)']]],
  ['Итоги',[['Количество строк','COUNT(*)'],['Сумма','SUM($)'],['Среднее','AVG($)'],['Уникальных','COUNT(DISTINCT $)'],['Сумма по условию','SUM(CASE WHEN $ THEN 1 ELSE 0 END)'],['Склеить значения','STRING_AGG($, \', \')']]],
  ['Оконные',[['Номер строки в группе','ROW_NUMBER() OVER (PARTITION BY $ ORDER BY )'],['Сумма по группе','SUM($) OVER (PARTITION BY )'],['Нарастающий итог','SUM($) OVER (ORDER BY )'],['Предыдущее значение','LAG($) OVER (ORDER BY )'],['Ранг','RANK() OVER (ORDER BY $ DESC)']]]];
/* --- всплывающее окно конструктора --- */
const qbPopEl=$('#qbPop');let qbPopCb=null;
function qbPopShow(anchor,html,w){qbPopEl.innerHTML=html;qbPopEl.style.width=(w||330)+'px';qbPopEl.classList.add('on');const b=$('#qbDlg .box').getBoundingClientRect(),r=anchor.getBoundingClientRect?anchor.getBoundingClientRect():anchor;
  const pw=qbPopEl.offsetWidth,ph=qbPopEl.offsetHeight;let x=r.left-b.left,y=r.bottom-b.top+4;if(x+pw>b.width-8)x=Math.max(8,b.width-pw-8);if(y+ph>b.height-8)y=Math.max(8,Math.min(r.top-b.top-ph-4,b.height-ph-8));
  qbPopEl.style.left=x+'px';qbPopEl.style.top=Math.max(8,y)+'px';const f=qbPopEl.querySelector('input[type=text]');if(f)setTimeout(()=>f.focus(),10)}
function qbPopHide(){if(!qbPopEl.classList.contains('on'))return;qbPopEl.classList.remove('on');qbPopEl.innerHTML='';qbPopCb=null;richTipHide()}
document.addEventListener('mousedown',e=>{if(qbPopEl.classList.contains('on')&&!e.target.closest('#qbPop')&&!e.target.closest('#qbAc'))qbPopHide();
  if($('#qbPathPop').classList.contains('on')&&!e.target.closest('#qbPathPop')&&!e.target.closest('#qbAc')&&!e.target.closest('#qbPathBtn'))$('#qbPathPop').classList.remove('on')},true);
const qbAlChip=it=>`<span class="al" style="background:${S.schemaColor[it.n.s]||'#5b6b7b'}">${escapeHtml(it.a)}</span>`;
/* выбор поля из таблиц запроса */
function qbFieldPick(anchor,cb,title,flt){const D=QB.D,E=escapeHtml;if(!D||!D.list.length)return toast('Сначала добавьте таблицу','err');
  const body=q=>{const tk=normS(q).split(/\s+/).filter(Boolean);let h='';
    for(const it of D.list){let rows='';for(const c of it.n.cols){if(flt&&!flt(c,it))continue;const d=qbDesc(it.n,c);if(tk.length&&!tk.every(t=>normS(it.a+'.'+c.n+' '+it.n.t+' '+d).includes(t)))continue;
        rows+=`<div class="qfp" data-t="${it.t.id}" data-c="${E(c.n)}" data-tt="${it.n.i}" data-tc="${E(c.n)}"><span class="dt" style="background:${typeColor(c.y)}"></span><b>${hlHtml(c.n,tk)}</b><em>${E(eFmt(c))}${c.pk?' · PK':c.fk?' · FK':''}</em><i>${hlHtml(d,tk)}</i></div>`}
      if(rows)h+=`<div class="qfpT">${qbAlChip(it)} ${E(it.n.key)}</div>`+rows}
    return h||'<div class="emptyNote">ничего не найдено</div>'};
  qbPopShow(anchor,`<div class="cap">${E(title||'Выберите поле')}</div><input type="text" id="qbFpQ" placeholder="поиск: имя поля или описание" autocomplete="off"><div id="qbFpL">${body('')}</div>`,400);qbPopCb=cb;
  $('#qbFpQ').addEventListener('input',e=>{$('#qbFpL').innerHTML=body(e.target.value)});
  $('#qbFpQ').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();const f=$('#qbFpL .qfp');if(f)f.click()}})}
/* выбор связанной таблицы: для JOIN (cb нет) или для подзапроса (cb есть) */
function qbRelList(fromId){const D=QB.D,out=[];for(const it of (fromId!=null?[D.byId.get(fromId)]:D.list)){if(!it)continue;
    for(const x of S.adj[it.n.i]||[]){const t=S.nodes[x.o];if(!t||x.o===it.n.i||S.hiddenNodes.has(t.key))continue;for(const o of qbJoinOpts(it.n.i,t.i))out.push({it,t,o})}
    for(const o of qbJoinOpts(it.n.i,it.n.i))out.push({it,t:it.n,o,self:true})}
  return out}
function qbJoinMenu(anchor,fromId,cb,title){const D=QB.D,E=escapeHtml,rel=qbRelList(fromId);QBU.rel=rel;
  const body=q=>{const tk=normS(q).split(/\s+/).filter(Boolean);let h='',last=null,n=0;
    rel.forEach((r,k)=>{if(tk.length&&!tk.every(t=>hayOf(r.t,'nd').includes(t)))return;if(n++>=120)return;
      if(last!==r.it){last=r.it;h+=`<div class="qfpT">${qbAlChip(r.it)} ${E(r.it.n.t)} → связанные таблицы</div>`}
      const has=!cb&&QB.tabs.some(t=>t.from===r.it.t.id&&t.i===r.t.i&&t.fk===r.o.id),d=descOf(r.t);
      h+=`<div class="qfp qjm" data-rel="${k}" data-tt="${r.t.i}"><span class="ar">${r.self?'↺':r.o.dir==='up'?'→':'←'}</span><b>${hlHtml(r.t.key,tk)}</b><em>${E(r.o.pairs.map(p=>p[0]+' = '+p[1]).join(', '))}${r.o.virt?' · догадка':''}${has?' · уже в запросе':''}</em><i>${d?hlHtml(d,tk):(r.o.dir==='up'?'справочник / родитель':'дочерние записи')+' · '+compact(r.t.rows)+' стр'}</i></div>`});
    if(!cb&&tk.length){const seen=new Set(rel.map(r=>r.t.i)),oth=qbAcSearch(q).filter(t=>!seen.has(t.i));
      if(oth.length)h+='<div class="qfpT">Другие таблицы базы</div>'+oth.map(t=>`<div class="qfp qjm" data-o="${t.i}" data-tt="${t.i}"><span class="ar">＋</span><b>${hlHtml(t.key,tk)}</b><em>${compact(t.rows)} стр</em><i>${hlHtml(descOf(t)||'соединение подберётся по связям или задаётся вручную',tk)}</i></div>`).join('')}
    return h||`<div class="emptyNote">${tk.length?'Ничего не найдено':'У таблиц запроса нет связей (FK). Введите имя любой таблицы — соединение можно задать вручную.'}</div>`};
  qbPopShow(anchor,`<div class="cap">${E(title||'Соединить с таблицей')}</div><input type="text" id="qbFpQ" placeholder="${cb?'поиск среди связанных таблиц':'связанные таблицы или любая таблица базы'}" autocomplete="off"><div id="qbFpL">${body('')}</div>${cb?'':'<div class="m2" style="padding:6px 2px 0">→ таблица, на которую ссылаются (справочник) · ← таблица, которая ссылается (детали)</div>'}`,460);qbPopCb=cb||null;
  $('#qbFpQ').addEventListener('input',e=>{$('#qbFpL').innerHTML=body(e.target.value)});
  $('#qbFpQ').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();const f=$('#qbFpL .qfp');if(f)f.click()}})}
function qbJoinAdd(fromId,ti,o){const f=qbTab(fromId);if(!f)return;const t=qbNewTab(ti,fromId,o.id,qbEffLeft(f)?'LEFT':qbDefType(f.i,ti,o));
  for(const c of qbDefCols(S.nodes[ti],false))qbPick(t.id,c,true);if(f.i===ti)for(const c of QB.cols)if(c.t===t.id&&!c.as)c.as=(o.dir==='up'?'parent_':'child_')+c.c;qbSave();qbRender()}
function qbJoinAny(i){
  if(!QB.tabs.length||qbBestPath([...new Set(QB.tabs.map(t=>t.i))],i)){qbAddTable(i,false,{again:true});return}
  const root=QB.tabs[0],A=S.nodes[root.i],B=S.nodes[i],pairs=[];
  for(const b of B.cols){const a=A.cols.find(a=>normS(a.n)===normS(b.n)&&typeCat(a.y)===typeCat(b.y));if(a&&/(id|code|key|guid|код)$/i.test(b.n)){pairs.push([a.n,b.n]);break}}
  const t=qbNewTab(i,root.id,'on','LEFT');t.on=pairs;for(const c of qbDefCols(B,false))qbPick(t.id,c,true);qbSave();qbRender();
  toast(pairs.length?'Связи в базе нет — соединение по совпадающему полю «'+pairs[0][1]+'». Проверьте условие в шаге 1':'Связи в базе нет — выберите поля соединения в шаге 1',pairs.length?'':'err')}
qbPopEl.addEventListener('click',e=>{const f=e.target.closest('.qfp'),b=e.target.closest('[data-a]');
  if(f&&f.dataset.rel!=null){const r=QBU.rel[+f.dataset.rel],cb=qbPopCb;qbPopHide();if(cb)cb(r);else qbJoinAdd(r.it.t.id,r.t.i,r.o);return}
  if(f&&f.dataset.o!=null){qbPopHide();qbJoinAny(+f.dataset.o);return}
  if(f&&f.dataset.t!=null){const cb=qbPopCb,t=+f.dataset.t,c=f.dataset.c;qbPopHide();if(cb)cb(t,c);return}
  if(f&&f.dataset.fn!=null){const tpl=f.dataset.fn;qbPopHide();qbInsExpr(tpl);return}
  if(!b)return;const a=b.dataset.a;
  if(a==='svadd'){const nm=$('#qbSvName').value.trim();if(!nm)return toast('Введите название запроса','err');if(!QB.tabs.length)return toast('Запрос пуст — сохранять нечего','err');
    QB.name=nm;qbSave();const L=qbSavedList().filter(x=>x.name!==nm);L.unshift({name:nm,ts:Date.now(),n:QB.tabs.length,st:qbState()});qbSavedPut(L);qbPopHide();qbRender();toast('Запрос «'+escapeHtml(nm)+'» сохранён','ok')}
  else if(a==='svdel'){e.stopPropagation();const k=+b.closest('[data-sv]').dataset.sv,L=qbSavedList();L.splice(k,1);qbSavedPut(L);qbSavedMenu($('#qbSaved'))}
  else if(a==='svload'){const x=qbSavedList()[+b.dataset.sv];if(!x)return;qbPopHide();qbSetState(x.st);QB.name=x.name;qbSave();qbRender();toast('Открыт запрос «'+escapeHtml(x.name)+'» · ↶ вернёт прежний','ok')}
  else if(a==='svnew'){qbPopHide();qbReset();qbSave();qbRender()}});
qbPopEl.addEventListener('change',e=>{const k=e.target.dataset.o;if(!k)return;if(k==='nobrk'){setBrk(!e.target.checked);return}
  QB.o[k]=e.target.type==='checkbox'?e.target.checked:e.target.value;qbSave();qbRender()});
function qbSetMenu(anchor){const o=QB.o,ck=(k,l,t)=>`<label title="${escapeHtml(t||'')}"><input type="checkbox" data-o="${k}"${o[k]?' checked':''}> ${l}</label>`;
  qbPopShow(anchor,`<div class="cap">Настройки запроса</div>
    <label style="cursor:default">Псевдонимы таблиц <select data-o="alias" style="margin-left:auto"><option value="short"${o.alias==='short'?' selected':''}>короткие (oi)</option><option value="t"${o.alias==='t'?' selected':''}>t0, t1…</option><option value="full"${o.alias==='full'?' selected':''}>имя таблицы</option></select></label>
    ${ck('cmt','Комментарии с описаниями полей','В SQL справа от каждого столбца — его описание')}${ck('sch','Писать схему (dbo.Таблица)')}
    <label title="Убрать квадратные скобки вокруг имён там, где без них можно"><input type="checkbox" data-o="nobrk"${SQLF.brk?'':' checked'}> Без квадратных скобок [ ]</label>
    ${ck('qn','Имена столбцов с псевдонимом таблицы (ord_OrderId)','Удобно, когда в разных таблицах есть одноимённые поля')}${ck('nolock','WITH (NOLOCK) — чтение без блокировок','Возможны «грязные» чтения; используйте только для отчётов')}
    <hr style="border:0;border-top:1px solid var(--line);margin:6px 0">${ck('sub','<b>Подзапросы и CTE</b>','Включает: фильтр «есть / нет связанных записей» (EXISTS), столбцы-подзапросы и внешний фильтр по итоговым столбцам')}
    <div class="m2" style="padding:0 6px 4px;white-space:normal">EXISTS-фильтры, столбцы-подзапросы, фильтр по итогам через WITH. Если выключить — такие элементы остаются в запросе, но в SQL не попадают.</div>`,350)}
function qbSavedMenu(anchor){const L=qbSavedList(),E=escapeHtml;
  qbPopShow(anchor,`<div class="cap">Сохранённые запросы</div><div style="display:flex;gap:6px;margin:4px 0 8px"><input type="text" id="qbSvName" placeholder="название текущего запроса" value="${E(QB.name||'')}" autocomplete="off" style="margin:0"><button class="miniBtn" data-a="svadd" style="white-space:nowrap">Сохранить</button></div>
    ${L.length?L.map((x,k)=>`<div class="qfp" data-a="svload" data-sv="${k}"><span class="ar">☰</span><b>${E(x.name)}</b><em>${x.n||0} табл · ${new Date(x.ts).toLocaleDateString('ru-RU')}</em><button class="qbIc" data-a="svdel" title="Удалить" style="margin-left:auto;grid-row:1/3;grid-column:3">✕</button></div>`).join(''):'<div class="emptyNote">Пока ничего не сохранено. Введите название и нажмите «Сохранить» — запрос останется в браузере для этой базы.</div>'}
    <div style="border-top:1px solid var(--line);margin-top:6px;padding-top:6px"><button class="miniBtn" data-a="svnew">＋ Новый пустой запрос</button></div>`,380);
  $('#qbSvName').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();qbPopEl.querySelector('[data-a=svadd]').click()}})}
function qbFnMenu(anchor){qbPopShow(anchor,'<div class="cap">Функции — вставятся в выражение</div>'+QB_FN.map(([g,L])=>`<div class="qfpT">${g}</div><div class="qfnG">${L.map(([l,t])=>`<span class="qfp qfn" data-fn="${escapeHtml(t)}" title="${escapeHtml(t.replace('$','…'))}">${l}</span>`).join('')}</div>`).join('')+'<div class="m2" style="padding:6px 2px 0;white-space:normal">Выделите часть выражения — функция обернёт её. Поля вставляются кнопкой «＋поле».</div>',420)}
function qbInsExpr(tpl){const inp=QBU.ins;if(!inp||!document.body.contains(inp))return;const a=QBU.insA!=null?QBU.insA:inp.value.length,b=QBU.insB!=null?QBU.insB:a,sel=inp.value.slice(a,b);let t=tpl,ci=t.indexOf('$');
  if(ci>=0){t=t.replace(/\$/g,sel);ci=sel?t.length:ci}else ci=t.length;inp.focus();inp.setRangeText(t,a,b,'end');inp.setSelectionRange(a+ci,a+ci);inp.dispatchEvent(new Event('input',{bubbles:true}))}
function qbInsArm(b){const inp=b.closest('.qc,.qbW').querySelector('input.qe');QBU.ins=inp;QBU.insA=inp.selectionStart;QBU.insB=inp.selectionEnd;return inp}
/* --- левая панель: таблицы запроса и их поля --- */
function qbRenderTabs(D){const E=escapeHtml,cfT=normS((QB.cf||'').trim()).split(/\s+/).filter(Boolean);let h='';
  if(!D.list.length){$('#qbTabs').innerHTML='<div class="emptyNote" style="padding:16px 12px">Здесь появятся таблицы запроса и их поля.<br><br>Начните с поля «＋ добавить таблицу» выше: поиск работает по имени и по описанию.</div>';return}
  for(const it of D.list){const n=it.n,t=it.t,lead=qbLead(n),d=descOf(n);let rows='',shown=0;
    const sel=new Set(QB.cols.filter(c=>c.t===t.id&&qbIsPlain(c)&&!c.agg).map(c=>c.c));
    if(t.open)for(const c of n.cols){const cd=qbDesc(n,c);if(cfT.length&&!cfT.every(x=>normS(c.n+' '+cd).includes(x)))continue;shown++;const on=sel.has(c.n);
      rows+=`<label class="qbC${on?' on':''}" data-tt="${n.i}" data-tc="${E(c.n)}"><input type="checkbox" data-a="pick" data-c="${E(c.n)}"${on?' checked':''}><span class="dt" style="background:${typeColor(c.y)}"></span><span class="cn">${hlHtml(c.n,cfT)}</span><span class="ty">${E(eFmt(c))}</span>${c.pk?'<span class="bdg pk">PK</span>':''}${c.fk?'<span class="bdg fk">FK</span>':''}${lead.s.has(c.n)&&!c.pk?'<span class="bdg ix" title="Есть индекс, начинающийся с этого поля">IX</span>':''}<span class="cd">${hlHtml(cd,cfT)}</span><button class="qbFm" data-a="fmenu" data-c="${E(c.n)}" title="Действия с полем: фильтр, сортировка, итог, функция">⋯</button></label>`}
    h+=`<div class="qbT" data-id="${t.id}"><div class="qbTh" style="border-left-color:${S.schemaColor[n.s]||'#5b6b7b'}"><button class="tg" data-a="tog" title="Свернуть / развернуть поля">${t.open?'▾':'▸'}</button>
      <div class="qbTn"><div class="l1"><input value="${E(it.a)}" data-a="alias" title="Псевдоним таблицы в запросе — можно изменить" spellcheck="false"><b data-a="goto" data-tt="${n.i}">${E(n.key)}</b></div><div class="l2">${E(d||'нет описания')} · ${compact(n.rows)} стр${sel.size?' · выбрано '+sel.size:''}</div></div>
      <div class="qbTa"><button data-a="join" title="Соединить с другой таблицей">⋈</button><button data-a="rm" title="Убрать таблицу из запроса">✕</button></div></div>
      ${t.open?`<div class="qbQs" title="Быстрый выбор полей в результат"><button data-a="all">все</button>·<button data-a="none">ничего</button>·<button data-a="pk">ключи</button>·<button data-a="def">основные</button><span style="margin-left:auto">${cfT.length?shown+' из ':''}${n.cols.length} полей</span></div>${rows||'<div class="emptyNote">нет полей по фильтру</div>'}`:''}</div>`}
  $('#qbTabs').innerHTML=h}
/* --- центр: шаги запроса --- */
const qbColOpts=(n,sel)=>n.cols.map(c=>`<option value="${escapeHtml(c.n)}"${c.n===sel?' selected':''}>${escapeHtml(c.n)}</option>`).join('');
function qbFieldOpts(D,t,c){return D.list.map(it=>`<optgroup label="${escapeHtml(it.a+' · '+it.n.t)}">${it.n.cols.map(x=>`<option value="${it.t.id}|${escapeHtml(x.n)}"${it.t.id===t&&x.n===c?' selected':''}>${escapeHtml(it.a+'.'+x.n)}</option>`).join('')}</optgroup>`).join('')}
function qbCondCtl(w,col,pf){const E=escapeHtml,ops=qbOpsFor(col).slice();if(!ops.some(o=>o[0]===w.op))ops.unshift(QB_OPS.find(o=>o[0]===w.op)||[w.op,w.op]);
  let h=`<select data-a="${pf}op" class="co">${ops.map(([v,l])=>`<option value="${E(v)}"${v===w.op?' selected':''}>${l}</option>`).join('')}</select>`;
  const v=E(w.v||''),cat=typeCat(col.y);
  if(['IS NULL','IS NOT NULL','EMPTY'].includes(w.op))return h;
  if(w.op==='PRESET')return h+`<select data-a="${pf}v" class="v">${QB_PRE.map(([k,l])=>`<option value="${k}"${(w.v||'today')===k?' selected':''}>${l}</option>`).join('')}</select>`;
  if((col.y||'').toLowerCase()==='bit')return h+`<select data-a="${pf}v" class="v${w.v?'':' bad'}"><option value="">—</option><option value="1"${w.v==='1'?' selected':''}>да (1)</option><option value="0"${w.v==='0'?' selected':''}>нет (0)</option></select>`;
  const ph=w.op==='IN'||w.op==='NOT IN'?'значения через запятую — можно вставить столбец из Excel':cat==='dt'?'2026-01-31, @дата или GETDATE()':cat==='str'?'текст — кавычки не нужны':'значение, @параметр или поле (ord.Id)';
  h+=`<input class="v${v.trim()?'':' bad'}" data-a="${pf}v" value="${v}" placeholder="${ph}"${cat==='dt'?' list="qbDLdt"':''} spellcheck="false">`;
  if(w.op==='BETWEEN')h+=`<span class="m2">и</span><input class="v${(w.v2||'').trim()?'':' bad'}" data-a="${pf}v2" value="${E(w.v2||'')}" placeholder="до"${cat==='dt'?' list="qbDLdt"':''} spellcheck="false">`;
  return h}
function qbSubRows(n,list,pf){return (list||[]).map((w,i)=>{const col=qbCol(n,w.c)||n.cols[0];return `<div class="qbW" data-i="${i}"><span class="qwC">и</span><select class="cv" data-a="${pf}c">${qbColOpts(n,w.c)}</select>${qbCondCtl(w,col,pf)}<button class="qbIc" data-a="${pf}del" title="Удалить условие">✕</button></div>`}).join('')}
function qbWRow(w,p,D,k,conn){const E=escapeHtml,lead=`<span class="qwC">${k?(conn==='OR'?'или':'и'):''}</span>`;
  if(w.g)return `<div class="qg" data-p="${p}">${lead}<div class="qgB"><div class="qgH"><span class="m2">Группа:</span><select data-a="gconn"><option value="AND"${w.g==='AND'?' selected':''}>все условия сразу (И)</option><option value="OR"${w.g==='OR'?' selected':''}>любое из условий (ИЛИ)</option></select><button class="miniBtn" data-a="wadd">＋ условие</button><button class="qbIc" data-a="wdel" title="Удалить группу" style="margin-left:auto">✕</button></div>${w.items.map((x,i)=>qbWRow(x,p+'.'+i,D,i,w.g)).join('')||'<div class="emptyNote" style="padding:4px 8px">пустая группа</div>'}</div></div>`;
  if(w.x!=null){const m=w.x.trim()?qbExprCheck(w.x,D):'';return `<div class="qbW" data-p="${p}">${lead}<span class="fx" title="Своё условие на SQL">SQL</span><input class="v qe" data-a="wx" value="${E(qbExprShow(w.x,D))}" placeholder="например: YEAR(ord.OrderDate) = 2025" spellcheck="false"><button class="qbIc" data-a="xfield" title="Вставить поле">＋поле</button><button class="qbIc" data-a="xfn" title="Вставить функцию">ƒ</button><button class="qbIc" data-a="wdel" title="Удалить условие">✕</button><div class="qcMsg">${E(m)}</div></div>`}
  if(w.ex){const n=S.nodeByKey.get(w.ex.key),f=D.byId.get(w.ex.from);if(!n||!f)return '';const off=!QB.o.sub;
    return `<div class="qx${off?' off':''}" data-p="${p}"><div class="qbW">${lead}<select data-a="exnot"><option value="0"${w.ex.not?'':' selected'}>есть</option><option value="1"${w.ex.not?' selected':''}>нет</option></select><span>записи в</span><b class="tn" data-tt="${n.i}">${E(n.key)}</b><span class="m2">где ${E(w.ex.pairs.map(q=>q[1]+' = '+f.a+'.'+q[0]).join(' и '))}</span><button class="miniBtn" data-a="exadd">＋ условие</button><button class="qbIc" data-a="wdel" title="Удалить" style="margin-left:auto">✕</button></div>${qbSubRows(n,w.ex.w,'ex')}${off?'<div class="qcMsg">подзапросы выключены в настройках — условие не попадает в SQL</div>':''}</div>`}
  const it=D.byId.get(w.t),col=it&&qbCol(it.n,w.c);if(!col)return '';
  return `<div class="qbW" data-p="${p}">${lead}<select class="cv" data-a="wcol" title="${E(qbDesc(it.n,col))}">${qbFieldOpts(D,w.t,w.c)}</select>${qbCondCtl(w,col,'w')}<button class="qbIc" data-a="wdel" title="Удалить условие">✕</button></div>`}
function qbStep(key,num,title,sum,body){const c=QBU.col.has(key);return `<div class="qs${c?' cl':''}" data-s="${key}"><div class="qsH" data-a="stog" title="Свернуть / развернуть шаг"><span class="qsN">${num}</span><b>${title}</b><span class="qsSum">${sum||''}</span><span class="qsCh">${c?'▸':'▾'}</span></div>${c?'':`<div class="qsB">${body}</div>`}</div>`}
function qbColLabel(c,D){return qbIsStar(c)?'COUNT(*)':c.sq?qbOutName(c,D):c.e!=null?(c.as||clip(qbExprShow(c.e,D),40)||'выражение'):(c.agg?c.agg+'(':'')+D.byId.get(c.t).a+'.'+c.c+(c.agg?')':'')}
function qbRenderMid(D){const E=escapeHtml,o=QB.o,M=$('#qbMidScr');
  if(!D.list.length){const top=(S.stars&&S.stars.size?S.nodes.filter(n=>S.stars.has(n.key)).slice(0,10):(S.rankArr||[]).slice(0,10).map(i=>S.nodes[i])),sv=qbSavedList().slice(0,6);
    M.innerHTML=`<div class="qEmpty"><h3>Соберите запрос по шагам</h3><p>Конструктор ведёт сверху вниз: таблицы и соединения → столбцы → фильтры → итоги → сортировка. SQL справа обновляется сразу.</p>
      <div class="qE"><span class="qsN">1</span><div><b>Выберите главную таблицу</b><div class="m2">поиск по имени или описанию — в поле «＋ добавить таблицу» слева</div><div class="pchips" style="padding:6px 0 0">${top.map(n=>`<span class="pchip" data-a="eadd" data-i="${n.i}" data-tt="${n.i}">${E(n.t)}</span>`).join('')}</div></div></div>
      <div class="qE"><span class="qsN">2</span><div><b>Или соберите запрос по пути между двумя таблицами</b><div class="m2">конструктор сам добавит промежуточные таблицы и соединения</div><button class="miniBtn" data-a="epath" style="margin-top:6px">⇢ Путь A → B</button></div></div>
      ${sv.length?`<div class="qE"><span class="qsN">3</span><div><b>Или откройте сохранённый запрос</b><div class="pchips" style="padding:6px 0 0">${sv.map((x,k)=>`<span class="pchip" data-a="esv" data-sv="${k}">☰ ${E(x.name)}</span>`).join('')}</div></div></div>`:''}</div>`;return}
  const sel=qbSel(D),hasAgg=sel.some(qbIsAgg),root=D.list[0];let h='';
  /* 1. соединения */
  let b=`<div class="qj root"><span class="qjK">FROM</span>${qbAlChip(root)}<b class="tn" data-tt="${root.n.i}">${E(root.n.key)}</b><span class="m2">главная таблица · ${compact(root.n.rows)} стр</span></div>`;
  for(const it of D.list.slice(1)){const j=it.j,t=it.t,opt=j.opt,pairs=opt?opt.pairs:[],f=j.from;let warn='';
    if(!pairs.length)warn='не задано условие — получится перемножение строк (CROSS JOIN). Нажмите «＋ поле»';
    else{for(const p of pairs){const ca=qbCol(f.n,p[0]),cb=qbCol(it.n,p[1]),ti=ca&&cb&&qbTypeIssue(ca,cb);if(ti&&ti[0]!=='info'){warn='типы полей различаются: '+ca.y+' ↔ '+cb.y;break}}
      if(!warn&&opt.virt&&!opt.manual)warn='связь предполагаемая — внешнего ключа в базе нет';else if(!warn&&it.card==='1:N')warn='к одной строке «'+f.n.t+'» может подойти много строк — результат размножится'}
    const others=D.list.filter(x=>x!==it&&!(function sub(y){return y.t.from===t.id||(y.t.from!=null&&sub(D.byId.get(y.t.from)))})(x));
    b+=`<div class="qj" data-id="${t.id}"><div class="qj1"><select data-a="jtype" title="${E(QB_JTT[j.type]||'')}">${Object.keys(QB_JT).map(k=>`<option value="${k}"${j.type===k?' selected':''}>${QB_JT[k]}</option>`).join('')}</select>${qbAlChip(it)}<b class="tn" data-tt="${it.n.i}">${E(it.n.key)}</b>${it.card?`<span class="card${it.card==='1:N'?' m':''}" title="${it.card==='1:N'?'один ко многим: строки размножаются':it.card==='N:1'?'многие к одному: строк не прибавится':'один к одному'}">${it.card}</span>`:''}<span class="sp"></span><button class="qbIc" data-a="jroot" title="Сделать эту таблицу главной (FROM)">FROM</button><button class="qbIc" data-a="rm" title="Убрать соединение">✕</button></div>
      <div class="qj2"><span class="qjK">ON</span>${pairs.map((p,k)=>`<span class="qjp" data-pi="${k}">${k?'<i>и</i>':''}<select data-a="jl" title="поле таблицы «${E(f.n.t)}»">${qbColOpts(f.n,p[0])}</select><em>=</em><select data-a="jr" title="поле таблицы «${E(it.n.t)}»">${qbColOpts(it.n,p[1])}</select>${pairs.length>1?'<button class="qbIc" data-a="jpdel" title="Убрать пару полей">✕</button>':''}</span>`).join('')}<button class="miniBtn" data-a="jpadd" title="Добавить ещё одну пару полей в условие">＋ поле</button></div>
      ${others.length>1||j.opts.length>1||warn?`<div class="qj3">${others.length>1?`<span class="m2">присоединяется к</span><select data-a="jfrom" title="К какой таблице запроса присоединяется «${E(it.n.t)}»">${others.map(x=>`<option value="${x.t.id}"${x===f?' selected':''}>${E(x.a+' · '+x.n.t)}</option>`).join('')}</select>`:''}${j.opts.length>1?`<span class="m2">связь</span><select data-a="jfk" title="Между таблицами несколько связей — выберите нужную">${j.opts.map(x=>`<option value="${E(x.id)}"${x===opt?' selected':''}>${x.manual?'вручную':E(x.name)+' ('+E(x.pairs.map(p=>p[0]).join(', '))+')'+(x.virt?' · догадка':'')}</option>`).join('')}</select>`:''}${warn?`<span class="qjW">⚠ ${E(warn)}</span>`:''}</div>`:''}</div>`}
  b+=`<div class="qsA"><button class="miniBtn acc" data-a="jadd">＋ Соединить с таблицей</button><span class="m2">покажет таблицы, связанные с уже выбранными</span></div>`;
  h+=qbStep('join',1,'Таблицы и соединения',D.list.length===1?E(root.n.t):D.list.length+' таблицы · '+(D.list.length-1)+' JOIN',b);
  /* 2. столбцы */
  b='';
  QB.cols.forEach((c,k)=>{const inSel=sel.includes(c);if(!inSel&&!(c.e!=null||c.sq))return;
    const oi=qbIsPlain(c)?QB.order.findIndex(x=>x.col==null&&x.t===c.t&&x.c===c.c):QB.order.findIndex(x=>x.col===c.id),od=oi>=0?QB.order[oi]:null;
    const sortB=`<button class="qbIc${od?' on':''}" data-a="sort" title="Сортировка: по возрастанию → по убыванию → нет">${od?(od.d==='DESC'?'▼':'▲')+(oi+1):'↕'}</button>`;
    const aggSel=qbIsStar(c)||c.sq?'<span class="m2 qcA">итог</span>':c.e!=null&&qbExprKind(c.e)?`<span class="m2 qcA">${qbExprKind(c.e)==='agg'?'итог в выражении':'оконная функция'}</span>`:`<select data-a="agg" class="qcA${c.agg?' on':''}" title="Итоговая функция: при выборе запрос группируется по остальным столбцам">${QB_AGGL.map(([v,l])=>`<option value="${v}"${(c.agg||'')===v?' selected':''}>${l}</option>`).join('')}</select>`;
    let main,sub='',ext='';
    if(qbIsStar(c)){main='<span class="fx">Σ</span><b class="cn">COUNT(*)</b>';sub='число строк'+(hasAgg&&sel.some(x=>!qbIsAgg(x))?' в каждой группе':'')}
    else if(c.sq){const n=S.nodeByKey.get(c.sq.key),f=D.byId.get(c.sq.from),off=!QB.o.sub;if(!n||!f)return;
      main=`<span class="fx">( )</span><span class="qcT">подзапрос по <b class="tn" data-tt="${n.i}">${E(n.t)}</b></span>`;
      ext=`<div class="qbW" style="margin-top:0"><select data-a="sqfn">${[['COUNT','количество записей'],['SUM','сумма'],['AVG','среднее'],['MIN','минимум'],['MAX','максимум'],['COUNT DISTINCT','уникальных значений'],['TOP1','последнее значение']].map(([v,l])=>`<option value="${v}"${(c.sq.fn||'COUNT')===v?' selected':''}>${l}</option>`).join('')}</select>${(c.sq.fn||'COUNT')!=='COUNT'?`<span class="m2">поля</span><select data-a="sqc" class="cv"><option value="">— поле —</option>${qbColOpts(n,c.sq.c)}</select>`:''}<span class="m2">где ${E(c.sq.pairs.map(q=>q[1]+' = '+f.a+'.'+q[0]).join(' и '))}</span><button class="miniBtn" data-a="sqadd">＋ условие</button></div>${qbSubRows(n,c.sq.w,'sqw')}`;
      sub=off?'<span class="qcMsg" style="display:inline">подзапросы выключены в настройках — столбца нет в SQL</span>':''}
    else if(c.e!=null){const m=c.e.trim()?qbExprCheck(c.e,D):'';main='<span class="fx">ƒ</span><span class="qcT">вычисляемый столбец</span>';
      ext=`<div class="qbW" style="margin-top:0"><input class="v qe" data-a="expr" value="${E(qbExprShow(c.e,D))}" placeholder="например: ord.Total * 1.12   или   YEAR(ord.OrderDate)" spellcheck="false"><button class="qbIc" data-a="xfield" title="Вставить поле из таблиц запроса">＋поле</button><button class="qbIc" data-a="xfn" title="Вставить функцию: дата, строка, число, CASE…">ƒ функции</button></div>`;
      sub=`<span class="qcMsg" style="display:inline">${E(m)}</span>`}
    else{const it=D.byId.get(c.t),col=qbCol(it.n,c.c),d=col?qbDesc(it.n,col):'';main=`${qbAlChip(it)}<b class="cn" data-tt="${it.n.i}" data-tc="${E(c.c)}">${E(c.c)}</b>`;sub=`<span class="tb">${E(it.n.t)}</span> <span style="color:${typeColor(col.y)}">${E(eFmt(col))}</span> <i>${E(d||'')}</i>`}
    b+=`<div class="qc${c.e!=null||c.sq?' wide':''}${hasAgg&&!qbIsAgg(c)?' grp':''}" data-k="${k}"><span class="grip" draggable="true" title="Перетащите, чтобы изменить порядок">⋮⋮</span><div class="qcM">${main}</div><input class="qcAs" data-a="as" value="${E(c.as||'')}" placeholder="AS ${E(qbOutName(c,D)||(qbIsPlain(c)?c.c:'имя'))}" title="Имя столбца в результате" spellcheck="false">${aggSel}${sortB}<button class="qbIc" data-a="cmenu" title="Ещё действия">⋯</button><button class="qbIc" data-a="del" title="Убрать столбец">✕</button>${ext?`<div class="qcX">${ext}</div>`:''}${sub?`<div class="qcS">${sub}</div>`:''}</div>`});
  b=(b||'<div class="emptyNote">Столбцы не выбраны — запрос вернёт все поля (SELECT *). Отметьте поля слева или нажмите «＋ поле».</div>')+
    `<div class="qsA"><button class="miniBtn" data-a="cfield">＋ Поле</button><button class="miniBtn" data-a="cexpr" title="Выражение с функциями: расчёт, дата, CASE…">＋ Вычисляемый столбец</button><button class="miniBtn" data-a="cnt" title="Количество строк">＋ COUNT(*)</button>${o.sub?'<button class="miniBtn" data-a="csq" title="Значение из связанной таблицы без соединения: количество, сумма, последнее значение">＋ Столбец-подзапрос</button>':''}${QB.cols.length?'<button class="miniBtn warn" data-a="clr" style="margin-left:auto">снять все</button>':''}</div>`;
  h+=qbStep('cols',2,'Столбцы результата',sel.length?sel.length+' '+(sel.length%10===1&&sel.length!==11?'столбец':'столб.'):'все поля (*)',b);
  /* 3. фильтры */
  const nW=qbLeaves().length+JSON.stringify(QB.where).split('"x":').length-1+JSON.stringify(QB.where).split('"ex":').length-1;
  b=(QB.where.length>1?`<div class="qwR"><span class="m2">Строка попадает в результат, если выполняются</span><span class="seg"><button data-a="rconn" data-v="AND" class="${o.wg==='AND'?'on':''}">все условия</button><button data-a="rconn" data-v="OR" class="${o.wg==='OR'?'on':''}">любое из условий</button></span></div>`:'')+
    QB.where.map((w,k)=>qbWRow(w,String(k),D,k,o.wg)).join('')+(QB.where.length?'':'<div class="emptyNote">Условий нет — вернутся все строки.</div>')+
    `<div class="qsA"><button class="miniBtn acc" data-a="wadd">＋ Условие</button><button class="miniBtn" data-a="gadd" title="Скобки: несколько условий, объединённых через И / ИЛИ">＋ Группа ( … )</button><button class="miniBtn" data-a="wxadd" title="Произвольное условие на SQL с функциями">＋ Условие на SQL</button>${o.sub?'<button class="miniBtn" data-a="exnew" title="Оставить строки, у которых есть (или нет) записи в связанной таблице">＋ Есть / нет связанных записей</button>':''}</div>`;
  h+=qbStep('where',3,'Фильтры строк <small>WHERE</small>',nW?nW+' услов.':'нет',b);
  /* 4. группировка и итоги */
  const grp=sel.filter(c=>!qbIsAgg(c)&&!c.sq&&!(c.e!=null&&qbExprKind(c.e)==='win')),aggs=sel.filter(qbIsAgg);
  if(hasAgg){b=`<div class="qgr"><span class="qjK">Группы</span><div class="pchips" style="padding:0">${grp.map(c=>`<span class="pchip">${E(qbColLabel(c,D))}<span class="px" data-a="cgone" data-id="${c.id}" title="Убрать из запроса">✕</span></span>`).join('')||'<span class="m2">нет — один итог по всем строкам</span>'}<span class="pchip add" data-a="gfield">＋ поле</span></div></div>
      <div class="qgr"><span class="qjK">Итоги</span><div class="pchips" style="padding:0">${aggs.map(c=>`<span class="pchip on">${E(qbColLabel(c,D))}<span class="px" data-a="cgone" data-id="${c.id}" title="Убрать итог">✕</span></span>`).join('')}<span class="pchip add" data-a="gagg">＋ итог</span></div></div>
      <div class="m2" style="margin:2px 0 8px">Строки сворачиваются: одна строка на каждое сочетание значений «Групп», по ней считаются «Итоги».</div>
      ${QB.having.map((x,k)=>{const c=aggs.find(a=>a.id===x.col)||aggs[0];return `<div class="qbW" data-h="${k}"><span class="qwC">${k?(o.hg==='OR'?'или':'и'):''}</span><select class="cv" data-a="hcol">${aggs.map(a=>`<option value="${a.id}"${a===c?' selected':''}>${E(qbColLabel(a,D))}</option>`).join('')}</select>${qbCondCtl(x,{y:'decimal'},'h')}<button class="qbIc" data-a="hdel" title="Удалить условие">✕</button></div>`}).join('')}
      <div class="qsA"><button class="miniBtn" data-a="hadd" title="Оставить только группы, где итог удовлетворяет условию (HAVING)">＋ Условие на итог</button>${QB.having.length>1?`<span class="seg"><button data-a="hconn" data-v="AND" class="${o.hg==='AND'?'on':''}">все</button><button data-a="hconn" data-v="OR" class="${o.hg==='OR'?'on':''}">любое</button></span>`:''}<button class="miniBtn warn" data-a="gclr" style="margin-left:auto" title="Убрать все итоги и вернуться к обычным строкам">убрать итоги</button></div>`}
  else b=`<div class="emptyNote" style="padding:2px 0 8px">Итогов нет — запрос возвращает строки как есть. Добавьте итог, и строки свернутся по остальным столбцам.</div>
      <div class="qsA"><button class="miniBtn" data-a="gagg">＋ Итог (сумма, количество…)</button></div>
      <div class="qsA" style="margin-top:8px"><span class="m2">Готовые сценарии:</span><button class="miniBtn" data-a="sc" data-v="cnt" title="Сколько строк приходится на каждое значение поля">Посчитать строки по…</button><button class="miniBtn" data-a="sc" data-v="dup" title="Значения поля, которые встречаются больше одного раза">Найти дубли по…</button><button class="miniBtn" data-a="sc" data-v="last" title="Самая свежая запись в каждой группе (ROW_NUMBER)">Последняя запись по…</button></div>`;
  h+=qbStep('group',4,'Группировка и итоги <small>GROUP BY · HAVING</small>',hasAgg?(grp.length?'по '+grp.length+' столб.':'общий итог')+' · итогов '+aggs.length+(QB.having.length?' · HAVING':''):'нет',b);
  /* 5. сортировка */
  b=`<div class="pchips" style="padding:0">${QB.order.map((x,k)=>{let lab;if(x.col!=null){const c=sel.find(s=>s.id===x.col);if(!c)return '';lab=qbColLabel(c,D)}else{const it=D.byId.get(x.t);if(!it)return '';lab=it.a+'.'+x.c}
      return `<span class="pchip" data-ok="${k}" data-a="odir" draggable="true" title="Клик — сменить направление; перетащите — изменить порядок"><b style="color:var(--acc)">${k+1}</b> ${E(lab)} ${x.d==='DESC'?'▼ убыв.':'▲ возр.'}<span class="px" data-a="odel">✕</span></span>`}).join('')}<span class="pchip add" data-a="oadd">＋ поле</span></div>${QB.order.length?'':'<div class="m2" style="margin-top:6px">Порядок строк не задан. Нажмите «＋ поле» или ↕ у столбца результата.</div>'}`;
  h+=qbStep('order',5,'Сортировка <small>ORDER BY</small>',QB.order.length?QB.order.length+' пол.':'нет',b);
  /* 6. ограничение и внешний запрос */
  b=`<div class="qsA"><span>Вернуть не больше</span><input type="number" min="0" step="10" data-o="top" value="${o.top||0}" class="qtop"><span>строк</span>${[10,100,1000].map(v=>`<span class="pchip${o.top===v?' on':''}" data-a="top" data-v="${v}">${v}</span>`).join('')}<span class="pchip${o.top>0?'':' on'}" data-a="top" data-v="0">все строки</span></div>
    <label class="qck" title="Убрать полностью одинаковые строки результата"><input type="checkbox" data-o="distinct"${o.distinct?' checked':''}> Только уникальные строки <small>DISTINCT</small></label>`;
  if(o.sub){const ow=QB.outer&&QB.outer.on,names=qbNames(sel,D,true);
    b+=`<label class="qck" title="Запрос оборачивается в WITH q AS (…), а условие применяется уже к его результату"><input type="checkbox" data-a="outer"${ow?' checked':''}> Фильтр по итоговым столбцам <small>внешний запрос</small></label><div class="m2" style="margin:-2px 0 6px 22px">для условий на вычисляемый столбец, итог или номер строки (ROW_NUMBER)</div>`;
    if(ow)b+=(QB.outer.w||[]).map((w,k)=>{const ki=names.findIndex(n=>n.name===w.name),c=ki>=0?sel[ki]:null,col=c&&qbIsPlain(c)&&!c.agg?qbCol(D.byId.get(c.t).n,c.c):{y:'?'};
        return `<div class="qbW" data-ow="${k}"><span class="qwC">${k?'и':''}</span><select class="cv" data-a="owname">${ki<0?`<option selected>${E(w.name)} — нет в результате</option>`:''}${names.map(n=>`<option value="${E(n.name)}"${n.name===w.name?' selected':''}>${E(n.name)}</option>`).join('')}</select>${qbCondCtl(w,col||{y:'?'},'o')}<button class="qbIc" data-a="owdel">✕</button></div>`}).join('')+
      `<div class="qsA"><button class="miniBtn" data-a="owadd">＋ Условие на результат</button><span class="m2">оформить как</span><select data-o="cte"><option value="1"${o.cte?' selected':''}>WITH … (CTE)</option><option value="0"${o.cte?'':' selected'}>подзапрос в FROM</option></select></div>`}
  h+=qbStep('limit',6,'Ограничение'+(o.sub?' и внешний запрос':''),(o.top>0?'TOP '+o.top:'все строки')+(o.distinct?' · DISTINCT':'')+(o.sub&&QB.outer&&QB.outer.on?' · внешний фильтр':''),b);
  const d0=new Date(),iso=x=>x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0');
  M.innerHTML=h+`<datalist id="qbDLdt"><option value="${iso(d0)}"><option value="${iso(new Date(d0.getFullYear(),d0.getMonth(),1))}"><option value="${d0.getFullYear()}-01-01"><option value="GETDATE()"><option value="CAST(GETDATE() AS date)"><option value="@ДатаС"><option value="@ДатаПо"></datalist>`}
function qbOut(){
  const D=QB.D;QB.sql=qbGen(D);$('#qbSql').innerHTML=qbHl(QB.sql,D);
  const A=qbAdvise(D);QB.fixes=[];
  if(D.list.length){const sel0=qbSel(D),agg0=sel0.some(qbIsAgg),grp0=sel0.filter(c=>!qbIsAgg(c)&&qbIsPlain(c));
    for(const c of sel0){if(c.sq&&agg0&&!c.sq.pairs.every(p=>grp0.some(g=>g.t===c.sq.from&&g.c===p[0])))A.push({sev:'err',t:'Столбец-подзапрос в запросе с итогами',x:'Подзапрос «'+escapeHtml(qbOutName(c,D))+'» связан с полем <code>'+escapeHtml(c.sq.pairs.map(p=>p[0]).join(', '))+'</code>, которого нет среди групп — SQL Server вернёт ошибку. Добавьте это поле в результат (оно станет группой) или уберите итоги.',fix:[{l:'Добавить поле в группы',f:()=>{for(const p of c.sq.pairs)qbPick(c.sq.from,p[0],true);qbSave();qbRender()}}]});
      if(c.e!=null&&c.e.trim()&&qbExprCheck(c.e,D))A.push({sev:'err',t:'Ошибка в вычисляемом столбце',x:escapeHtml(qbExprShow(c.e,D))+' — '+escapeHtml(qbExprCheck(c.e,D)),fix:[]});
      if(c.e!=null&&agg0&&qbExprKind(c.e)==='win')A.push({sev:'warn',t:'Оконная функция вместе с итогами',x:'Оконные функции считаются после группировки и могут ссылаться только на группы и итоги. Проверьте выражение <code>'+escapeHtml(clip(qbExprShow(c.e,D),60))+'</code> или вынесите итоги во внешний запрос.',fix:[]})}
    if(QB.o.sub&&QB.outer&&QB.outer.on&&sel0.some(c=>c.e!=null&&!c.as))A.push({sev:'info',t:'Дайте имена вычисляемым столбцам',x:'Во внешнем запросе столбцы без имени называются expr1, expr2… Задайте понятные имена в поле «AS».',fix:[]});
    if(D.list.slice(1).some(it=>!it.j.opt||!it.j.opt.pairs.length))A.push({sev:'err',t:'Соединение без условия',x:'У одной из таблиц не заданы поля соединения — получится перемножение строк (CROSS JOIN). Задайте пару полей в шаге 1.',fix:[]})}const ic={err:'✕',warn:'⚠',info:'ℹ',ok:'✓'},rank={err:0,warn:1,info:2,ok:3};A.sort((a,b)=>rank[a.sev]-rank[b.sev]);
  $('#qbAdv').innerHTML=D.list.length?A.map(a=>`<div class="adv ${a.sev}"><span class="ai">${ic[a.sev]}</span><div><b>${escapeHtml(a.t)}</b><p>${a.x}</p>${a.fix.length?`<div class="adf">${a.fix.map(f=>{QB.fixes.push(f.f);return `<button data-fix="${QB.fixes.length-1}">${escapeHtml(f.l)}</button>`}).join('')}</div>`:''}</div></div>`).join('')||'<div class="emptyNote">Замечаний нет.</div>':'';
  const ne=A.filter(a=>a.sev==='err').length,nw=A.filter(a=>a.sev==='warn').length,ni=A.length-ne-nw,est=qbEst(D),sel=qbSel(D);
  $('#qbStat').innerHTML=D.list.length?`<span class="st">таблиц ${D.list.length}</span><span class="st">JOIN ${D.list.length-1}</span><span class="st">столбцов ${sel.length||'*'}</span><span class="st${est>1e6&&!(QB.o.top>0)?' w':''}" title="Грубая оценка числа строк без учёта WHERE: строки главной таблицы × размножение на соединениях 1:N">≈ ${QB.o.top>0?fmtN(Math.min(est,QB.o.top)):compact(est)} строк</span>`:'<span class="st">запрос пуст</span>';
  $('#qbAdvHead').innerHTML=D.list.length?`<b>Советы</b>${ne?`<span class="st e">ошибок ${ne}</span>`:''}${nw?`<span class="st w">предупр. ${nw}</span>`:''}${ni?`<span class="st">подсказок ${ni}</span>`:''}${A.length?'':'<span class="st g">замечаний нет</span>'}<span style="margin-left:auto;white-space:nowrap">${A.length?(QBU.adv?'▾ свернуть':'▸ показать'):''}</span>`:'';
  $('#qbRight').classList.toggle('noAdv',!QBU.adv||!D.list.length||!A.length);$('#qbFmt').classList.toggle('on',!!QB.o.cmt)}
function qbRender(){
  if(!qbIsOpen())return;qbFixIdx();
  const ids=['#qbTabs','#qbMidScr','#qbSql','#qbAdv'],sc=ids.map(s=>$(s).scrollTop);
  QB.D=qbDerive();qbRenderTabs(QB.D);qbRenderMid(QB.D);qbOut();ids.forEach((s,i)=>$(s).scrollTop=sc[i]);
  for(const id of ['#qbCopy','#qbDl','#qbToEd','#qbGraph'])$(id).disabled=!QB.D.list.length;
  $('#qbName').textContent=QB.name?'«'+QB.name+'»':'';qbHistUI()}
function qbOpen(){
  if(!S.nodes.length)return toast('Сначала загрузите JSON','err');
  if(QB.key!==qbKey())qbLoad();
  QB.cf=$('#qbCF').value;$('#qbDlg').classList.add('on');qbRender();
  if(!QB.tabs.length)setTimeout(()=>$('#qbAdd').focus(),30)}
function qbClose(){$('#qbDlg').classList.remove('on');qbAcHide();qbPopHide();$('#qbPathPop').classList.remove('on');hideCtx();richTipHide();S.needDraw=true}

