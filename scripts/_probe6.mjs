import { chromium } from 'playwright';
const b = await chromium.launch();
const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } });
await ctx.route('**/*.{mp4,mov,webm}', r => r.abort());
const p = await ctx.newPage();
await p.goto('https://diypoolsandspas.com/', { waitUntil: 'load' });
await p.waitForTimeout(3500);
await p.mouse.move(200, 500, { steps: 5 }); await p.waitForTimeout(300);
await p.mouse.move(400, 400, { steps: 5 }); await p.waitForTimeout(300);
const sel = 'header > :not(.elementor-sticky__spacer) .elementor-nav-menu--main .menu-item-has-children > a';
const box = await p.locator(sel).first().boundingBox();
await p.mouse.move(box.x + box.width/2, box.y + box.height/2, { steps: 10 });
await p.waitForTimeout(1500);
console.log(await p.evaluate((s) => {
  const a = document.querySelector(s);
  return { isHover: a.matches(':hover'), liHover: a.parentElement.matches(':hover'), touch: navigator.maxTouchPoints, hasTouchEvents: 'ontouchstart' in window,
    smIsTouch: window.jQuery && jQuery.SmartMenus ? { isTouchMode: jQuery.SmartMenus.isTouchMode, hasTouchEvents: jQuery.SmartMenus.hasTouchEvents } : null };
}, sel));
await b.close();
