import { chromium } from 'playwright';
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
await ctx.route('**/*.{mp4,mov,webm}', r => r.abort());
const page = await ctx.newPage();
await page.goto('https://diypoolsandspas.com/', { waitUntil: 'load' });
await page.waitForTimeout(3500);

const snap = (label) => page.evaluate((l) => {
  const li = document.querySelector('.elementor-nav-menu--main .menu-item-has-children');
  const sub = li && li.querySelector('.sub-menu');
  const a = li && li.querySelector('a');
  return { l,
    li: li && li.className,
    aCls: a && a.className, aExp: a && a.getAttribute('aria-expanded'),
    subCls: sub && sub.className, subStyle: sub && sub.getAttribute('style'), subHidden: sub && sub.getAttribute('aria-hidden'),
    subDisplay: sub && getComputedStyle(sub).display,
    subOpacity: sub && getComputedStyle(sub).opacity,
  };
}, label);

console.log(JSON.stringify(await snap('before'), null, 1));
await page.hover('.elementor-nav-menu--main .menu-item-has-children > a');
await page.waitForTimeout(900);
console.log(JSON.stringify(await snap('hover'), null, 1));
await page.mouse.move(700, 700);
await page.waitForTimeout(1500);
console.log(JSON.stringify(await snap('after-leave'), null, 1));

// sticky header
const sticky = async (y) => { await page.evaluate((y)=>window.scrollTo(0,y), y); await page.waitForTimeout(700);
  return page.evaluate(() => { const h=document.querySelector('header .e-con.e-parent'); return { cls: h.className, style: h.getAttribute('style'), parentStyle: h.parentElement.tagName+':'+(h.parentElement.getAttribute('style')||''), bodyPad: getComputedStyle(document.body).paddingTop }; }); };
console.log('scroll 0', JSON.stringify(await sticky(0)));
console.log('scroll 400', JSON.stringify(await sticky(400)));

await browser.close();
