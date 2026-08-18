import { chromium } from 'playwright';
const b = await chromium.launch();
const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } });
await ctx.route('**/*.{mp4,mov,webm}', r => r.abort());
for (const o of ['https://diypoolsandspas.com', 'http://localhost:4321']) {
  const p = await ctx.newPage(); await p.bringToFront();
  await p.goto(o + '/learn-more-first/', { waitUntil: 'load' });
  await p.waitForTimeout(3000);
  console.log('\n' + o, await p.evaluate(() => {
    const h = document.querySelector('[data-id="de9cafe"] h1');
    return { html: h.innerHTML, emojiImgs: document.querySelectorAll('img.emoji').length,
      imgAttrs: [...document.querySelectorAll('img.emoji')].slice(0,1).map(i => i.outerHTML) };
  }));
  await p.close();
}
await b.close();
