// Интерфейс: раскладка клавиатуры, меню, перетаскивание, настройки по базам, скрытые таблицы, отмена.
import assert from 'node:assert/strict';
import { after, afterEach, before, beforeEach, test } from 'node:test';
import { launch, note, wait } from './helpers.mjs';

let app, ctx, page;
before(async () => { app = await launch(); });
after(() => app?.browser.close());
beforeEach(async () => { app.errors.length = 0; ctx = await app.context(); page = await app.open(ctx); });
afterEach(async () => { await ctx.close(); assert.deepEqual(app.errors, [], 'ошибки в консоли'); });

test('горячие клавиши работают в русской раскладке и с Caps Lock', async () => {
  const r = await page.evaluate(() => {
    const press = (o) => { document.activeElement.blur(); document.body.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, cancelable: true, ...o })); };
    const opened = (o, sel) => { document.querySelectorAll('.mdl.on').forEach((x) => x.classList.remove('on')); palClose(); press(o); return document.querySelector(sel).classList.contains('on'); };
    const out = [];
    for (const [ru, code, sel] of [['е', 'KeyT', '#tblDlg'], ['й', 'KeyQ', '#qbDlg'], ['у', 'KeyE', '#edDlg']]) {
      out.push(opened({ key: ru, code }, sel), opened({ key: ru.toUpperCase(), code }, sel), opened({ key: code[3], code }, sel), opened({ key: code[3].toLowerCase(), code }, sel));
    }
    out.push(opened({ key: ',', code: 'Slash', shiftKey: true }, '#helpDlg'), opened({ key: '?', code: 'Slash', shiftKey: true }, '#helpDlg'));
    out.push(opened({ key: 'л', code: 'KeyK', ctrlKey: true }, '#pal')); palClose();
    document.querySelectorAll('.mdl.on').forEach((x) => x.classList.remove('on'));
    press({ key: '.', code: 'Slash' }); out.push(document.activeElement.id === 'q');
    tnote('sales.Orders').n = 'a'; saveNotes();
    press({ key: 'я', code: 'KeyZ', ctrlKey: true }); out.push(!(S.notes.tables['sales.Orders'] || {}).n);
    press({ key: 'н', code: 'KeyY', ctrlKey: true }); out.push(S.notes.tables['sales.Orders'].n === 'a');
    return out;
  });
  assert.ok(r.every(Boolean), JSON.stringify(r));
});

test('длинное меню помещается на невысоком экране и прокручивается', async () => {
  await page.setViewportSize({ width: 1366, height: 620 });
  await page.evaluate(() => { const i = S.nodeByKey.get('sales.Orders').i; S.pathA = 1; setLocal(i, 1, 'all'); setVM('erd'); showCtx(400, 300, nodeMenu(i, 1)); });
  const box = () => page.evaluate(() => { const r = document.querySelector('#ctx').getBoundingClientRect(); return { top: r.top, bottom: r.bottom, st: document.querySelector('#ctx').scrollTop }; });
  const a = await box(); assert.ok(a.top >= 0 && a.bottom <= 620, JSON.stringify(a));
  await page.mouse.move(450, 300); await page.mouse.wheel(0, 400); await wait(200);
  assert.ok(await page.evaluate(() => document.querySelector('#ctx').classList.contains('on')));
  assert.ok((await box()).st > 0);
});

test('таблица перетаскивается из списка объектов в текст запроса', async () => {
  await page.evaluate(() => { edOpen({ text: 'SELECT * FROM  WHERE 1=1' }); SE.schOpen.add('sales'); edObjBuild(); });
  await wait(200);
  const src = await page.locator('#edObj .eoT').filter({ hasText: 'Orders' }).first().boundingBox();
  const at = await page.evaluate(() => { const c = edXY(14), r = document.querySelector('#edCodeBox').getBoundingClientRect(); return { x: r.left + c.x, y: r.top + c.y + 8 }; });
  await page.mouse.move(src.x + 60, src.y + 8); await page.mouse.down();
  await page.mouse.move(src.x + 90, src.y + 30, { steps: 4 }); await page.mouse.move(at.x, at.y, { steps: 8 }); await page.mouse.up();
  await wait(200);
  assert.match(await page.evaluate(() => edTa.value), /^SELECT \* FROM \[sales\]\.\[Order\w*\] +WHERE 1=1$/);
});

test('брошенный файл .sql открывается в редакторе, .json — как база', async () => {
  const drop = (name, text) => page.evaluate(([name, text]) => {
    const dt = new DataTransfer(); dt.items.add(new File([text], name));
    document.body.dispatchEvent(new DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer: dt }));
  }, [name, text]);
  await drop('отчёт.sql', 'SELECT 42'); await wait(200);
  assert.deepEqual(await page.evaluate(() => [edIsOpen(), edTa.value, SE.tabs[SE.act].name]), [true, 'SELECT 42', 'отчёт']);
  await drop('b.json', '{"meta":{"db":"Z"},"tables":[{"s":"dbo","t":"A","cols":[]}]}'); await wait(200);
  assert.equal(await page.evaluate(() => S.db.meta.db), 'Z');
});

test('скрытые схемы и фильтры у каждой базы свои, вид — общий', async () => {
  const Z = { meta: { server: 'X', db: 'Z' }, tables: [{ s: 'sales', t: 'A', cols: [] }, { s: 'dbo', t: 'B', cols: [] }] };
  const r = await page.evaluate(async (Z) => {
    const w = (ms) => new Promise((r) => setTimeout(r, ms));
    await w(50);
    S.hiddenSch.add('sales'); S.flt.rmin = 1000; S.hideIso = true; TDV.cf = { s: { t: 'set', vals: ['sales'] } }; S.mode = 'rows'; saveSet();
    loadData(Z); await w(50);
    const other = [S.hiddenSch.size, S.flt.rmin, S.hideIso, Object.keys(TDV.cf).length, S.mode, [...S.vis].filter(Boolean).length];
    loadData(demoDB()); await w(50);
    return { other, back: [[...S.hiddenSch], S.flt.rmin, S.hideIso, Object.keys(TDV.cf), S.mode] };
  }, Z);
  assert.deepEqual(r.other, [0, null, false, 0, 'rows', 2]);
  assert.deepEqual(r.back, [['sales'], 1000, true, ['s'], 'rows']);
});

test('в карточке показан вид каждого индекса', async () => {
  const r = await page.evaluate(() => { selectNode(S.nodeByKey.get('sales.Orders').i, true); const a = [...document.querySelectorAll('#iIx .dir')].map((x) => x.textContent);
    selectNode(S.nodeByKey.get('dbo.Products').i, true); return [a, [...document.querySelectorAll('#iIx .dir')].map((x) => x.textContent)]; });
  assert.deepEqual(r, [['PK', 'IX', 'IX'], ['PK', 'UQ', 'IX']]);
});

test('таблица из скрытой схемы видна, пока открыта её карточка', async () => {
  const r = await page.evaluate(() => {
    const i = S.nodeByKey.get('sales.Orders').i; S.hiddenSch.add('sales'); syncSch(); computeVis();
    const row = [...document.querySelectorAll('.trow')].find((x) => +x.dataset.i === i), mark = row.classList.contains('hid');
    row.click(); const open = [document.querySelector('#insp').classList.contains('open'), S.vis[i]];
    selectNode(-1, false); return { mark, open, after: S.vis[i] };
  });
  assert.deepEqual(r, { mark: true, open: [true, 1], after: 0 });
});

test('мини-карта показывает окрестность, а не всю базу', async () => {
  const px = await page.evaluate(() => {
    setLocal(S.nodeByKey.get('sales.Orders').i, 1, 'all');
    S.nodes.forEach((n, i) => { if (!S.vis[i]) S.px[i] += 50000; }); mmDraw();
    const xs = [...S.localSet].map((i) => S.px[i]); return (Math.max(...xs) - Math.min(...xs)) * mmDraw.f[0];
  });
  assert.ok(px > 60, `ширина ${Math.round(px)} px`);
});

test('отмена заметки не сбивает масштаб ERD и обновляет карточку', async () => {
  await page.evaluate(() => { selectNode(S.nodeByKey.get('sales.Orders').i, true); setVM('erd'); S.view.x += 300; S.view.k = 0.9; });
  await note(page, 'sales.Orders', 'текст');
  const r = await page.evaluate(() => { const b = JSON.stringify(S.view); undo(); return [b === JSON.stringify(S.view), document.querySelector('#iNote').value]; });
  assert.deepEqual(r, [true, '']);
});

test('заметка к связи не попадает к чужой таблице; старые заметки переносятся', async () => {
  const r = await page.evaluate(() => {
    const T = (s, t, c) => ({ s, t, y: 'U', rows: 5, cols: c.map((n, i) => ({ i: i + 1, n, y: 'int', pk: i ? undefined : 1 })) });
    const fk = (s) => ({ name: 'FK_Doc_Emp', cs: s, ct: 'Doc', cc: 'EmpId', ps: 'dbo', pt: 'Emp', pc: 'EmpId' });
    const db = () => ({ meta: { server: 'X', db: 'R' }, tables: [T('a', 'Doc', ['Id', 'EmpId']), T('b', 'Doc', ['Id', 'EmpId']), T('dbo', 'Emp', ['EmpId']), T('c', 'Log', ['Id', 'EmpId']), T('d', 'Log', ['Id', 'EmpId'])], fks: [fk('a'), fk('b')] });
    const text = (i) => { selectNode(i, true); return document.querySelector('#iUp .rnote'); };
    const put = (i, v) => { const el = text(i); el.value = v; el.dispatchEvent(new Event('input', { bubbles: true })); };
    loadData(db());
    addVirt({ cs: 'c', ct: 'Log', cc: 'EmpId', ps: 'dbo', pt: 'Emp', pc: 'EmpId' }); addVirt({ cs: 'd', ct: 'Log', cc: 'EmpId', ps: 'dbo', pt: 'Emp', pc: 'EmpId' });
    put(0, 'про a'); put(3, 'про c');
    const fresh = [text(0).value, text(1).value, text(3).value, text(4).value];
    localStorage.setItem('erdq.notes::X/R2', JSON.stringify({ tables: {}, cols: {}, rel: { FK_Doc_Emp: 'старая' } }));
    const d2 = db(); d2.meta.db = 'R2'; loadData(d2);
    return { fresh, old: [text(0).value, text(1).value] };
  });
  assert.deepEqual(r, { fresh: ['про a', '', 'про c', ''], old: ['старая', 'старая'] });
});

test('без загруженной базы кнопки и палитра не падают', async () => {
  await page.close(); page = await app.open(ctx, false);
  const n = await page.evaluate(async () => {
    window.confirm = () => false; let k = 0;
    const skip = ['btnDemo', 'btnLoad'], w = () => new Promise((r) => setTimeout(r, 30));
    const close = () => { document.querySelectorAll('.mdl.on').forEach((x) => x.classList.remove('on')); palClose(); hideCtx(); };
    for (const b of document.querySelectorAll('#topbar button')) { if (skip.includes(b.id)) continue; b.click(); k++; await w(); close(); }
    for (const a of palActions()) { a.f(); k++; await w(); close(); }
    return k;
  });
  assert.ok(n > 25);
});

test('смена базы закрывает окна прошлой и обновляет редактор', async () => {
  const Z = { meta: { server: 'X', db: 'Z' }, tables: [{ s: 'dbo', t: 'A', cols: [{ n: 'x', y: 'int', pk: 1 }] }] };
  const r = await page.evaluate(async (Z) => {
    const w = () => new Promise((r) => setTimeout(r, 60)), out = {};
    for (const [k, f] of Object.entries({ jp: () => openJoinPicker(3, null), qb: () => { qbOpen(); qbAddTable(3); }, td: tdOpen })) { loadData(demoDB()); f(); loadData(Z); await w(); out[k] = document.querySelectorAll('.mdl.on').length; }
    loadData(demoDB()); edOpen({ text: 'SELECT x FROM dbo.A' }); const before = SE.ana.lint.length; loadData(Z); out.ed = [before, SE.ana.lint.length, edIsOpen()];
    edClose(); loadData(demoDB()); const v = { cs: 'dbo', ct: 'Settings', cc: 'Key', ps: 'dbo', pt: 'Customers', pc: 'CustomerId' };
    addVirt(v); pathRun(S.nodeByKey.get('dbo.Settings').i, S.nodeByKey.get('dbo.Customers').i); const p = !!S.path; removeVirt(vKey(v)); setBrk(false); setBrk(true); out.path = [p, S.path];
    return out;
  }, Z);
  assert.deepEqual(r, { jp: 0, qb: 0, td: 0, ed: [1, 0, true], path: [true, null] });
});
