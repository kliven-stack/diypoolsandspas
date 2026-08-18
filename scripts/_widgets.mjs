import { readdir, readFile } from 'node:fs/promises';
import * as cheerio from 'cheerio';
const d = '_extract/html';
const by = new Map();
for (const f of (await readdir(d)).sort()) {
  const $ = cheerio.load(await readFile(`${d}/${f}`, 'utf8'));
  $('[data-widget_type]').each((i, el) => {
    const t = $(el).attr('data-widget_type');
    if (!by.has(t)) by.set(t, new Set());
    by.get(t).add(f);
  });
}
[...by.entries()].sort((a,b)=>b[1].size-a[1].size).forEach(([t,s]) => console.log(String(s.size).padStart(4), t, s.size<=6 ? '['+[...s].join(', ')+']' : ''));
