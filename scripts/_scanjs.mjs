import { readdir, readFile } from 'node:fs/promises';
import * as cheerio from 'cheerio';
const d = '_extract/html';
const ext = new Map(), inline = new Map();
for (const f of (await readdir(d)).sort()) {
  const $ = cheerio.load(await readFile(`${d}/${f}`, 'utf8'), { decodeEntities: false });
  const regions = $('body > header[data-elementor-type], body > footer[data-elementor-type], body > div[data-elementor-type], body > main#content');
  regions.find('script').each((i, el) => {
    const src = $(el).attr('src');
    const key = src || ($(el).html() || '').replace(/\s+/g, ' ').slice(0, 90);
    const map = src ? ext : inline;
    if (!map.has(key)) map.set(key, new Set());
    map.get(key).add(f);
  });
}
console.log('=== external scripts inside regions');
for (const [k, v] of ext) console.log(` ${v.size} pages  ${k.slice(0, 120)}`);
console.log('=== inline scripts inside regions');
for (const [k, v] of inline) console.log(` ${v.size} pages  ${k.slice(0, 120)}`);
