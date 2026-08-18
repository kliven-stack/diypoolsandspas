import { readdir, readFile } from 'node:fs/promises';
import * as cheerio from 'cheerio';
const d='_extract/html';
const seen=new Map();
for (const f of (await readdir(d)).sort()) {
  const $=cheerio.load(await readFile(`${d}/${f}`,'utf8'),{decodeEntities:false});
  for (const kind of ['header','footer']) {
    const $e=$(`body > ${kind}[data-elementor-type="${kind}"]`);
    if(!$e.length) continue;
    const id=$e.attr('data-elementor-id');
    const html=$.html($e);
    const key=`${kind}-${id}`;
    if(!seen.has(key)) seen.set(key,new Map());
    const m=seen.get(key);
    if(!m.has(html)) m.set(html,[]);
    m.get(html).push(f);
  }
}
for (const [k,m] of seen) {
  console.log(k, 'variants:', m.size, 'lengths:', [...m.keys()].map(h=>h.length).join(','));
  const arr=[...m.entries()];
  if (m.size>1 && m.size<8) arr.forEach(([h,fs])=>console.log('   ',fs.length,'pages e.g.',fs[0]));
}
// show class diff between two header variants
const hm=[...seen.get('header-162').entries()];
const cls=(h)=>new Set((h.match(/class="[^"]*"/g)||[]).join(' ').split(/[\s"]+/));
const a=cls(hm[0][0]),b=cls(hm[1]?hm[1][0]:hm[0][0]);
console.log('only in A:',[...a].filter(x=>!b.has(x)));
console.log('only in B:',[...b].filter(x=>!a.has(x)));
