import { chromium } from 'playwright';
const b = await chromium.launch();
const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } });
await ctx.route('**/*.{mp4,mov,webm}', r => r.abort());
for (const origin of ['https://diypoolsandspas.com', 'http://localhost:4321']) {
  const p = await ctx.newPage();
  await p.goto(origin + '/', { waitUntil: 'load' });
  await p.waitForTimeout(3500);
  console.log(origin, await p.evaluate(() => {
    const root = document.querySelector('.e-n-carousel');
    const wrap = root.querySelector('.swiper-wrapper');
    const slides = [...wrap.children];
    return {
      rootW: root.clientWidth, rootBox: root.getBoundingClientRect().width,
      slideW: slides.map(s => s.getBoundingClientRect().width).slice(0, 3),
      count: slides.length,
      transform: wrap.style.transform,
      firstX: slides[0].getBoundingClientRect().x | 0,
      activeX: (slides.find(s => s.classList.contains('swiper-slide-active')) || {}).getBoundingClientRect?.().x | 0,
    };
  }));
  await p.close();
}
await b.close();
