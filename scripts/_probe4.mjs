import { chromium } from 'playwright';
const b = await chromium.launch();
const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } });
await ctx.route('**/*.{mp4,mov,webm}', r => r.abort());
const p = await ctx.newPage();
await p.goto('https://diypoolsandspas.com/', { waitUntil: 'load' });
await p.waitForTimeout(3500);
console.log('header children order:', await p.evaluate(() => [...document.querySelector('header').children].map(c => c.className.split(' ').filter(x=>/sticky|e-parent/.test(x)).join('|') + ' vis=' + getComputedStyle(c).visibility)));
console.log('nav count:', await p.evaluate(() => document.querySelectorAll('.elementor-nav-menu--main').length));

const sel = 'header > :not(.elementor-sticky__spacer) .elementor-nav-menu--main .menu-item-has-children';
const box = await p.locator(sel + ' > a').first().boundingBox();
console.log('box', box);
await p.mouse.move(box.x + 20, box.y + 10, { steps: 6 });
await p.mouse.move(box.x + box.width / 2, box.y + box.height / 2, { steps: 6 });
await p.waitForTimeout(1200);
const st = () => p.evaluate((s) => { const li = document.querySelector(s); const sub = li.querySelector('.sub-menu'); const r = sub.getBoundingClientRect(); return { disp: getComputedStyle(sub).display, style: sub.getAttribute('style'), rect:[r.x|0,r.y|0,r.width|0,r.height|0] }; }, sel);
console.log('hover:', await st());
// move into the gap then to a submenu item
await p.mouse.move(box.x + box.width / 2, box.y + box.height + 8, { steps: 4 });
await p.waitForTimeout(150);
console.log('in gap:', await st());
await p.mouse.move(box.x + 40, box.y + box.height + 40, { steps: 4 });
await p.waitForTimeout(300);
console.log('on submenu:', await st());
await p.mouse.move(200, 800, { steps: 10 });
await p.waitForTimeout(1200);
console.log('left:', await st());
await b.close();
