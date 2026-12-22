// Сборка: src/ → автономный index.html и sw.js для установки приложением. Зависимостей нет.
//   node scripts/build.mjs          собрать
//   node scripts/build.mjs --check  проверить, что собранные файлы соответствуют src/
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, extname, join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SRC = join(ROOT, 'src');
const DIRS = { styles: 'styles', html: 'html', scripts: 'js' };

const read = (file) => readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
const readManifest = () => JSON.parse(read(join(SRC, 'manifest.json')));

function listFiles(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    return entry.isDirectory() ? listFiles(path) : [path];
  });
}

function insert(text, marker, content, file) {
  if (text.split(marker).length !== 2) throw new Error(`${file}: нужна ровно одна метка ${marker.trim()}`);
  return text.replace(marker, () => content);
}

export function build() {
  const manifest = readManifest();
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

    const content = listed.map((file) => {
      const text = read(join(base, file));
      return text.endsWith('\n') ? text : text + '\n';
    }).join('');
    page = insert(page, `<!-- build:${section} -->\n`, content, 'index.template.html');
  }
  return page;
}

// Версия — хеш всего, что лежит в кеше: изменился любой файл — установленное приложение узнаёт об обновлении.
export function buildWorker(page) {
  const files = readManifest().offline;
  const worker = read(join(SRC, 'pwa', 'sw.js'));
  const hash = createHash('sha256').update(worker);
  for (const file of files) {
    const path = join(ROOT, file);
    if (file !== './' && !existsSync(path)) throw new Error(`manifest.json: нет файла ${file} из списка offline`);
    hash.update(file).update(file === './' ? page : extname(file) === '.png' ? readFileSync(path) : read(path));
  }
  const version = hash.digest('hex').slice(0, 12);
  return insert(insert(worker, "/* build:version */ ''", `'${version}'`, 'sw.js'), '/* build:files */ []', JSON.stringify(files), 'sw.js');
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const page = build();
  const outputs = { 'index.html': page, 'sw.js': buildWorker(page) };
  if (process.argv.includes('--check')) {
    const stale = Object.keys(outputs).filter((name) => !existsSync(join(ROOT, name)) || read(join(ROOT, name)) !== outputs[name]);
    if (stale.length) {
      console.error(`${stale.join(', ')}: не соответствует src/ — выполните: npm run build`);
      process.exit(1);
    }
    console.log('Собранные файлы соответствуют src/');
  } else {
    for (const [name, text] of Object.entries(outputs)) writeFileSync(join(ROOT, name), text);
    console.log(`index.html собран: ${Math.round(Buffer.byteLength(page) / 1024)} КБ; sw.js обновлён`);
  }
}
