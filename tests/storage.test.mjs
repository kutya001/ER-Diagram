// Сохранность заметок и скриптов: закрытие вкладки, смена базы, два окна, переполненная память.
import assert from 'node:assert/strict';
import { after, afterEach, before, beforeEach, test } from 'node:test';
import { launch, note, wait } from './helpers.mjs';

let app, ctx;
before(async () => { app = await launch(); });
after(() => app?.browser.close());
beforeEach(async () => { app.errors.length = 0; ctx = await app.context(); });
afterEach(async () => { await ctx.close(); assert.deepEqual(app.errors, [], 'ошибки в консоли'); });

const noteOf = (page, key) => page.evaluate((k) => (S.notes.tables[k] || {}).n, key);

test('заметка сохраняется, если вкладку сразу закрыть', async () => {
  let page = await app.open(ctx);
  await note(page, 'sales.Orders', 'важная правка');
  await page.close({ runBeforeUnload: true });
  await wait(200);
  page = await app.open(ctx);
  assert.equal(await noteOf(page, 'sales.Orders'), 'важная правка');
});

test('заметка сохраняется, если сразу загрузить другую базу', async () => {
  const page = await app.open(ctx);
  await note(page, 'sales.Orders', 'до смены базы');
  const r = await page.evaluate(() => {
    const d = demoDB(); d.meta.db = 'Other'; loadData(d);
    const other = (S.notes.tables['sales.Orders'] || {}).n;
    loadData(demoDB());
    return [other, S.notes.tables['sales.Orders'].n];
  });
  assert.deepEqual(r, [undefined, 'до смены базы']);
});

test('скрипт сохраняется, если вкладку сразу закрыть', async () => {
  let page = await app.open(ctx);
  await page.evaluate(() => edOpen({ text: 'SELECT 1' }));
  await wait(700);
  await page.evaluate(() => edTa.focus());
  await page.keyboard.type(' -- важно');
  await page.close({ runBeforeUnload: true });
  await wait(200);
  page = await app.open(ctx);
  assert.equal(await page.evaluate(() => { edOpen(); return edTa.value; }), 'SELECT 1 -- важно');
});

test('два окна: заметки объединяются, удаление тоже передаётся', async () => {
  const a = await app.open(ctx), b = await app.open(ctx);
  await note(a, 'sales.Orders', 'из окна 1'); await wait(500);
  await note(b, 'dbo.Customers', 'из окна 2'); await wait(500);
  for (const p of [a, b]) {
    assert.equal(await noteOf(p, 'sales.Orders'), 'из окна 1');
    assert.equal(await noteOf(p, 'dbo.Customers'), 'из окна 2');
  }
  // разные поля одной таблицы и снятие скрытия
  await a.evaluate(() => { tnote('sales.Orders').d = 'описание'; S.hiddenNodes.add('hr.Employees'); saveNotes(); }); await wait(500);
  await b.evaluate(() => { tnote('sales.Orders').tg = 'тег'; saveNotes(); }); await wait(500);
  assert.deepEqual(await a.evaluate(() => S.notes.tables['sales.Orders']), { n: 'из окна 1', d: 'описание', tg: 'тег' });
  assert.ok(await b.evaluate(() => S.hiddenNodes.has('hr.Employees') && !S.vis[S.nodeByKey.get('hr.Employees').i]));
  await b.evaluate(() => { S.hiddenNodes.clear(); delete S.notes.tables['dbo.Customers']; saveNotes(); }); await wait(500);
  assert.deepEqual(await a.evaluate(() => [S.hiddenNodes.size, 'dbo.Customers' in S.notes.tables]), [0, false]);
});

test('два окна: чужая запись не сбивает поле, в котором печатают', async () => {
  const a = await app.open(ctx), b = await app.open(ctx);
  await a.evaluate(() => selectNode(S.nodeByKey.get('sales.Orders').i, true));
  await wait(400); await a.click('#iNote'); await a.keyboard.type('печатаю');
  await b.evaluate(() => { tnote('sales.Orders').tg = 'тег'; saveNotes(); }); await wait(700);
  await a.keyboard.type(' дальше'); await wait(500);
  assert.deepEqual(await a.evaluate(() => [document.activeElement.id, document.querySelector('#iNote').value]), ['iNote', 'печатаю дальше']);
  await a.evaluate(() => document.activeElement.blur()); await wait(50);
  assert.equal(await a.evaluate(() => document.querySelector('#iTags').value), 'тег');
  assert.deepEqual(await b.evaluate(() => S.notes.tables['sales.Orders']), { tg: 'тег', n: 'печатаю дальше' });
});

test('очистка памяти из другого окна не стирает заметки в этом', async () => {
  const a = await app.open(ctx), b = await app.open(ctx);
  await note(a, 'sales.Orders', 'есть'); await wait(500);
  await b.evaluate(() => localStorage.clear());
  await note(a, 'dbo.Customers', 'ещё'); await wait(500);
  assert.deepEqual(await a.evaluate(() => Object.keys(JSON.parse(localStorage.getItem(S.noteKey)).tables).sort()), ['dbo.Customers', 'sales.Orders']);
});

test('два окна: скрипты объединяются, одновременные правки остаются обе', async () => {
  const a = await app.open(ctx);
  await a.evaluate(() => edOpen({ text: 'общий' })); await wait(700);
  const b = await app.open(ctx);
  await b.evaluate(() => edOpen()); await wait(100);
  await a.evaluate(() => edNewTab('из окна 1', 'Окно 1')); await wait(700);
  await b.evaluate(() => edNewTab('из окна 2', 'Окно 2')); await wait(700);
  const names = (p) => p.evaluate(() => SE.tabs.map((t) => t.name).sort());
  assert.deepEqual(await names(a), await names(b));
  assert.equal((await names(a)).length, 3);
  // одну вкладку меняют оба окна до первой записи
  for (const p of [a, b]) await p.evaluate(() => edSwitch(SE.tabs.findIndex((t) => t.text === 'общий')));
  await wait(700);
  await a.evaluate(() => edReplace(0, 0, 'А ')); await wait(150);
  await b.evaluate(() => edReplace(0, 0, 'Б '));
  await wait(1500);
  const texts = await a.evaluate(() => JSON.parse(localStorage.getItem('erdq.sqled')).tabs.map((t) => t.text));
  assert.ok(texts.includes('А общий') && texts.includes('Б общий'), texts.join(' | '));
  // закрытый в одном окне скрипт исчезает и в другом
  await a.evaluate(() => { const k = SE.tabs.findIndex((t) => t.name === 'Окно 2'); edCloseTab(k); edCloseTab(k); }); await wait(700);
  assert.ok(!(await names(b)).includes('Окно 2'));
});

test('переполненная память: сообщаем, а не пишем «сохранено»', async () => {
  const page = await app.open(ctx);
  const r = await page.evaluate(async () => {
    const real = Storage.prototype.setItem;
    Storage.prototype.setItem = () => { throw new DOMException('q', 'QuotaExceededError'); };
    const toasts = () => [...document.querySelectorAll('.toast')].map((t) => t.textContent).join('\n');
    selectNode(3, true); document.querySelector('#iNote').value = 'x'; document.querySelector('#iNote').dispatchEvent(new Event('input', { bubbles: true }));
    await new Promise((r) => setTimeout(r, 450));
    const flash = document.querySelector('#saveFlash').textContent, first = toasts();
    edOpen({ text: 'SELECT 1' });
    edTa.dispatchEvent(new KeyboardEvent('keydown', { key: 's', code: 'KeyS', ctrlKey: true, bubbles: true }));
    edClose(); document.querySelector('#wsName').value = 'н'; document.querySelector('#wsSave').click();
    const later = toasts(); Storage.prototype.setItem = real;
    return { flash, first, later };
  });
  assert.equal(r.flash, '✕ не сохранено');
  assert.match(r.first, /Не сохранено/);
  assert.doesNotMatch(r.later, /Скрипты сохранены|Набор сохранён/);
});

test('большие вставки в редактор быстрые, точные и отменяются', async () => {
  const page = await app.open(ctx);
  const r = await page.evaluate(async () => {
    edOpen({ text: 'начало\nконец' });
    const big = "  SELECT 'a  <b> &amp; ё'\t, 1  \n\n" + Array.from({ length: 1500 }, (_, i) => '  SELECT o.OrderId FROM sales.Orders o WHERE o.OrderId < ' + i).join('\n') + '\n';
    const t = performance.now(); edReplace(7, 7, big); const ms = performance.now() - t;
    const exact = edTa.value === 'начало\n' + big + 'конец', painted = SE.ana.text === edTa.value;
    document.execCommand('undo'); const undone = edTa.value;
    edReplace(0, edTa.value.length, ''); const empty = edTa.value;
    edReplace(0, 0, 'a\nb'); return { ms, exact, painted, undone, empty, small: edTa.value };
  });
  assert.ok(r.ms < 1500, `вставка заняла ${Math.round(r.ms)} мс`);
  assert.deepEqual([r.exact, r.painted, r.undone, r.empty, r.small], [true, true, 'начало\nконец', '', 'a\nb']);
});

test('HTML из данных и из SQL не выполняется в уведомлениях', async () => {
  const page = await app.open(ctx);
  const r = await page.evaluate(async () => {
    window.hit = 0;
    const d = demoDB(), bad = (s) => s + '<img src=x onerror="hit++">';
    for (const t of d.tables) t.t = bad(t.t);
    for (const f of d.fks) { f.ct = bad(f.ct); f.pt = bad(f.pt); }
    loadData(d); const o = S.nodes.findIndex((n) => n.t.startsWith('Orders'));
    qbOpen(); qbAddTable(o); qbAddTable(o); for (let i = 0; i < S.nodes.length; i++) qbAddTable(i);
    copyTxt('x<b>1 AND y>2'); await new Promise((r) => setTimeout(r, 300));
    return { hit: window.hit, html: document.querySelectorAll('#toasts b, #toasts img').length };
  });
  assert.deepEqual(r, { hit: 0, html: 0 });
});
