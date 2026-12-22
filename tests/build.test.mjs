import assert from 'node:assert/strict';
import test from 'node:test';
import { build } from '../scripts/build.mjs';

const page = build();
const scriptStart = page.lastIndexOf('<script>');
const script = page.slice(scriptStart + '<script>'.length, page.lastIndexOf('</script>'));

test('собранный скрипт синтаксически корректен', () => {
  assert.doesNotThrow(() => new Function(script));
});

test('id в разметке не повторяются', () => {
  const ids = [...page.slice(0, scriptStart).matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
  assert.deepEqual(ids.filter((id, i) => ids.indexOf(id) !== i), []);
});

test("каждый $('#id') существует в разметке или создаётся в коде", () => {
  const known = new Set([...page.matchAll(/\bid=["']([\w-]+)["']/g)].map((m) => m[1]));
  for (const m of script.matchAll(/\.id='([\w-]+)'/g)) known.add(m[1]);
  const used = new Set([...script.matchAll(/\$\('#([\w-]+)'\)/g)].map((m) => m[1]));
  assert.deepEqual([...used].filter((id) => !known.has(id)), []);
});

test('страница автономна: внешние только шрифты', () => {
  assert.doesNotMatch(page, /<script[^>]+src=/);
  const sheets = [...page.matchAll(/<link[^>]+rel="stylesheet"[^>]*>/g)].map((m) => m[0]);
  assert.ok(sheets.every((tag) => tag.includes('https://fonts.googleapis.com/')));
});
