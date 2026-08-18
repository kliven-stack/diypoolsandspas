import { readdir, readFile } from 'node:fs/promises';
import * as cheerio from 'cheerio';
const d='_extract/html';
const variants=new Map();
for (const f of (await readdir(d)).sort()) {
  const $=cheerio.load(await readFile(`${d}/${f}`,'utf8'),{decodeEntities:false});
  for (const [kind,sel] of [['header','body > header[data-elementor-type="header"]'],['footer','body > footer[data-elementor-type="footer"]']]) {
    const $e=$(sel); if(!$e.length) continue;
    const key=`${kind}-${$e.attr('data-elementor-id')}`;
    const html=$.html($e);
    if(!variants.has(key)) variants.set(key,new Map());
    const m=variants.get(key); if(!m.has(html)) m.set(html,[]); m.get(html).push(f);
  }
}
// Normalise: drop WP current-state classes + aria-current, then re-check variant count
const strip=(h)=>h
  .replace(/\s*aria-current="page"/g,'')
  .replace(/class="([^"]*)"/g,(m,c)=>{
    const kept=c.split(/\s+/).filter(x=>x && !/^(current-menu-item|current-menu-ancestor|current-menu-parent|current_page_item|current_page_ancestor|current_page_parent|page_item|page-item-\d+|elementor-item-active)$/.test(x));
    return `class="${kept.join(' ')}"`;
  });
for (const [k,m] of variants) {
  const norm=new Map();
  for (const [h,fs] of m){const n=strip(h); if(!norm.has(n))norm.set(n,[]); norm.get(n).push(...fs);}
  console.log(k,'raw',m.size,'-> normalised',norm.size);
  if(norm.size>1){
    const arr=[...norm.keys()];
    for(let i=1;i<arr.length;i++){
      const a=arr[0],b=arr[i];
      let j=0; while(j<a.length&&a[j]===b[j])j++;
      console.log('  variant',i,'pages',norm.get(b).length,'first diff @',j,'\n   A:',JSON.stringify(a.slice(j-80,j+160)),'\n   B:',JSON.stringify(b.slice(j-80,j+160)));
    }
  }
}
