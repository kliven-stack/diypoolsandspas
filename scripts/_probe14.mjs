import { chromium } from 'playwright';
const b = await chromium.launch();
const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } });
await ctx.route('**/*.{mp4,mov,webm}', r => r.abort());
const p = await ctx.newPage();
await p.bringToFront();
await p.goto('http://localhost:4321/', { waitUntil: 'load' });
await p.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
await p.waitForTimeout(1200);
await p.evaluate(() => window.scrollTo(0, 0));
await p.waitForTimeout(800);
console.log('pre-reset', await p.evaluate(() => {
  const r = document.querySelector('.e-n-carousel');
  return { has: !!r.eCarousel, tf: r.querySelector('.swiper-wrapper').style.transform };
}));
await p.evaluate(() => {
  for (const el of document.querySelectorAll('.e-n-carousel')) {
    if (el.swiper) { el.swiper.autoplay?.stop(); el.swiper.slideToLoop(0, 0); }
    else if (el.eCarousel) el.eCarousel.reset();
  }
});
await p.waitForTimeout(250);
console.log('post-reset', await p.evaluate(() => {
  const r = document.querySelector('.e-n-carousel');
  const wrap = r.querySelector('.swiper-wrapper');
  const real = [...document.querySelectorAll('[data-id="3b37b4c"]')].filter(e => !e.closest('.swiper-slide-duplicate'));
  return { tf: wrap.style.transform, dur: wrap.style.transitionDuration, realX: real.map(e => e.getBoundingClientRect().x | 0), n: wrap.children.length,
    slideCls: [...wrap.children].map(s => s.className.replace('swiper-slide ', '')) };
}));
await b.close();
