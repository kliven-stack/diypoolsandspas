import { chromium } from 'playwright';
const b = await chromium.launch();
const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } });
await ctx.route('**/*.{mp4,mov,webm}', r => r.abort());
const p = await ctx.newPage();
await p.goto('https://diypoolsandspas.com/', { waitUntil: 'load' });
await p.waitForTimeout(3000);
await p.mouse.move(300, 500, { steps: 8 }); await p.waitForTimeout(500);
console.log(await p.evaluate(() => {
  const $ = window.jQuery;
  const ul = $('header .elementor-nav-menu--main > ul').first();
  const sm = ul.data('smartmenus');
  const li = ul.find('.menu-item-has-children').first();
  const out = { isTouchMode: sm.isTouchMode(), isCollapsible: sm.isCollapsible(), disabled: sm.disabled, wasCollapsible: sm.wasCollapsible };
  // force a synthetic activate to confirm the machinery works
  sm.itemActivate(li.children('a').first());
  out.afterActivate = getComputedStyle(li.find('.sub-menu')[0]).display;
  return out;
}));
await b.close();
