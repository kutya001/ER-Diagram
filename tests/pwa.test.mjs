// Установка приложением: копию сайта отдаёт локальный сервер из подпапки, как на GitHub Pages.
import assert from 'node:assert/strict';
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { extname, join } from 'node:path';
import { after, afterEach, before, beforeEach, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
const launch = { executablePath: process.env.CHROMIUM_PATH || undefined };
let site, server, app, browser, context, page, errors;

before(async () => { browser = await chromium.launch(launch); });
after(() => browser?.close());

beforeEach(async () => {
  site = mkdtempSync(join(tmpdir(), 'erd-pwa-'));
  for (const f of ['index.html', 'sw.js', 'manifest.webmanifest', 'icons', 'legacy']) cpSync(join(ROOT, f), join(site, f), { recursive: true });
  server = createServer((req, res) => {
    const path = new URL(req.url, 'http://x').pathname.replace(/^\/app\//, '').replace(/(^|\/)$/, '$1index.html');
    try {
      const body = readFileSync(join(site, path));
      res.writeHead(200, { 'Content-Type': TYPES[extname(path)] || 'text/plain', 'Cache-Control': 'max-age=600' }).end(body);
    } catch { res.writeHead(404).end(); }
  });
  await new Promise((done) => server.listen(0, '127.0.0.1', done));
  app = `http://127.0.0.1:${server.address().port}/app/`;
  context = await browser.newContext({ viewport: { width: 1100, height: 768 } });
  await context.route(/^https:/, (route) => route.abort());
  page = await context.newPage();
  errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(app);
  await page.evaluate(() => navigator.serviceWorker.ready);
});
afterEach(async () => {
  await context.close();
  server.closeAllConnections();
  await new Promise((done) => server.close(done));
  rmSync(site, { recursive: true, force: true });
  assert.deepEqual(errors, []);
});

const release = (text) => {
  writeFileSync(join(site, 'index.html'), readFileSync(join(site, 'index.html'), 'utf8').replace(/<title>.*?<\/title>/, `<title>${text}</title>`));
  writeFileSync(join(site, 'sw.js'), readFileSync(join(site, 'sw.js'), 'utf8').replace(/const VERSION = '.*?'/, `const VERSION = '${text}'`));
};
const visible = (id) => page.locator(id).isVisible();

test('браузер считает приложение устанавливаемым', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'erd-profile-'));
  const profile = await chromium.launchPersistentContext(dir, launch);
  try {
    const tab = profile.pages()[0];
    await tab.route(/^https:/, (route) => route.abort());
    await tab.goto(app);
    await tab.evaluate(() => navigator.serviceWorker.ready);
    const cdp = await profile.newCDPSession(tab);
    const { errors: manifestErrors, data } = await cdp.send('Page.getAppManifest');
    assert.equal(JSON.parse(data).name, 'ERD Studio');
    assert.deepEqual(manifestErrors, []);
    assert.deepEqual((await cdp.send('Page.getInstallabilityErrors')).installabilityErrors, []);
  } finally {
    await profile.close();
    rmSync(dir, { recursive: true, force: true });
  }
});

test('открывается и работает без сети', async () => {
  server.closeAllConnections();
  await new Promise((done) => server.close(done));
  for (const url of [app, app + 'index.html']) {
    const response = await page.goto(url);
    assert.equal(response.fromServiceWorker(), true, 'страница пришла из кеша приложения, а не из HTTP-кеша');
    assert.ok(await page.evaluate(() => { loadData(demoDB()); return S.nodes.length > 10; }));
  }
});

test('кнопка установки появляется по предложению браузера и открывает его окно', async () => {
  assert.equal(await visible('#btnInstall'), false);
  await page.evaluate(() => {
    const e = new Event('beforeinstallprompt', { cancelable: true });
    e.prompt = () => { window.prompted = true; };
    e.userChoice = Promise.resolve({ outcome: 'accepted' });
    dispatchEvent(e);
  });
  await page.click('#btnInstall');
  assert.equal(await page.evaluate(() => window.prompted), true);
  assert.equal(await visible('#btnInstall'), false);
});

test('новая версия ждёт согласия и включается кнопкой «Обновить»', async () => {
  await page.reload();
  release('v2');
  await page.reload();
  await page.locator('#btnUpdate').waitFor({ state: 'visible' });
  assert.match(await page.title(), /ERD Studio/, 'до согласия работает прежняя версия');

  await page.evaluate(() => loadData(demoDB()));
  page.once('dialog', (d) => d.dismiss());
  await page.click('#btnUpdate');
  assert.ok(await page.evaluate(() => S.nodes.length > 0), 'отказ не перезапускает приложение');

  page.once('dialog', (d) => d.accept());
  await page.click('#btnUpdate');
  await page.waitForFunction(() => document.title === 'v2');
  assert.equal(await visible('#btnUpdate'), false);
});

test('обновление удаляет только свои старые кеши', async () => {
  await page.evaluate(() => caches.open('other-app-v1'));
  release('v3');
  await page.reload();
  await page.locator('#btnUpdate').waitFor({ state: 'visible' });
  await page.click('#btnUpdate');
  await page.waitForFunction(() => document.title === 'v3');
  assert.deepEqual((await page.evaluate(() => caches.keys())).filter((k) => k !== 'erd-studio-fonts').sort(), ['erd-studio-v3', 'other-app-v1']);
});

test('шрифты сохраняются для работы без сети', async () => {
  const css = { status: 200, contentType: 'text/css', headers: { 'Access-Control-Allow-Origin': '*' }, body: '/* шрифты */' };
  await context.route('https://fonts.googleapis.com/**', (route) => route.fulfill(css));
  await page.reload();
  await page.waitForFunction(async () => (await (await caches.open('erd-studio-fonts')).keys()).length > 0);
  await context.route('https://fonts.googleapis.com/**', (route) => route.abort());
  const [response] = await Promise.all([page.waitForResponse(/fonts\.googleapis\.com/), page.reload()]);
  assert.equal(response.status(), 200);
});

test('legacy/ отдаётся мимо кеша приложения', async () => {
  await page.reload();
  await page.goto(app + 'legacy/');
  assert.equal(await page.title(), 'ER Diagram');
});

test('верхняя панель помещается вместе с кнопками установки и обновления', async () => {
  // шрифты у всех разные: проверяем и обычную ширину букв, и заметно большую
  for (const spacing of ['0', '1px']) {
    await page.addStyleTag({ content: `#topbar *{letter-spacing:${spacing}!important}` });
    for (let width = 1000; width <= 2000; width += 40) {
      await page.setViewportSize({ width, height: 768 });
      const out = await page.evaluate(async () => {
        if (!S.db) loadData(demoDB());
        for (const id of ['#btnInstall', '#btnUpdate']) $(id).classList.add('on');
        for (let i = 0; i < 3; i++) await new Promise(requestAnimationFrame);
        return [...$('#topbar').children].filter((el) => el.offsetParent && el.getBoundingClientRect().right > innerWidth + 1).map((el) => el.id)
          .concat($('#dbBadge').offsetWidth < 60 ? ['название базы сжато'] : []);
      });
      assert.deepEqual(out, [], `ширина ${width}, интервал ${spacing}`);
    }
    await page.setViewportSize({ width: 2600, height: 768 });
    await page.waitForTimeout(100);
    assert.equal(await page.evaluate(() => $('#topbar').className), '', 'на широком экране ничего не свёрнуто');
  }
});
