import { readFile } from 'node:fs/promises';
import * as cheerio from 'cheerio';
for (const f of process.argv.slice(2)) {
  const $ = cheerio.load(await readFile(`_extract/html/${f}`, 'utf8'));
  console.log('=====', f);
  $('body').children().each((i, el) => {
    const $e = $(el);
    console.log(' ', el.tagName, '|', ($e.attr('class')||'').slice(0,80), '|', $e.attr('data-elementor-type')||'', '|', $e.attr('id')||'', '|len', $.html($e).length);
  });
}
