// Загрузка повреждённых файлов, отчёты, экспорт ERD, замечания и форматирование редактора.
import assert from 'node:assert/strict';
import { after, afterEach, before, beforeEach, test } from 'node:test';
import { launch } from './helpers.mjs';

let app, ctx, page;
before(async () => { app = await launch(); });
after(() => app?.browser.close());
beforeEach(async () => { app.errors.length = 0; ctx = await app.context(); page = await app.open(ctx); });
afterEach(async () => { await ctx.close(); assert.deepEqual(app.errors, [], 'ошибки в консоли'); });

test('повреждённый файл не портит открытую базу, причина понятна', async () => {
  const r = await page.evaluate(() => {
    const full = JSON.stringify(demoDB()), out = {};
    const bad = { обрезан: full.slice(0, 900), 'обрезан в строке': full.slice(0, full.indexOf('Иерархия') + 4), мусор: 'привет', массив: '[1]', 'без таблиц': '{"tables":[]}', 'не массив': '{"tables":{"a":1}}', опечатка: full.replace('"tables":[', '"tables":[,') };
    for (const k in bad) { try { loadData(bad[k]); out[k] = 'загружено'; } catch (e) { out[k] = e.message; } if (S.db.meta.db !== 'BookstoreDemo' || S.nodes.length !== 14) out[k] += ' БАЗА ИСПОРЧЕНА'; }
    return out;
  });
  assert.match(r['обрезан'], /^файл обрезан/); assert.match(r['обрезан в строке'], /^файл обрезан/);
  assert.match(r['опечатка'], /^файл повреждён около/); assert.match(r['мусор'], /не найден JSON/);
  for (const k in r) assert.doesNotMatch(r[k], /загружено|ИСПОРЧЕНА|Unexpected|Expected/, k + ': ' + r[k]);
});

test('битые записи пропускаются, переносы строк SSMS убираются', async () => {
  const r = await page.evaluate(() => {
    loadData({ tables: [null, { s: 'a' }, { s: 'a', t: 'T', cols: [null, { n: 'x' }] }, { s: 'a', t: 'T', cols: [] }, { s: 'a', t: 'U' }], fks: [null, { cs: 'a' }], idx: [null], mods: [null] });
    const one = [S.nodes.map((n) => n.key + ':' + n.cols.length), S.db.fks.length]; selectNode(0, true); draw();
    const js = JSON.stringify(demoDB()); loadData('JSON_F52E2B61\r\n----\r\n' + js.match(/[\s\S]{1,2033}/g).join('\r\n') + '\r\n');
    return [one, S.nodes.length];
  });
  assert.deepEqual(r, [[['a.T:1', 'a.U:0'], 0], 14]);
});

test('отчёты честны, когда данных в выгрузке нет', async () => {
  const r = await page.evaluate(() => {
    const rep = (n) => REPS.find((x) => x[0].startsWith(n))[1]();
    const d = demoDB(); for (const t of d.tables) { delete t.rows; delete t.kb; } d.tables.push({ s: 'dbo', t: 'vw', y: 'V', cols: [] }); loadData(d);
    return [rep('Пустые'), rep('Сироты').some((i) => S.nodes[i].type === 'V')];
  });
  assert.deepEqual(r, [null, false]);
});

test('Mermaid и DBML: кириллица, пробелы, переносы, одинаковые имена', async () => {
  const [m, d] = await page.evaluate(() => {
    const T = (t, c) => ({ s: 'dbo', t, y: 'U', cols: c.map((n, i) => ({ n, y: 'int', pk: i ? undefined : 1, d: i ? "а\nб 'в'" : '' })) });
    loadData({ tables: [T('Клиент', ['Ид', 'Имя', 'Имъя']), T('Платёж', ['Ид', 'Клиент ИД'])], fks: [{ name: 'F', cs: 'dbo', ct: 'Платёж', cc: 'Клиент ИД', ps: 'dbo', pt: 'Клиент', pc: 'Ид' }] });
    erdBuild([0, 1], false, 0); return [toMermaid(), toDbml()];
  });
  assert.match(m, /dbo_Klient\["dbo\.Клиент"\] \{\n {4}int Id PK "Ид"\n {4}int Imya "Имя — а б 'в'"\n {4}int Imya_2 /);
  assert.match(m, /dbo_Klient \|\|--o\{ dbo_Platezh : "Клиент ИД"/);
  assert.match(d, /note: 'а б \\'в\\''/);
  assert.equal(await page.evaluate(() => { loadData(demoDB()); erdBuild([0], false, 1); return /\[".*"\]/.test(toMermaid()); }), false, 'латинские имена остаются как есть');
});

test('редактор не ругается на верный T-SQL, но видит настоящие ошибки', async () => {
  const ok = [
    'MERGE INTO sales.Orders AS t USING #src AS s ON t.OrderId = s.OrderId WHEN MATCHED THEN UPDATE SET t.StatusId = s.StatusId WHEN NOT MATCHED BY SOURCE THEN DELETE;',
    'SELECT p.[1], p.[2] FROM (SELECT StatusId, OrderId FROM sales.Orders) s PIVOT (COUNT(OrderId) FOR StatusId IN ([1],[2])) AS p WHERE p.[1] > 0;',
    "SELECT x.Id, x.Nm FROM OPENJSON(@j) WITH (Id int '$.id', Nm nvarchar(50) '$.nm') AS x;",
    "SELECT STUFF((SELECT ',' + c.FullName FROM dbo.Customers c FOR XML PATH(''), TYPE).value('.', 'nvarchar(max)'), 1, 1, '') AS l;",
    'SELECT a.x, OtherDb.dbo.T.y FROM OtherDb.dbo.T a JOIN OtherDb.dbo.Orders o ON o.Zzz = a.x; EXEC OtherDb.dbo.usp_X;',
    'SELECT o.OrderId FROM BookstoreDemo.sales.Orders o;',
  ];
  const bad = ['UPDATE sales.Orders SET StatusId = 1;', 'SELECT o.Zzz FROM BookstoreDemo.sales.Orders o;', 'SELECT q.x FROM sales.Orders o;', 'SELECT * FROM sales.Nope;'];
  const [a, b] = await page.evaluate(([ok, bad]) => [ok, bad].map((L) => L.map((s) => edAnalyze(s).lint.map((l) => l.msg))), [ok, bad]);
  assert.deepEqual(a, ok.map(() => []));
  assert.ok(b.every((l) => l.length === 1), JSON.stringify(b));
});

test('форматирование длинного скрипта быстрое и не зависит от его длины', async () => {
  const r = await page.evaluate(() => {
    const one = "select a.OrderId,(select count(*) from sales.OrderItems i where i.OrderId=a.OrderId) c -- примечание\nfrom sales.Orders a where a.StatusId in (1,2)\n\n\nand a.Total>5;\n";
    const f1 = edFormat(one, true), t = performance.now(), f = edFormat(one.repeat(1200), true);
    return { ms: performance.now() - t, same: f === Array(1200).fill(f1).join('\n'), toks: edSameToks(one.repeat(1200), f) };
  });
  assert.ok(r.ms < 3000, `${Math.round(r.ms)} мс`); assert.deepEqual([r.same, r.toks], [true, true]);
});

test('форматирование курсоров и END CATCH;', async () => {
  const f = await page.evaluate(() => {
    const s = 'DECLARE c CURSOR FOR SELECT OrderId FROM sales.Orders; OPEN c; FETCH NEXT FROM c INTO @id; BEGIN TRY SELECT 1; END TRY BEGIN CATCH THROW; END CATCH; -- конец\nSELECT 2';
    const f = edFormat(s, true); return [f, edFormat(f, true) === f, edSameToks(s, f)];
  });
  assert.match(f[0], /\nFETCH NEXT FROM c INTO @id;\n/); assert.match(f[0], /\nEND CATCH;/);
  assert.deepEqual(f.slice(1), [true, true]);
});
