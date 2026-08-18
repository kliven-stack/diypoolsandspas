import { chromium } from 'playwright';
const b = await chromium.launch();
const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } });
await ctx.route('**/*.{mp4,mov,webm}', r => r.abort());
const p = await ctx.newPage();
await p.goto('https://diypoolsandspas.com/', { waitUntil: 'load' });
await p.waitForTimeout(3500);
const state = () => p.evaluate(() => {
  const li = document.querySelector('.elementor-nav-menu--main .menu-item-has-children');
  const sub = li.querySelector('.sub-menu'), a = li.querySelector('a');
  const r = sub.getBoundingClientRect();
  return { liCls: li.className, aExp: a.getAttribute('aria-expanded'), style: sub.getAttribute('style'), disp: getComputedStyle(sub).display, rect: [r.x|0,r.y|0,r.width|0,r.height|0] };
});
await p.locator('.elementor-nav-menu--main .menu-item-has-children > a').first().click();
await p.waitForTimeout(1000);
console.log('after click:', await state());
console.log('smartmenus opts:', await p.evaluate(() => {
  const $ = window.jQuery; if (!$) return 'no jquery';
  const ul = $('.elementor-nav-menu--main > ul');
  const sm = ul.data('smartmenus');
  return sm ? JSON.stringify(sm.opts) : 'no smartmenus data';
}));
await p.mouse.move(700, 760, { steps: 8 });
await p.waitForTimeout(1500);
console.log('after leave:', await state());
await b.close();
