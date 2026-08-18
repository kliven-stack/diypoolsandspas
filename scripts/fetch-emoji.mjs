// WordPress's emoji script rewrites emoji characters into <img class="emoji">
// pointing at s.w.org, which changes line-box heights. Rather than re-derive
// Twemoji's filename rules, read the mapping straight off the live pages that
// contain emoji, then mirror the SVGs locally.
import { readdir, readFile, writeFile, mkdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { chromium } from 'playwright';
import path from 'node:path';

const ROOT = new URL('..', import.meta.url).pathname;
const FRAG = path.join(ROOT, 'src/fragments');
const OUT = path.join(ROOT, 'public/wp/emoji');
const MAP = path.join(ROOT, '_extract/emoji-map.json');

const pages = JSON.parse(await readFile(path.join(ROOT, 'src/data/pages.json'), 'utf8'));
const hasEmoji = /\p{Extended_Pictographic}|[←-⇿⬀-⯿✀-➿]/u;

const targets = [];
for (const page of pages) {
  const html = await readFile(path.join(FRAG, `${page.content}.html`), 'utf8');
  if (hasEmoji.test(html)) targets.push(page.path);
}
console.log(`${targets.length} pages contain emoji-like characters`);

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
await ctx.route('**/*.{mp4,mov,webm}', (r) => r.abort());

const map = existsSync(MAP) ? JSON.parse(await readFile(MAP, 'utf8')) : {};
for (const target of targets) {
  const page = await ctx.newPage();
  await page.bringToFront();
  await page.goto('https://diypoolsandspas.com' + target, { waitUntil: 'load', timeout: 90000 });
  await page.waitForTimeout(2500);
  const found = await page.evaluate(() =>
    [...document.querySelectorAll('img.emoji')].map((i) => ({ alt: i.getAttribute('alt'), src: i.getAttribute('src') })));
  for (const { alt, src } of found) map[alt] = src;
  console.log(`${target} → ${found.length} replaced`);
  await page.close();
}
await browser.close();

await writeFile(MAP, JSON.stringify(map, null, 2));
await mkdir(OUT, { recursive: true });
for (const src of new Set(Object.values(map))) {
  const file = path.join(OUT, path.basename(src));
  if (existsSync(file)) continue;
  for (let attempt = 1; ; attempt++) {
    try {
      const res = await fetch(src, { headers: { 'user-agent': 'Mozilla/5.0' } });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      await writeFile(file, Buffer.from(await res.arrayBuffer()));
      console.log('downloaded', path.basename(src));
      break;
    } catch (err) {
      if (attempt >= 4) { console.warn('FAILED', src, String(err)); break; }
      await new Promise((r) => setTimeout(r, 800 * attempt));
    }
  }
}
console.log(`${Object.keys(map).length} emoji mapped`);
