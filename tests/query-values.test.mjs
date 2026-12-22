// Конструктор: значения условий, даты, группировка, внешний запрос, типы и уникальность из выгрузки.
import assert from 'node:assert/strict';
import { after, afterEach, before, beforeEach, test } from 'node:test';
import { launch } from './helpers.mjs';

let app, ctx, page;
before(async () => { app = await launch(); });
after(() => app?.browser.close());
beforeEach(async () => { app.errors.length = 0; ctx = await app.context(); page = await app.open(ctx); });
afterEach(async () => { await ctx.close(); assert.deepEqual(app.errors, [], 'ошибки в консоли'); });

const cond = (list) => page.evaluate((list) => list.map(([y, op, v, v2, inOr]) => qbCondX('a.X', { y }, { op, v, v2 }, null, inOr)), list);
const build = (st) => page.evaluate((st) => { qbOpen(); qbSetState(st); qbRender(); return QB.sql.replace(/\s+/g, ' '); }, st);
const advice = () => page.evaluate(() => [...document.querySelectorAll('#qbAdv .adv b:first-child')].map((x) => x.textContent));
const O = { cmt: false, top: 0 }, ORDERS = { id: 1, key: 'sales.Orders', from: null };

test('текст, похожий на код, остаётся текстом', async () => {
  assert.deepEqual(await cond([
    ['nvarchar', '=', 'Visa (Gold)'], ['varchar', '=', 'Test(1)'], ['nvarchar', '=', 'null'], ['nvarchar', '<>', 'NULL'],
    ['nvarchar', '=', "N'a'b'"], ['nvarchar', '=', "N'a''b'"], ['nvarchar', '=', 'SUSER_SNAME()'], ['nvarchar', '=', '@имя'], ['nvarchar', '=', "O'Neil"],
  ]), ["a.X = N'Visa (Gold)'", "a.X = 'Test(1)'", 'a.X IS NULL', 'a.X IS NOT NULL',
    "a.X = N'N''a''b'''", "a.X = N'a''b'", 'a.X = SUSER_SNAME()', 'a.X = @имя', "a.X = N'O''Neil'"]);
});

test('LIKE: знаки шаблона из текста экранируются', async () => {
  assert.deepEqual(await cond([['nvarchar', 'CONTAINS', '50%_[a]'], ['varchar', 'STARTS', 'a_'], ['varchar', 'ENDS', '%'], ['varchar', 'CONTAINS', '@p'], ['varchar', 'LIKE', 'a%']]),
    ["a.X LIKE N'%50[%][_][[]a]%'", "a.X LIKE 'a[_]%'", "a.X LIKE '%[%]'", "a.X LIKE '%' + @p + '%'", "a.X LIKE 'a%'"]);
});

test('числа и списки', async () => {
  assert.deepEqual(await cond([['decimal', '=', '1,5'], ['money', '>', '1 250 000,50'], ['int', 'IN', '1, 2;3\n4'], ['nvarchar', 'IN', "'Иванов, Пётр', Сидоров"],
    ['int', 'NOT IN', '1, NULL'], ['int', 'IN', '1, NULL'], ['bit', '=', 'да']]),
  ['a.X = 1.5', 'a.X > 1250000.50', 'a.X IN (1, 2, 3, 4)', "a.X IN ('Иванов, Пётр', N'Сидоров')",
    '(a.X NOT IN (1) AND a.X IS NOT NULL)', '(a.X IN (1) OR a.X IS NULL)', 'a.X = 1']);
});

test('даты: день целиком и запись, не зависящая от языка сервера', async () => {
  assert.deepEqual(await cond([
    ['datetime', 'BETWEEN', '2026-01-01', '2026-01-31'], ['datetime2', 'BETWEEN', '01.01.2026', '31.12.2026', true], ['date', 'BETWEEN', '2026-01-01', '2026-01-31'],
    ['datetime', '=', '2026-02-03'], ['datetime2', '<>', '2026-02-28'], ['datetime', '>', '2026-01-31'], ['datetime', '<=', '2026-01-31'], ['datetime', '>=', '03.02.2026'],
    ['datetime', '<', '2026-02-03 14:30'], ['date', '=', '03.02.2026'], ['datetime', 'IN', '2026-01-01, 2026-01-02'], ['datetime', '>=', 'GETDATE() - 7'], ['datetime', '>=', '@с'],
  ]), [
    "a.X >= '20260101' AND a.X < '20260201'", "(a.X >= '2026-01-01' AND a.X < '2027-01-01')", "a.X BETWEEN '2026-01-01' AND '2026-01-31'",
    "a.X >= '20260203' AND a.X < '20260204'", "(a.X < '2026-02-28' OR a.X >= '2026-03-01')", "a.X >= '20260201'", "a.X < '20260201'", "a.X >= '20260203'",
    "a.X < '2026-02-03T14:30:00'", "a.X = '2026-02-03'", "CAST(a.X AS date) IN ('20260101', '20260102')", 'a.X >= GETDATE() - 7', 'a.X >= @с',
  ]);
});

test('неподходящее значение подсвечено и объяснено', async () => {
  await build({ tabs: [ORDERS], cols: [{ id: 9, t: 1, c: 'OrderId' }], where: [{ t: 1, c: 'CustomerId', op: '=', v: 'abc' }, { t: 1, c: 'OrderDate', op: '>=', v: '31.13.2026' }], o: O });
  assert.equal(await page.evaluate(() => document.querySelectorAll('[data-a=wv].bad').length), 2);
  assert.equal((await advice()).filter((t) => t.startsWith('Значение не подходит')).length, 2);
  await page.fill('[data-a=wv]', '15');
  assert.equal(await page.evaluate(() => document.querySelectorAll('[data-a=wv].bad').length), 1);
});

test('GROUP BY: без констант и повторов', async () => {
  const sql = await build({ tabs: [ORDERS], cols: [{ id: 10, t: 1, c: 'CustomerId' }, { id: 11, e: "'итого'", as: 'k' }, { id: 12, e: 'DATEADD(day, -1, GETDATE())', as: 'd' }, { id: 14, e: 'YEAR({1.OrderDate})', as: 'y' }, { id: 13, c: '*' }], o: O });
  assert.match(sql, /GROUP BY ord\.\[CustomerId\], YEAR\(ord\.\[OrderDate\]\);$/);
  const only = await build({ tabs: [ORDERS], cols: [{ id: 11, e: '1', as: 'k' }, { id: 13, c: '*' }], o: O });
  assert.doesNotMatch(only, /GROUP BY/);
});

test('внешний запрос: имена уникальны, кириллица с N', async () => {
  const two = await build({ tabs: [ORDERS, { id: 2, key: 'dbo.Customers', from: 1, fk: 'x' }], cols: [], order: [{ t: 2, c: 'CustomerId', d: 'ASC' }], o: { ...O, sub: true }, outer: { on: true, w: [] } });
  assert.doesNotMatch(two, /q AS \( SELECT \*/);
  assert.match(two, /cus\.\[CustomerId\] AS \[cus_CustomerId\]/);
  assert.match(two, /ORDER BY q\.\[cus_CustomerId\]/);
  const cyr = await build({ tabs: [{ id: 1, key: 'dbo.Customers', from: null }], cols: [{ id: 10, e: 'UPPER({1.FullName})', as: 'nm' }], o: { ...O, sub: true }, outer: { on: true, w: [{ name: 'nm', op: '=', v: 'ИВАНОВ' }] } });
  assert.match(cyr, /WHERE q\.\[nm\] = N'ИВАНОВ'/);
});

test('своё условие с комментарием не ломает запрос; NOLOCK есть и в подзапросах', async () => {
  const sql = await build({ tabs: [ORDERS], cols: [{ id: 9, t: 1, c: 'OrderId' }],
    where: [{ ex: { key: 'sales.OrderItems', from: 1, pairs: [['OrderId', 'OrderId']], w: [] } }, { g: 'OR', items: [{ x: '1=1 -- раз */ два' }, { x: "'--' = '--'" }] }],
    order: [{ t: 1, c: 'НетТакого', d: 'ASC' }], o: { ...O, sub: true, nolock: true } });
  assert.match(sql, /\[OrderItems\] AS oi WITH \(NOLOCK\) WHERE/);
  assert.match(sql, /\(1=1 \/\* раз \* \/ два \*\/ OR '--' = '--'\)/);
  assert.doesNotMatch(sql, /НетТакого/);
});

test('«JOIN по полю» добавляется к запросу с вычисляемым столбцом', async () => {
  const n = await page.evaluate(() => {
    const i = S.nodeByKey.get('sales.Orders').i;
    qbOpen(); qbReset(); qbAddTable(i); QB.cols.push({ id: QB.seq++, e: 'GETDATE()', as: 'd', agg: '' }); qbSave(); qbRender();
    openJoinPicker(i, 'CustomerId'); document.querySelector('#jpQb').click();
    return [JSON.parse(localStorage.getItem(qbKey())).tabs.length, /JOIN \[dbo\]\.\[Customers\]/.test(QB.sql)];
  });
  assert.deepEqual(n, [2, true]);
});

/* выгрузка прежнего формата: байты в len и uq у каждой колонки составного индекса */
const V1 = `(() => { const c = (n, o) => Object.assign({ n, y: 'int' }, o); return {
  meta: { server: 'X', db: 'V1', format: 1 },
  tables: [{ s: 'd', t: 'Orders', y: 'U', rows: 1000, cols: [c('OrderId', { pk: 1 }), c('Name', { y: 'nvarchar', len: 200 }), c('Txt', { y: 'nvarchar', len: -1 }), c('Code', { y: 'varchar', len: 50 })] },
    { s: 'd', t: 'Lines', y: 'U', rows: 50000, cols: [c('LineId', { pk: 1 }), c('OrderId', { uq: 1 }), c('No', { uq: 1 })] },
    { s: 'd', t: 'Pays', y: 'U', rows: 3000, cols: [c('PayId', { pk: 1 }), c('OrderId', { uq: 1 })] }],
  fks: [{ name: 'F1', cs: 'd', ct: 'Lines', cc: 'OrderId', ps: 'd', pt: 'Orders', pc: 'OrderId' }, { name: 'F2', cs: 'd', ct: 'Pays', cc: 'OrderId', ps: 'd', pt: 'Orders', pc: 'OrderId' }],
  idx: [{ s: 'd', t: 'Lines', n: 'UQ_L', k: 'NONCLUSTERED', u: 1, cols: 'OrderId,No' }, { s: 'd', t: 'Pays', n: 'UQ_P', k: 'NONCLUSTERED', u: 1, cols: 'OrderId' }] }; })()`;

test('старая выгрузка: длина nvarchar в символах, повторная загрузка её не портит', async () => {
  const types = await page.evaluate(`(() => { const d = ${V1}, f = () => S.nodes[0].cols.slice(1).map(eFmt); loadData(d); const a = f(); loadData(d); return [a, f()]; })()`);
  assert.deepEqual(types, Array(2).fill(['nvarchar(100)', 'nvarchar(max)', 'varchar(50)']));
  assert.match(await page.evaluate(() => genSQL({})), /IN \('nchar','nvarchar'\) THEN c\.max_length\/2/);
});

test('составной уникальный индекс не делает связь 1:1', async () => {
  const r = await page.evaluate(`(() => { loadData(${V1}); qbOpen(); qbReset(); qbAddTable(0); qbAddTable(1); qbAddTable(2);
    return { card: QB.D.list.map((x) => x.card), est: qbEst(QB.D) }; })()`);
  assert.deepEqual(r, { card: ['', '1:N', '1:1'], est: 50000 });
});
