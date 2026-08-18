import { chromium } from 'playwright';
const [path_, width] = [process.argv[2], Number(process.argv[3] || 900)];
const b = await chromium.launch();
const ctx = await b.newContext({ viewport: { width, height: 900 } });
for (const r of ['**/*.{mp4,mov,webm}', '**://links.diypoolsandspas.com/**', '**://*.calendly.com/**', '**://calendly.com/**']) await ctx.route(r, (x) => x.abort());
const out = {};
for (const o of ['https://diypoolsandspas.com', 'http://localhost:4321']) {
  const p = await ctx.newPage(); await p.bringToFront();
  await p.goto(o + path_, { waitUntil: 'load' });
  await p.evaluate(() => document.fonts.ready);
  await p.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await p.waitForTimeout(1500);
  await p.evaluate(() => window.scrollTo(0, 0));
  await p.waitForTimeout(800);
  out[o] = await p.evaluate(() => {
    const res = {};
    let i = 0;
    document.querySelectorAll('main, section, div, p, h1, h2, h3, iframe, img, ul, li').forEach((el) => {
      const r = el.getBoundingClientRect();
      const key = `${el.tagName}#${i++}|${(el.getAttribute('data-id') || (el.className || '').toString().split(' ').slice(0, 2).join('.')).slice(0, 40)}`;
      res[key] = Math.round(r.height);
    });
    return res;
  });
  await p.close();
}
const [a, c] = Object.values(out);
const keys = Object.keys(a);
console.log('nodes:', keys.length, Object.keys(c).length);
let shown = 0;
for (const k of keys) {
  if (c[k] === undefined) { console.log('MISSING', k); continue; }
  if (Math.abs(a[k] - c[k]) > 3 && shown++ < 25) console.log(`${k}  live=${a[k]} clone=${c[k]}`);
}
await b.close();
