// Телефон и планшет: сдвиг, масштаб двумя пальцами, касание, долгое нажатие, раскладка.
import assert from 'node:assert/strict';
import { after, afterEach, before, test } from 'node:test';
import { launch, wait } from './helpers.mjs';

let app, ctx, page, cdp;
before(async () => { app = await launch({ hasTouch: true, isMobile: true, deviceScaleFactor: 2 }); });
after(() => app?.browser.close());
afterEach(async () => { await ctx.close(); assert.deepEqual(app.errors, [], 'ошибки в консоли'); });
async function device(width, height) {
  app.errors.length = 0; ctx = await app.context({ viewport: { width, height } }); page = await app.open(ctx);
  cdp = await ctx.newCDPSession(page); await wait(1200);
}
const touch = (type, ...pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y], id) => ({ x, y, id })) });
const view = () => page.evaluate(() => ({ ...S.view }));
const where = (key) => page.evaluate((key) => { const i = S.nodeByKey.get(key).i, r = cv.getBoundingClientRect(); return [r.left + PX()[i] * S.view.k + S.view.x, r.top + PY()[i] * S.view.k + S.view.y]; }, key);

test('один палец двигает граф, два — масштабируют вокруг центра', async () => {
  await device(390, 780);
  const a = await view(); await touch('touchStart', [200, 560]);
  for (let i = 1; i <= 6; i++) await touch('touchMove', [200 - i * 10, 560 - i * 15]);
  await touch('touchEnd'); const b = await view();
  assert.deepEqual([Math.round(b.x - a.x), Math.round(b.y - a.y)], [-60, -90]);
  await touch('touchStart', [150, 400], [250, 400]);
  for (let i = 1; i <= 5; i++) await touch('touchMove', [150 - i * 10, 400], [250 + i * 10, 400]);
  await touch('touchEnd'); const c = await view(), top = await page.evaluate(() => cv.getBoundingClientRect().top);
  assert.ok(Math.abs(c.k / b.k - 2) < 0.02, `масштаб ×${(c.k / b.k).toFixed(2)}`);
  const world = (v) => [(200 - v.x) / v.k, (400 - top - v.y) / v.k];
  assert.ok(Math.hypot(world(b)[0] - world(c)[0], world(b)[1] - world(c)[1]) < 1, 'точка между пальцами на месте');
  assert.equal(await page.evaluate(() => S.sel), -1, 'сдвиг ничего не выбирает');
});

for (const [name, w, h] of [['телефон', 390, 780], ['планшет', 820, 1180]]) {
  test(`${name}: касание открывает карточку, таблица остаётся видна, долгое нажатие — меню`, async () => {
    await device(w, h);
    const p = await where('sales.Orders'); await touch('touchStart', p); await touch('touchEnd'); await wait(500);
    assert.equal(await page.evaluate(() => S.nodes[S.sel]?.key), 'sales.Orders');
    const q = await where('sales.Orders'), card = await page.evaluate(() => { const r = document.querySelector('#insp').getBoundingClientRect(); return [r.left, r.top]; });
    assert.ok(q[0] < card[0] || q[1] < card[1], 'карточка закрыла таблицу');
    await page.evaluate(() => selectNode(-1, false)); await wait(400);
    const l = await where('dbo.Customers'); await touch('touchStart', l); await wait(650); await touch('touchEnd'); await wait(100);
    const menu = await page.evaluate(() => { const c = document.querySelector('#ctx'), r = c.getBoundingClientRect(); return [c.classList.contains('on'), c.textContent.includes('dbo.Customers'), r.top >= 0 && r.bottom <= innerHeight && r.right <= innerWidth]; });
    assert.deepEqual(menu, [true, true, true]);
  });
  test(`${name}: ничего не выходит за экран`, async () => {
    await device(w, h);
    const out = await page.evaluate(async () => {
      const w = () => new Promise((r) => setTimeout(r, 120)), bad = [];
      const check = (name, el) => { const r = document.querySelector(el).getBoundingClientRect(); if (r.right > innerWidth + 1 || r.left < -1 || r.width < 60) bad.push(name + ' ' + Math.round(r.left) + '…' + Math.round(r.right)); };
      await w(); if (document.querySelector('#topbar').scrollWidth > innerWidth + 1) bad.push('панель ' + document.querySelector('#topbar').scrollWidth);
      check('граф', '#cv'); qbOpen(); qbAddTable(3); await w(); for (const s of ['#qbTabs', '#qbMidScr', '#qbSql']) check('конструктор ' + s, s); qbClose();
      edOpen({ text: 'SELECT 1' }); await w(); check('редактор', '#edScroll'); edClose(); tdOpen(); await w(); check('таблицы', '#tdScroll');
      return bad;
    });
    assert.deepEqual(out, []);
  });
}

test('телефон: список выезжает поверх графа и прячется после выбора', async () => {
  await device(390, 780);
  assert.ok(await page.evaluate(() => cv.getBoundingClientRect().width === innerWidth && document.querySelector('#side').classList.contains('off')));
  await page.tap('#sideOpen'); await wait(100); await page.tap('.trow'); await wait(200);
  assert.deepEqual(await page.evaluate(() => [document.querySelector('#side').classList.contains('off'), S.sel >= 0]), [true, true]);
});
