import { readFile } from 'node:fs/promises';
import * as cheerio from 'cheerio';
const [f, sel, n = '1', len = '2500'] = process.argv.slice(2);
const $ = cheerio.load(await readFile(`_extract/live-dom/${f}.html`, 'utf8'));
$(sel).slice(0, +n).each((i, el) => {
  console.log($.html(el).replace(/\s+/g, ' ').slice(0, +len));
  console.log('\n---\n');
});
