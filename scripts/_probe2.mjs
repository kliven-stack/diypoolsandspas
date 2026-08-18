import { chromium } from 'playwright';
const b = await chromium.launch();
const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } });
await ctx.route('**/*.{mp4,mov,webm}', r => r.abort());
const p = await ctx.newPage();
await p.goto('https://diypoolsandspas.com/', { waitUntil: 'load' });
await p.waitForTimeout(3500);
console.log('spacer:', await p.evaluate(() => {
  const s = document.querySelector('.elementor-sticky__spacer');
  return s ? { cls: s.className, style: s.getAttribute('style'), h: s.getBoundingClientRect().height } : null;
}));
const box = await p.locator('.elementor-nav-menu--main .menu-item-has-children > a').first().boundingBox();
console.log('anchor box', box);
await p.mouse.move(box.x + box.width / 2, box.y + box.height / 2, { steps: 12 });
await p.waitForTimeout(1200);
console.log('hover state:', await p.evaluate(() => {
  const li = document.querySelector('.elementor-nav-menu--main .menu-item-has-children');
  const sub = li.querySelector('.sub-menu'), a = li.querySelector('a');
  const r = sub.getBoundingClientRect();
  return { aCls: a.className, aExp: a.getAttribute('aria-expanded'), subCls: sub.className, subStyle: sub.getAttribute('style'), hidden: sub.getAttribute('aria-hidden'), disp: getComputedStyle(sub).display, rect: [r.x|0, r.y|0, r.width|0, r.height|0] };
}));
await p.mouse.move(700, 760, { steps: 10 });
await p.waitForTimeout(1600);
console.log('after leave:', await p.evaluate(() => {
  const sub = document.querySelector('.elementor-nav-menu--main .sub-menu');
  return { disp: getComputedStyle(sub).display, style: sub.getAttribute('style') };
}));
await b.close();
