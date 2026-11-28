import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DICT } from '../renderer/js/i18n.js';

const dir = fileURLToPath(new URL('../renderer/js/', import.meta.url));
const files = fs.readdirSync(dir, { recursive: true }).filter((file) => file.endsWith('.js') && file.split(path.sep)[0] !== 'vendor');
const used = new Set();
for (const file of files) {
  const source = fs.readFileSync(path.join(dir, file), 'utf8');
  for (const [, key] of source.matchAll(/'([a-z]+(?:\.[a-zA-Z]+)+)'/g)) used.add(key);
}
for (const id of ['keyboard', 'mouse', 'controller']) used.add('nav.' + id);
for (const id of ['indigo', 'emerald', 'rose', 'amber', 'sky', 'violet', 'lime', 'mono']) used.add('theme.' + id);
const ignored = /^(config\.json|window\.|document\.|system\.theme)/;
for (const lang of ['de', 'en']) {
  const keys = new Set([...used, ...Object.keys(DICT[lang === 'de' ? 'en' : 'de'])]);
  const missing = [...keys].filter((key) => !ignored.test(key) && !(key in DICT[lang]));
  if (missing.length) { console.error(lang + ':', missing.join(', ')); process.exitCode = 1; }
}
console.log(Object.keys(DICT.de).length + ' translation keys');
