import { chromium } from 'playwright';
const b = await chromium.launch();
const ctx = await b.newContext({ viewport: { width: 900, height: 900 } });
for (const r of ['**/*.{mp4,mov,webm}', '**://links.diypoolsandspas.com/**']) await ctx.route(r, (x) => x.abort());
for (const o of ['https://diypoolsandspas.com', 'http://localhost:4321']) {
  const p = await ctx.newPage(); await p.bringToFront();
  await p.goto(o + '/how-it-works/', { waitUntil: 'load' });
  await p.waitForTimeout(2500);
  console.log('\n' + o, await p.evaluate(() => {
    const i = document.querySelector('img.emoji');
    const cs = getComputedStyle(i);
    const pcs = getComputedStyle(i.parentElement);
    return { outer: i.outerHTML.slice(0, 160), h: cs.height, w: cs.width, fs: cs.fontSize,
      parent: i.parentElement.tagName + '.' + (i.parentElement.className || ''), parentFs: pcs.fontSize,
      grandparent: i.parentElement.parentElement.tagName + '.' + (i.parentElement.parentElement.className || '').slice(0, 40),
      natural: `${i.naturalWidth}x${i.naturalHeight}`, complete: i.complete };
  }));
  await p.close();
}
await b.close();
