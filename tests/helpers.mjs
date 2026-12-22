// Общая обвязка сценариев: браузер, страница с демо-базой, учёт ошибок консоли.
import { chromium } from 'playwright';

export const URL_APP = new URL('../index.html', import.meta.url).href;
export const wait = (ms) => new Promise((r) => setTimeout(r, ms));

export async function launch(options = {}) {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
  const errors = [];
  const context = async (extra) => browser.newContext({ viewport: { width: 1400, height: 850 }, ...options, ...extra });
  async function open(ctx, demo = true) {
    const page = await ctx.newPage();
    await page.route(/^https?:/, (route) => route.abort()); // работа без интернета
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => { if (m.type() === 'error' && !m.text().includes('ERR_FAILED')) errors.push(m.text()); });
    await page.goto(URL_APP);
    if (demo) { await page.evaluate(() => { S.ph.paused = true; loadData(demoDB()); }); await wait(250); }
    return page;
  }
  return { browser, errors, context, open };
}
/* ввод заметки к таблице через поле карточки */
export const note = (page, key, text) => page.evaluate(([key, text]) => {
  selectNode(S.nodeByKey.get(key).i, true);
  const el = document.querySelector('#iNote');
  el.value = text;
  el.dispatchEvent(new Event('input', { bubbles: true }));
}, [key, text]);
