import { chromium } from 'playwright';
const b = await chromium.launch();
const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } });
await ctx.route('**/*.{mp4,mov,webm}', r => r.abort());
for (const o of ['https://diypoolsandspas.com', 'http://localhost:4321']) {
  const p = await ctx.newPage(); await p.bringToFront();
  await p.goto(o + '/gallery/', { waitUntil: 'load' });
  await p.waitForTimeout(3000);
  await p.locator('.e-gallery-item').first().click();
  await p.waitForTimeout(2500);
  console.log('\n=== ' + o, await p.evaluate(() => {
    const grab = (sel) => {
      const el = document.querySelector(sel);
      if (!el) return null;
      const cs = getComputedStyle(el);
      const r = el.getBoundingClientRect();
      return { box: [Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height)],
        color: cs.color, fill: cs.fill, fontSize: cs.fontSize, opacity: cs.opacity, display: cs.display,
        position: cs.position, top: cs.top, right: cs.right, zIndex: cs.zIndex };
    };
    return {
      close: grab('.elementor-lightbox .dialog-close-button'),
      closeSvg: grab('.elementor-lightbox .dialog-close-button svg'),
      closeHtml: document.querySelector('.elementor-lightbox .dialog-close-button')?.outerHTML.replace(/\s+/g,' ').slice(0, 220),
      prev: grab('.elementor-lightbox .elementor-swiper-button-prev'),
      next: grab('.elementor-lightbox .elementor-swiper-button-next'),
      nextHtml: document.querySelector('.elementor-lightbox .elementor-swiper-button-next')?.outerHTML.replace(/\s+/g,' ').slice(0, 220),
    };
  }));
  await p.close();
}
await b.close();
