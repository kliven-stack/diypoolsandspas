import { readdir, readFile } from 'node:fs/promises';
import * as cheerio from 'cheerio';
const d = '_extract/html';
for (const f of (await readdir(d)).sort()) {
  const $ = cheerio.load(await readFile(`${d}/${f}`, 'utf8'));
  const forms = $('form');
  const iframes = $('iframe');
  const htmlw = $('[data-widget_type="html.default"]');
  if (!forms.length && !iframes.length && !htmlw.length) continue;
  console.log('=====', f);
  forms.each((i, el) => console.log('  FORM action=', $(el).attr('action'), 'class=', $(el).attr('class'), 'fields=', $(el).find('input,select,textarea').map((j,x)=>$(x).attr('name')||$(x).attr('type')).get().join(',')));
  iframes.each((i, el) => console.log('  IFRAME', ($(el).attr('src')||$(el).attr('data-src')||'').slice(0,140)));
  htmlw.each((i, el) => console.log('  HTMLWIDGET:', $(el).find('.elementor-widget-container').html()?.replace(/\s+/g,' ').slice(0,600)));
}
