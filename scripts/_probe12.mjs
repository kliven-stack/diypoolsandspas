import { chromium } from 'playwright';
const b = await chromium.launch();
const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } });
await ctx.route('**/*.{mp4,mov,webm}', r => r.abort());
for (const o of ['https://diypoolsandspas.com','http://localhost:4321']) {
  const p = await ctx.newPage(); await p.goto(o+'/', {waitUntil:'load'}); await p.waitForTimeout(3000);
  console.log(o, await p.evaluate(() => [...document.querySelectorAll('[data-id="b9e570e"]')].map(e => ({ x: e.getBoundingClientRect().x|0, dup: !!e.closest('.swiper-slide-duplicate'), parentCls: e.parentElement.className }))));
  await p.close();
}
await b.close();
