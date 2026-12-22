/* --- советник по оптимизации --- */
function qbPreAgg(it){
  const j=it.j;if(!j||!j.opt)return '';
  const keys=j.opt.pairs.map(p=>p[1]),n=it.n;
  const num=QB.cols.filter(c=>c.t===it.t.id&&c.c!=='*').map(c=>qbCol(n,c.c)).filter(c=>c&&['int','dec','float'].includes(typeCat(c.y))&&!keys.includes(c.n)&&!c.pk&&c.y!=='bit');
  const al='agg_'+it.a;
  return `WITH ${al} AS (\n    SELECT ${keys.map(qbBq).join(', ')}, COUNT(*) AS cnt${num.map(c=>`, SUM(${qbBq(c.n)}) AS sum_${c.n.replace(/\W/g,'_')}`).join('')}\n    FROM ${qbTbl(n)}\n    GROUP BY ${keys.map(qbBq).join(', ')}\n)\n-- в основном запросе вместо JOIN ${it.n.t}:\n-- LEFT JOIN ${al}\n--     ON ${j.opt.pairs.map(p=>al+'.'+qbBq(p[1])+' = '+j.from.a+'.'+qbBq(p[0])).join(' AND ')}`}
function qbIdxSql(n,keys,incl){return `CREATE NONCLUSTERED INDEX ${qbBq('IX_'+n.t+'_'+keys.join('_'))}\n    ON ${qbBq(n.s)}.${qbBq(n.t)} (${keys.map(qbBq).join(', ')})`+(incl.length?`\n    INCLUDE (${incl.map(qbBq).join(', ')})`:'')+';'}
function qbTypeIssue(ca,cb){
  const a=(ca.y||'').toLowerCase(),b=(cb.y||'').toLowerCase();if(a===b)return null;
  const A=typeCat(a),B=typeCat(b),INT=new Set(['tinyint','smallint','int','bigint']);
  if(A!==B)return ['err',`разные категории типов (<code>${a}</code> ↔ <code>${b}</code>): SQL Server приведёт значения неявно — индекс на одной из сторон не сможет использоваться (scan), возможны ошибки конвертации`];
  if(A==='str'&&(/^n/.test(a)!==/^n/.test(b)))return ['warn',`<code>${a}</code> ↔ <code>${b}</code>: varchar приводится к nvarchar по приоритету типов — если столбец varchar, индекс по нему не используется (Seek превращается в Scan)`];
  if(INT.has(a)&&INT.has(b))return ['info',`<code>${a}</code> ↔ <code>${b}</code>: разные целочисленные типы — работает, но лучше согласовать типы ключа и внешнего ключа`];
  if(A==='dt'||A==='dec'||A==='float')return ['info',`<code>${a}</code> ↔ <code>${b}</code>: разные типы — возможно неявное преобразование`];
  return null}
function qbAdvise(D){
  const A=[],add=(sev,t,x,fix)=>A.push({sev,t,x,fix:fix||[]});
  const E=escapeHtml,items=D.list;if(!items.length)return A;
  const o=QB.o,selAll=qbSel(D),sel=selAll.filter(c=>c.e==null&&!c.sq),hasAgg=selAll.some(qbIsAgg);
  const hasIdx=!!(S.db.idx&&S.db.idx.length),leadC=new Map(),lead=n=>{let v=leadC.get(n.key);if(!v){v=qbLead(n);leadC.set(n.key,v)}return v};
  const cover=(n,names)=>{if(n.type==='V')return 'view';const L=lead(n);for(const cs of L.all)if(cs.length>=names.length&&names.every(x=>cs.slice(0,names.length).includes(x)))return 'full';return names.some(x=>L.s.has(x))?'part':'none'};
  const nm=it=>'<code>'+E(it.n.t)+'</code>',root=items[0];
  const conds=qbLeaves().map(w=>({w,c:qbCond(w,D),it:D.byId.get(w.t)})).filter(x=>x.c&&x.it);
  const inclFor=(it,keys)=>QB.cols.filter(c=>c.t===it.t.id&&c.c!=='*'&&!keys.includes(c.c)).map(c=>qbCol(it.n,c.c)).filter(c=>c&&!isLob(c)&&!c.pk).map(c=>c.n).slice(0,6);
  /* 1. SELECT * */
  if(!selAll.length)add('warn','SELECT * — выберите нужные столбцы','Без явного списка вернутся <b>все столбцы всех таблиц</b>: лишний трафик и I/O, нельзя использовать покрывающий индекс, появляются одноимённые столбцы, запрос ломается при изменении схемы.',
    [{l:'Выбрать ключи и описательные',f:()=>{for(const it of D.list)if(!QB.cols.some(c=>c.t===it.t.id))for(const c of qbDefCols(it.n,it.k===0))qbPick(it.t.id,c,true);qbSave();qbRender()}}]);
  /* 2. размер результата */
  const est=qbEst(D);
  if(!(o.top>0)&&!conds.length&&!hasAgg&&est>100000)add('warn','Нет ни фильтра, ни TOP — ≈ '+fmtN(est)+' строк','Запрос прочитает и вернёт всю таблицу'+(items.length>1?' с размножением JOIN-ами':'')+'. Для исследования данных ограничьте выборку, для отчёта — добавьте WHERE по индексированному столбцу.',[{l:'TOP 1000',f:()=>{QB.o.top=1000;qbSave();qbRender()}}]);
  else if(!(o.top>0)&&est>1e6&&!hasAgg)add('info','Большой результат: ≈ '+fmtN(est)+' строк','Даже с фильтром оценка по JOIN велика (произведение коэффициентов 1:N). Проверьте, что WHERE действительно сужает выборку.');
  /* 3. JOIN-ы */
  let idxProblems=0;
  for(const it of items.slice(1)){
    const j=it.j,f=j.from;
    if(!j.opt){add('err','Нет связи между '+f.n.t+' и '+it.n.t,'Для пары таблиц не найден ни один FK — сформирован <code>CROSS JOIN</code> (декартово произведение: каждая строка × каждая строка). Удалите таблицу или добавьте связь (Анализ → неявные связи).',[{l:'Убрать '+it.n.t,f:()=>qbRemove(it.t.id)}]);continue}
    if(j.opt.virt)add('warn','Предполагаемая связь '+f.n.t+' → '+it.n.t,'JOIN идёт по <b>догадке</b> (<code>'+E(j.opt.pairs.map(p=>p[0]+'='+p[1]).join(', '))+'</code>), FK в БД не объявлен: нет гарантии целостности, возможны «осиротевшие» значения и неверные соответствия. Проверьте на данных, например: <code>SELECT COUNT(*) …WHERE дочерний.ключ NOT IN (…)</code>.');
    const fkN=[...new Set(j.opts.map(x=>x.name))];
    if(fkN.length>1)add('info','Несколько связей '+f.n.t+' ↔ '+it.n.t,'Между таблицами объявлено '+fkN.length+' FK ('+fkN.map(x=>'<code>'+E(x)+'</code>').join(', ')+'). Сейчас выбрана <code>'+E(j.opt.name)+'</code> — убедитесь, что это нужная по смыслу; при необходимости добавьте таблицу ещё раз (самосоединение/второй JOIN).');
    for(const p of j.opt.pairs){const ca=qbCol(f.n,p[0]),cb=qbCol(it.n,p[1]);if(!ca||!cb)continue;const r=qbTypeIssue(ca,cb);if(r)add(r[0],'Типы столбцов в JOIN: '+f.n.t+'.'+p[0]+' ↔ '+it.n.t+'.'+p[1],r[1])}
    if(j.type==='RIGHT')add('info','RIGHT JOIN '+it.n.t,'RIGHT JOIN трудно читать: обычно его заменяют на LEFT JOIN, поменяв таблицы местами (сделайте «'+it.n.t+'» корнем кнопкой FROM и выберите LEFT).');
    if(j.type==='FULL')add('info','FULL JOIN '+it.n.t,'FULL OUTER JOIN дорогой (нельзя использовать nested loops) и редко нужен. Проверьте, что действительно нужны строки без пары с обеих сторон.');
    if(hasIdx&&it.n.type!=='V'&&(it.n.rows||0)>=5000){
      const bc=j.opt.pairs.map(p=>p[1]);
      if(cover(it.n,bc)==='none'){idxProblems++;const incl=inclFor(it,bc),sql=qbIdxSql(it.n,bc,incl);
        add((it.n.rows||0)>=100000?'warn':'info','Нет индекса для JOIN: '+it.n.t+'('+bc.join(', ')+')','Таблица '+nm(it)+' содержит ≈'+fmtN(it.n.rows)+' строк, а по <code>'+E(bc.join(', '))+'</code> нет ни одного индекса, где этот столбец был бы ведущим. Без него JOIN выполняется через Hash Join со сканированием всей таблицы (или Nested Loops + Scan на каждую строку). Индекс по столбцам внешнего ключа — первое, что стоит создать.<br><code>'+E(sql.replace(/\n\s*/g,' '))+'</code>',
          [{l:'Копировать CREATE INDEX',f:()=>copyTxt(sql)}])}}
  }
  /* 4. размножение строк: несколько 1:N от одной таблицы */
  const sib=new Map();for(const it of items.slice(1))if(it.card==='1:N'&&it.j.opt){const k=it.j.from.t.id;(sib.get(k)||sib.set(k,[]).get(k)).push(it)}
  for(const [k,arr] of sib)if(arr.length>=2){const p=D.byId.get(k);
    const nmA=x=>'<code>'+E(x.a)+'</code> ('+E(x.n.t)+')';
    add('err','Размножение строк: '+arr.map(a=>a.a+' ('+a.n.t+')').join(' × '),'К таблице '+nmA(p)+' присоединяются сразу <b>несколько таблиц-потомков (1:N)</b>: '+arr.map(nmA).join(', ')+'. Результат — произведение: для каждого '+E(p.n.t)+' строк станет «потомки₁ × потомки₂ × …». Суммы и счётчики будут завышены, объём результата взрывается. Решение: предагрегировать каждую ветку в CTE/подзапросе (по ключу связи) и присоединять уже по одной строке, либо выполнять отдельные запросы.',
      [{l:'Копировать шаблон предагрегации',f:()=>copyTxt(arr.map(qbPreAgg).join('\n\n'))}])}
  /* 5. агрегаты */
  const desc=(x,y)=>{let t=y;while(t&&t.t.from!=null){if(t.t.from===x.t.id)return true;t=D.byId.get(t.t.from)}return false};
  for(const c of sel){if(!c.agg||c.c==='*')continue;const it=D.byId.get(c.t),col=qbCol(it.n,c.c);if(!col)continue;
    if(['SUM','AVG'].includes(c.agg)&&!['int','dec','float'].includes(typeCat(col.y)))add('err',c.agg+'('+it.a+'.'+c.c+') над нечисловым типом','Столбец <code>'+E(c.c)+'</code> имеет тип <code>'+E(col.y)+'</code> — SQL Server вернёт ошибку конвертации. Используйте MIN/MAX/COUNT или приведите тип.');
    if(['SUM','AVG','COUNT'].includes(c.agg)){const bad=items.find(y=>y!==it&&y.card==='1:N'&&desc(it,y));
      if(bad)add('warn',c.agg+'('+it.a+'.'+c.c+') завышается JOIN-ом '+bad.n.t,'Строки '+nm(it)+' повторяются для каждой присоединённой строки '+nm(bad)+' (связь 1:N), поэтому <b>'+c.agg+'</b> по '+E(it.n.t)+'.'+E(c.c)+' считает одно значение многократно. Агрегируйте '+E(it.n.t)+' до JOIN-а (подзапрос / CTE) или используйте столбцы из «многих» таблиц.'+(c.agg==='COUNT'?' Для подсчёта уникальных строк подойдёт <code>COUNT DISTINCT</code>.':''),
        c.agg==='COUNT'?[{l:'Сменить на COUNT DISTINCT',f:()=>{c.agg='COUNT DISTINCT';qbSave();qbRender()}}]:[])}}
  /* 6. цепочка LEFT → INNER */
  for(const it of items.slice(1))if(it.t.type==='INNER'&&it.j.from.eff==='LEFT'&&it.j.opt)
    add('warn','INNER JOIN '+it.n.t+' после LEFT JOIN','Таблица-источник ('+E(it.j.from.n.t)+') присоединена через LEFT, а следующий JOIN — INNER: строки, где её нет, будут <b>отброшены</b>, и LEFT фактически превращается в INNER. Сделайте и этот JOIN LEFT (если нужны строки без пары) или осознанно оставьте INNER.',[{l:'Сделать LEFT',f:()=>{it.t.type='LEFT';qbSave();qbRender()}}]);
  /* 7. WHERE по правой стороне LEFT JOIN */
  const lw=new Map();for(const x of conds)if(x.it.eff==='LEFT'&&x.w.op!=='IS NULL'&&x.it.t.from!=null)(lw.get(x.it.t.id)||lw.set(x.it.t.id,[]).get(x.it.t.id)).push(x);
  for(const [id,arr] of lw){const it=D.byId.get(id);
    add('warn','Фильтр WHERE по '+it.n.t+' отменяет LEFT JOIN','Условие '+arr.map(x=>'<code>'+E(x.c)+'</code>').join(', ')+' относится к таблице, присоединённой через LEFT JOIN. Для строк без пары значение NULL → условие ложно → строка отбрасывается, то есть это эквивалент INNER JOIN. Если нужен LEFT — перенесите условие в ON; если нет — явно используйте INNER (оптимизатору проще).',
      [{l:'Сделать INNER',f:()=>{let t=it;while(t&&t.t.from!=null){if(t.t.type==='LEFT'||t.t.type==='FULL')t.t.type='INNER';t=D.byId.get(t.t.from)}qbSave();qbRender()}}])}
  /* 8. SARGability */
  for(const x of conds){const col=qbCol(x.it.n,x.w.c),v=(x.w.v||'').trim(),rows=x.it.n.rows||0,ref=x.it.n.t+'.'+x.w.c;
    if(x.w.op==='CONTAINS'||(x.w.op==='LIKE'&&/^[%_]/.test(v)))add(rows>=10000?'warn':'info','Ведущий символ «%» в LIKE: '+ref,'<code>LIKE \'%…\'</code> не может использовать индекс (Seek невозможен) — читается весь индекс/таблица'+(rows?' (≈'+fmtN(rows)+' строк)':'')+'. Если возможно, ищите по префиксу (<code>начинается с</code>), либо используйте полнотекстовый индекс.');
    if(col&&x.w.op==='='&&/^datetime|smalldatetime/i.test(col.y||'')&&/^\d{4}-\d{2}-\d{2}$/.test(v))add('info','Равенство даты у datetime-столбца: '+ref,'<code>'+E(x.c)+'</code> сравнит с полуночью и пропустит строки с временем. Используйте полуинтервал: <code>&gt;= \''+E(v)+'\' AND &lt; следующий день</code> (или BETWEEN через оператор в конструкторе) — это же корректно работает с индексом.');
    if((x.w.op==='IN'||x.w.op==='NOT IN')&&v.split(/[\n,;]+/).filter(s=>s.trim()).length>100)add('info','Длинный список IN ('+x.w.c+')','Список из >100 значений плохо кэшируется и усложняет план. Загрузите значения во временную таблицу / табличный параметр и сделайте JOIN.');
    if(hasIdx&&x.it.n.type!=='V'&&rows>=50000&&x.w.op!=='CONTAINS'&&!(x.w.op==='LIKE'&&/^[%_]/.test(v))&&x.w.op!=='IS NOT NULL'&&cover(x.it.n,[x.w.c])==='none'){
      const sql=qbIdxSql(x.it.n,[x.w.c],inclFor(x.it,[x.w.c]));
      add(rows>=500000?'warn':'info','Фильтр по неиндексированному столбцу: '+ref,'В таблице ≈'+fmtN(rows)+' строк, по <code>'+E(x.w.c)+'</code> нет индекса — условие <code>'+E(x.c)+'</code> выполнится сканированием всей таблицы. Если фильтр часто используется и достаточно избирателен, создайте индекс (в INCLUDE добавлены выбранные столбцы — покрывающий индекс).<br><code>'+E(sql.replace(/\n\s*/g,' '))+'</code>',[{l:'Копировать CREATE INDEX',f:()=>copyTxt(sql)}])}}
  /* 9. «пустые» листья */
  for(const it of items.slice(1)){
    if(items.some(y=>y.t.from===it.t.id)||qbUsesTab(it.t.id))continue;
    add('info','Таблица '+it.n.t+' не используется','Из неё не выбрано ни одного столбца и нет условий, а на неё не опираются другие таблицы. JOIN '+(it.t.type==='INNER'?'может незаметно отбросить строки':'может размножить строки')+' и впустую расходует ресурсы.',[{l:'Убрать '+it.n.t,f:()=>qbRemove(it.t.id)}])}
  /* 10. DISTINCT / GROUP BY */
  const legacyLob=c=>/^(text|ntext|image)$/i.test(c.y||'');
  if(o.distinct||hasAgg){for(const c of sel){if(c.c==='*'||c.agg)continue;const it=D.byId.get(c.t),col=qbCol(it.n,c.c);if(col&&(legacyLob(col)||/^xml$/i.test(col.y||'')))add('err',(o.distinct?'DISTINCT':'GROUP BY')+' по столбцу типа '+col.y,'Столбец <code>'+E(it.a+'.'+c.c)+'</code> типа <code>'+E(col.y)+'</code> нельзя сравнивать — запрос завершится ошибкой. Уберите столбец или приведите: <code>CAST(… AS nvarchar(4000))</code>.')}}
  if(o.distinct&&items.some(it=>it.card==='1:N'))add('warn','DISTINCT скрывает размножение строк','DISTINCT здесь, скорее всего, нужен только чтобы убрать дубли от JOIN-а 1:N ('+items.filter(it=>it.card==='1:N').map(nm).join(', ')+'). Это дорого (сортировка/хэш всего результата) и маскирует логическую ошибку. Лучше проверять существование через <code>EXISTS</code> или предагрегировать потомков.');
  if(o.distinct&&hasAgg)add('info','DISTINCT вместе с агрегатами','Агрегатные функции с GROUP BY уже дают уникальные группы — DISTINCT, как правило, лишний.');
  /* 11. ORDER BY / TOP */
  const ordAll=QB.order.filter(x=>x.col!=null||D.byId.has(x.t)),ordOk=ordAll.filter(x=>x.col==null);
  if(o.top>0&&!ordAll.length){const pk=root.n.cols.filter(c=>c.pk),cn=(pk[0]||root.n.cols[0]||{}).n;
    add('warn','TOP '+o.top+' без ORDER BY','Без сортировки набор «первых» строк <b>не определён</b>: план может вернуть разные строки в разное время. Задайте ORDER BY (лучше по индексированному столбцу — тогда сортировка не нужна).',cn?[{l:'ORDER BY '+root.a+'.'+cn,f:()=>{QB.order.push({t:root.t.id,c:cn,d:'ASC'});qbSave();qbRender()}}]:[])}
  for(const x of ordOk){const it=D.byId.get(x.t),col=qbCol(it.n,x.c);if(!col)continue;
    if(isLob(col))add('warn','Сортировка по LOB-столбцу '+x.c,'ORDER BY по <code>'+E(col.y)+(col.len===-1?'(max)':'')+'</code> очень дорог (данные не умещаются в память сортировки, возможен spill в tempdb).');
    const isSel=sel.some(c=>c.t===x.t&&c.c===x.c);
    if((o.distinct||hasAgg)&&!isSel)add('err','ORDER BY '+it.a+'.'+x.c+' нет в списке выбора','При '+(o.distinct?'DISTINCT':'GROUP BY')+' сортировать можно только по выбранным (или сгруппированным) столбцам, иначе SQL Server вернёт ошибку. Добавьте столбец в результат или уберите сортировку.')}
  /* 12. LOB в выборке */
  const lobSel=sel.filter(c=>{if(c.c==='*'||c.agg)return false;const it=D.byId.get(c.t),col=qbCol(it.n,c.c);return col&&isLob(col)});
  if(lobSel.length)add('info','Выбраны LOB-столбцы ('+lobSel.length+')',lobSel.map(c=>'<code>'+E(D.byId.get(c.t).a+'.'+c.c)+'</code>').join(', ')+' — (n)varchar(max)/text/xml/image читаются отдельно от строки (LOB-страницы), раздувают память и сеть. Выбирайте их только когда нужны, не вместе с ORDER BY/DISTINCT, и лучше после фильтрации по TOP.');
  /* 13. дубли имён */
  const names=new Map();for(const c of sel){const n=(qbOutName(c,D)||c.c).toLowerCase();(names.get(n)||names.set(n,[]).get(n)).push(c)}
  const dups=[...names].filter(([,a])=>a.length>1);
  if(dups.length)add('warn','Одинаковые имена столбцов результата: '+dups.map(([n])=>n).join(', '),'Клиенты и вложенные подзапросы/CTE не смогут различить столбцы с одним именем ('+dups.map(([,a])=>a.map(c=>'<code>'+E(c.c==='*'?'COUNT(*)':D.byId.get(c.t).a+'.'+c.c)+'</code>').join(' / ')).join('; ')+') Задайте им разные псевдонимы (AS).',
    [{l:'Добавить псевдонимы alias_col',f:()=>{for(const [,a] of dups)for(const c of a)if(!c.as&&c.c!=='*')c.as=D.byId.get(c.t).a+'_'+c.c;else if(!c.as&&c.c==='*')c.as='cnt'+Math.floor(Math.random()*90+10);qbSave();qbRender()}}]);
  /* 14. прочее */
  if(items.length>7)add(items.length>11?'warn':'info','Много JOIN-ов ('+(items.length-1)+')','Оптимизатор перебирает ограниченное число порядков соединения — при >8 таблиц план может быть неоптимален. Разбейте запрос на CTE/временные таблицы по логическим блокам.');
  if(o.nolock)add('warn','NOLOCK = READ UNCOMMITTED','Подсказка NOLOCK допускает грязные чтения, пропуск и двойное чтение строк при расщеплении страниц. Для отчётов по живой БД надёжнее включить READ_COMMITTED_SNAPSHOT или использовать SNAPSHOT-изоляцию.');
  const views=items.filter(it=>it.n.type==='V');
  if(views.length)add('info','В запросе есть view: '+views.map(it=>it.n.t).join(', '),'View может скрывать собственные JOIN-ы и агрегаты, а индексов у него (кроме индексированных view) нет — смотрите фактический план выполнения и состав view в разделе зависимостей.');
  if(!hasIdx&&items.length>1)add('info','В JSON нет данных об индексах','Проверки индексов пропущены. Пересоберите SQL-выгрузку (индексы входят в основной запрос) — советник сможет находить JOIN и фильтры без индексов.');
  const selfJ=items.filter(it=>it.t.from!=null&&it.n.i===it.j.from.n.i);
  if(selfJ.length)add('info','Самосоединение '+selfJ[0].n.t,'Для иерархии произвольной глубины JOIN покрывает только фиксированное число уровней — используйте рекурсивный CTE (<code>WITH h AS (… UNION ALL …)</code>).');
  /* итог */
  if(!A.some(a=>a.sev==='err'||a.sev==='warn')){
    const ok=[];if(items.length>1&&items.slice(1).every(it=>it.j.opt&&!it.j.opt.virt))ok.push('все JOIN идут по объявленным внешним ключам');
    if(items.length>1&&hasIdx&&!idxProblems)ok.push('присоединяемые столбцы покрыты индексами');
    if(items.length>1&&items.slice(1).every(it=>it.card!=='1:N'))ok.push('строки не размножаются (связи N:1 / 1:1)');
    if(o.top>0||conds.length)ok.push('выборка ограничена');
    add('ok','Критичных замечаний нет',ok.length?ok.join('; ')+'.':'Запрос выглядит корректным.')}
  return A}

