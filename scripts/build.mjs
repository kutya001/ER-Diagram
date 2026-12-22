// Сборка: src/ → один автономный index.html. Зависимостей нет.
//   node scripts/build.mjs          собрать
//   node scripts/build.mjs --check  проверить, что index.html соответствует src/
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SRC = join(ROOT, 'src');
const OUT = join(ROOT, 'index.html');
const DIRS = { styles: 'styles', html: 'html', scripts: 'js' };

const read = (file) => readFileSync(file, 'utf8').replace(/\r\n/g, '\n');

function listFiles(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    return entry.isDirectory() ? listFiles(path) : [path];
  });
}

export function build() {
  const manifest = JSON.parse(read(join(SRC, 'manifest.json')));
  let page = read(join(SRC, 'index.template.html'));

  for (const [section, dir] of Object.entries(DIRS)) {
    const base = join(SRC, dir);
    const listed = manifest[section];
    const duplicate = listed.find((file, i) => listed.indexOf(file) !== i);
    if (duplicate) throw new Error(`manifest.json: ${duplicate} указан дважды`);
    const missing = listed.find((file) => !existsSync(join(base, file)));
    if (missing) throw new Error(`manifest.json: нет файла src/${dir}/${missing}`);
    const orphan = listFiles(base)
      .map((file) => relative(base, file).split(sep).join('/'))
      .find((file) => !listed.includes(file));
    if (orphan) throw new Error(`src/${dir}/${orphan} не указан в manifest.json`);

    const marker = `<!-- build:${section} -->\n`;
    if (page.split(marker).length !== 2) throw new Error(`index.template.html: нужна ровно одна метка ${marker.trim()}`);
    const content = listed.map((file) => {
      const text = read(join(base, file));
      return text.endsWith('\n') ? text : text + '\n';
    }).join('');
    page = page.replace(marker, () => content);
  }
  return page;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const page = build();
  if (process.argv.includes('--check')) {
    if (!existsSync(OUT) || read(OUT) !== page) {
      console.error('index.html не соответствует src/ — выполните: npm run build');
      process.exit(1);
    }
    console.log('index.html соответствует src/');
  } else {
    writeFileSync(OUT, page);
    console.log(`index.html собран: ${Math.round(Buffer.byteLength(page) / 1024)} КБ`);
  }
}
