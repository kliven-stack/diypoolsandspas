import { chromium } from 'playwright';
const [path_, id, width] = [process.argv[2], process.argv[3], Number(process.argv[4] || 1440)];
const b = await chromium.launch();
const ctx = await b.newContext({ viewport: { width, height: 900 } });
for (const r of ['**/*.{mp4,mov,webm}', '**://links.diypoolsandspas.com/**', '**://*.calendly.com/**']) await ctx.route(r, (x) => x.abort());
const out = {};
for (const o of ['https://diypoolsandspas.com', 'http://localhost:4321']) {
  const p = await ctx.newPage(); await p.bringToFront();
  await p.goto(o + path_, { waitUntil: 'load' });
  await p.waitForTimeout(2500);
  out[o] = await p.evaluate((id) => {
    const el = document.querySelector(`[data-id="${id}"]`);
    if (!el) return 'missing';
    const cs = getComputedStyle(el);
    const props = {};
    for (const k of ['fontFamily','fontSize','fontWeight','lineHeight','letterSpacing','padding','margin','display','width','height','whiteSpace','textTransform']) props[k] = cs[k];
    return { ...props, rect: (r => [r.x|0,r.y|0,r.width|0,r.height|0])(el.getBoundingClientRect()),
      text: el.innerText.slice(0, 120),
      kids: [...el.children].map(c => `${c.tagName}.${(c.className||'').toString().split(' ')[0]} h=${Math.round(c.getBoundingClientRect().height)} lh=${getComputedStyle(c).lineHeight} ff=${getComputedStyle(c).fontFamily.split(',')[0]} fs=${getComputedStyle(c).fontSize} fw=${getComputedStyle(c).fontWeight}`) };
  }, id);
  await p.close();
}
const [a, c] = Object.values(out);
console.log('LIVE ', JSON.stringify(a, null, 1));
console.log('CLONE', JSON.stringify(c, null, 1));
await b.close();
