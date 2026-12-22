// Сценарии в браузере: открываем собранный index.html по file:// и работаем с демо-базой.
import assert from 'node:assert/strict';
import { after, afterEach, before, beforeEach, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const URL_APP = new URL('../index.html', import.meta.url).href;
let browser, page, errors;

before(async () => {
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
});
after(() => browser?.close());

beforeEach(async () => {
  errors = [];
  page = await browser.newPage({ viewport: { width: 1400, height: 850 } });
  await page.route(/^https?:/, (route) => route.abort()); // работа без интернета
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error' && !m.text().includes('ERR_FAILED')) errors.push(m.text());
  });
  await page.goto(URL_APP);
  await page.evaluate(() => loadData(demoDB()));
  await page.waitForTimeout(300);
});
afterEach(async () => {
  await page.close();
  assert.deepEqual(errors, [], 'ошибки в консоли');
});

test('из файла открывается без установки приложением', async () => {
  assert.deepEqual(await page.evaluate(() => [PWA.on, document.querySelectorAll('link[rel=manifest]').length]), [false, 0]);
});

test('демо-база загружается, граф построен', async () => {
  const s = await page.evaluate(() => ({ nodes: S.nodes.length, edges: S.edges.length, vm: S.vm }));
  assert.ok(s.nodes >= 14 && s.edges >= 12);
  assert.equal(s.vm, 'graph');
});

test('выход из окрестности возвращает раскладку графа', async () => {
  await page.evaluate(() => { S.ph.paused = true; });
  const moved = await page.evaluate(async () => {
    const before = S.nodes.map((_, i) => [S.px[i], S.py[i]]);
    setLocal(S.nodeByKey.get('sales.Orders').i, 1, 'all');
    await new Promise((r) => setTimeout(r, 300));
    setLocal(null);
    return before.filter(([x, y], i) => Math.hypot(S.px[i] - x, S.py[i] - y) > 1).length;
  });
  assert.equal(moved, 0);
});

test('ERD рисуется для выбранной таблицы', async () => {
  await page.evaluate(() => { selectNode(S.nodeByKey.get('sales.Orders').i, true); setVM('erd'); });
  await page.waitForTimeout(400);
  assert.equal(await page.evaluate(() => S.vm), 'erd');
});

test('конструктор: JOIN по FK, фильтр, отмена', async () => {
  await page.evaluate(() => {
    qbOpen();
    for (const k of ['sales.Orders', 'dbo.Customers']) qbJoinAny(S.nodeByKey.get(k).i);
  });
  const sql = await page.evaluate(() => QB.sql);
  assert.match(sql, /FROM \[sales\]\.\[Orders\] AS ord/);
  assert.match(sql, /JOIN \[dbo\]\.\[Customers\] AS cus\s+ON cus\.\[CustomerId\] = ord\.\[CustomerId\]/);

  await page.click('[data-s=where] [data-a="wadd"]');
  await page.fill('#qbFpQ', 'total');
  await page.keyboard.press('Enter');
  await page.fill('[data-s=where] [data-a="wv"]', '100');
  assert.match(await page.evaluate(() => QB.sql), /WHERE ord\.\[Total\] = 100/);

  await page.click('#qbUndo');
  await page.click('#qbUndo');
  assert.doesNotMatch(await page.evaluate(() => QB.sql), /WHERE/);
});

test('конструктор: итоги дают GROUP BY и HAVING', async () => {
  const sql = await page.evaluate(() => {
    qbOpen();
    qbJoinAny(S.nodeByKey.get('sales.Orders').i);
    const t = QB.tabs[0].id;
    QB.cols = [{ id: 1, t, c: 'StatusId', as: '', agg: '' }, { id: 2, c: '*', as: 'cnt', agg: '' }];
    QB.having = [{ col: 2, op: '>', v: '1', v2: '' }];
    qbSave(); qbRender();
    return QB.sql;
  });
  assert.match(sql, /GROUP BY ord\.\[StatusId\]/);
  assert.match(sql, /HAVING COUNT\(\*\) > 1/);
});

test('конструктор: подзапросы попадают в SQL только когда включены', async () => {
  const [on, off] = await page.evaluate(() => {
    qbOpen();
    qbJoinAny(S.nodeByKey.get('dbo.Customers').i);
    QB.where.push({ ex: { key: 'sales.Orders', from: QB.tabs[0].id, pairs: [['CustomerId', 'CustomerId']], not: true, w: [] } });
    return [true, false].map((sub) => { QB.o.sub = sub; qbSave(); qbRender(); return QB.sql; });
  });
  assert.match(on, /NOT EXISTS/);
  assert.doesNotMatch(off, /EXISTS/);
});

test('редактор: подсказка JOIN по внешнему ключу', async () => {
  await page.evaluate(() => { edOpen(); edNewTab('', 'тест'); });
  await page.keyboard.type('SELECT * FROM sales.Orders o JOIN ');
  await page.waitForFunction(() => SE.acOn);
  const labels = await page.evaluate(() => SE.acL.map((x) => x.l));
  assert.ok(labels.some((l) => /Customers .+ ON .+CustomerId/.test(l)), labels.slice(0, 5).join('; '));
});

test('редактор: проверка находит неизвестную колонку и UPDATE без WHERE', async () => {
  const messages = await page.evaluate(() =>
    edAnalyze('SELECT o.Nope FROM sales.Orders o;\nUPDATE dbo.Customers SET Phone = NULL;').lint.map((l) => l.msg).join('\n'));
  assert.match(messages, /нет колонки «Nope»/);
  assert.match(messages, /UPDATE без WHERE/);
});

test('форматирование не меняет токены и идемпотентно', async () => {
  const bad = await page.evaluate(() => {
    const samples = S.mods.filter((m) => m.def).map((m) => m.def.replace(/\r\n?/g, '\n'));
    samples.push("select a.x,count(*) c from dbo.T a left join (select id from dbo.Q where q in (1,2)) q on q.id=a.x where a.y between 1 and 5 or a.z=N'it''s' group by a.x order by c desc");
    return samples.filter((s) => { const f = edFormat(s, true); return !edSameToks(s, f) || edFormat(f, true) !== f; }).length;
  });
  assert.equal(bad, 0);
});

test('список таблиц: группировка, итоги и фильтр', async () => {
  const r = await page.evaluate(() => {
    tdOpen(); tdGrpToggle('s', true);
    const groups = TD.tree.length, total = TD.list.length;
    TDV.cf.rows = { t: 'num', a: 10000, b: null }; tdBuild();
    return { groups, schemas: new Set(S.nodes.map((n) => n.s)).size, total, all: S.nodes.length,
      filtered: TD.list.length, expected: S.nodes.filter((n) => n.rows >= 10000).length };
  });
  assert.equal(r.groups, r.schemas);
  assert.equal(r.total, r.all);
  assert.equal(r.filtered, r.expected);
});

test('Esc закрывает только верхнее окно', async () => {
  await page.evaluate(() => { edOpen(); qbOpen(); });
  await page.keyboard.press('Escape');
  assert.deepEqual(await page.evaluate(() => [qbIsOpen(), edIsOpen()]), [false, true]);
});

for (const width of [1100, 1366, 1920]) {
  test(`верхняя панель помещается на ширине ${width}`, async () => {
    await page.setViewportSize({ width, height: 768 });
    await page.waitForTimeout(100);
    const out = await page.evaluate(() => [...document.querySelector('#topbar').children]
      .filter((el) => el.offsetParent && el.getBoundingClientRect().right > innerWidth + 1).map((el) => el.id));
    assert.deepEqual(out, []);
  });
}

test('старая версия в legacy/ сохранена', async () => {
  const { existsSync } = await import('node:fs');
  for (const f of ['index.html', 'DB.json']) assert.ok(existsSync(fileURLToPath(new URL('../legacy/' + f, import.meta.url))));
});
