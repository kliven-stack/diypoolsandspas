import { chromium } from 'playwright';
const b = await chromium.launch();
const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } });
await ctx.route('**/*.{mp4,mov,webm}', r => r.abort());
for (const o of ['https://diypoolsandspas.com', 'http://localhost:4321']) {
  const p = await ctx.newPage();
  await p.goto(o + '/', { waitUntil: 'load' });
  const snap = (l) => p.evaluate((l) => {
    const root = document.querySelector('.e-n-carousel');
    const el = document.querySelector('[data-id="3b37b4c"]');
    const wrap = root.querySelector('.swiper-wrapper');
    return { l, rootX: root.getBoundingClientRect().x | 0, rootW: root.clientWidth, elX: el.getBoundingClientRect().x | 0, tf: wrap.style.transform, slideW: wrap.children[0].getBoundingClientRect().width | 0, n: wrap.children.length };
  }, l);
  console.log(o);
  console.log(' ', await snap('afterload'));
  await p.evaluate(() => { for (const el of document.querySelectorAll('.e-n-carousel')) { if (el.swiper) { el.swiper.autoplay?.stop(); el.swiper.slideToLoop(0, 0); } else if (el.eCarousel) el.eCarousel.reset(); } });
  console.log(' ', await snap('afterreset'));
  await p.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await p.waitForTimeout(1200);
  await p.evaluate(() => window.scrollTo(0, 0));
  await p.waitForTimeout(800);
  console.log(' ', await snap('afterscroll'));
  await p.close();
}
await b.close();
