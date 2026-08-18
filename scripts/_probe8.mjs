import { chromium } from 'playwright';
const b = await chromium.launch();
const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } });
await ctx.route('**/*.{mp4,mov,webm}', r => r.abort());
const p = await ctx.newPage();
await p.goto('https://diypoolsandspas.com/', { waitUntil: 'load' });
await p.waitForTimeout(3000);
// SmartMenus only enables hover after two mousemoves <=4px apart within 300ms.
const fine = async (x, y) => { for (let i = 0; i < 6; i++) { await p.mouse.move(x + i * 2, y); await p.waitForTimeout(40); } };
await fine(300, 500);
console.log('isTouchMode now:', await p.evaluate(() => jQuery('header .elementor-nav-menu--main > ul').first().data('smartmenus').isTouchMode()));
const sel = 'header > :not(.elementor-sticky__spacer) .elementor-nav-menu--main .menu-item-has-children';
const box = await p.locator(sel + ' > a').first().boundingBox();
await fine(box.x + box.width / 2 - 6, box.y + box.height / 2);
await p.waitForTimeout(600);
const st = () => p.evaluate((s) => { const sub = document.querySelector(s + ' .sub-menu'); const r = sub.getBoundingClientRect(); return { disp: getComputedStyle(sub).display, rect: [r.x|0, r.y|0, r.width|0, r.height|0], style: sub.getAttribute('style') }; }, sel);
console.log('hover open:', await st());
// cross the gap between parent and submenu, then land on a submenu item
await fine(box.x + box.width / 2, box.y + box.height + 2);
await p.waitForTimeout(120);
console.log('in gap:', await st());
await fine(box.x + 30, box.y + box.height + 30);
await p.waitForTimeout(200);
console.log('on submenu item:', await st());
await fine(300, 700);
await p.waitForTimeout(300); console.log('after 300ms away:', (await st()).disp);
await p.waitForTimeout(500); console.log('after 800ms away:', (await st()).disp);
await b.close();
