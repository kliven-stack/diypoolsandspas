import { readdir, readFile } from 'node:fs/promises';
const d = '_extract/html';
const urls = new Set();
for (const f of await readdir(d)) {
  const h = await readFile(`${d}/${f}`, 'utf8');
  for (const m of h.matchAll(/https:\/\/diypoolsandspas\.com\/wp-content\/uploads\/[^\s"'<>)\\]+/g)) urls.add(m[1] ?? m[0]);
  for (const m of h.matchAll(/https:\/\/[^\s"'<>)\\]+\.(?:jpe?g|png|gif|svg|webp|avif|mp4|webm|pdf)/gi)) urls.add(m[0]);
}
const hosts = {};
for (const u of urls) { const h = new URL(u).host; (hosts[h] ??= []).push(u); }
for (const [h, list] of Object.entries(hosts)) console.log(list.length, h);
console.log('total', urls.size);
const ext = {};
for (const u of urls) { const e = (u.match(/\.(\w+)$/)||[])[1]?.toLowerCase(); ext[e]=(ext[e]||0)+1; }
console.log(ext);
console.log('non-diy sample:', Object.entries(hosts).filter(([h])=>h!=='diypoolsandspas.com').flatMap(([h,l])=>l.slice(0,6)));
