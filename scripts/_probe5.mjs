import { chromium } from 'playwright';
const b = await chromium.launch();

async function run(width, height) {
  const ctx = await b.newContext({ viewport: { width, height } });
  await ctx.route('**/*.{mp4,mov,webm}', r => r.abort());
  const p = await ctx.newPage();
  await p.goto('https://diypoolsandspas.com/', { waitUntil: 'load' });
  await p.waitForTimeout(3500);
  console.log(`\n===== ${width}x${height}`);
  const vis = (s) => p.evaluate((s) => { const e = document.querySelector(s); if (!e) return null; const r = e.getBoundingClientRect(); return { disp: getComputedStyle(e).display, rect: [r.x|0,r.y|0,r.width|0,r.height|0], cls: e.className, style: e.getAttribute('style') }; }, s);

  const toggleSel = 'header > :not(.elementor-sticky__spacer) .elementor-menu-toggle';
  console.log('toggle visible:', await vis(toggleSel));
  const dd = 'header > :not(.elementor-sticky__spacer) nav.elementor-nav-menu--dropdown';
  console.log('dropdown nav:', await vis(dd));

  if (width < 1025) {
    await p.locator(toggleSel).click();
    await p.waitForTimeout(700);
    console.log('AFTER TOGGLE  toggle:', await vis(toggleSel));
    console.log('AFTER TOGGLE  dropdown:', await vis(dd));
    console.log('AFTER TOGGLE  body/html cls:', await p.evaluate(() => [document.body.className, document.documentElement.className]));
    // open a submenu inside the mobile panel
    const sub = dd + ' .menu-item-has-children';
    await p.locator(sub + ' > a').first().click();
    await p.waitForTimeout(600);
    console.log('AFTER SUBCLICK:', await vis(sub + ' .sub-menu'));
    await p.locator(toggleSel).click();
    await p.waitForTimeout(600);
    console.log('AFTER CLOSE dropdown:', await vis(dd));
  } else {
    const par = 'header > :not(.elementor-sticky__spacer) .elementor-nav-menu--main .menu-item-has-children';
    await p.locator(par + ' > a').first().click();
    await p.waitForTimeout(500);
    console.log('open:', await vis(par + ' .sub-menu'));
    await p.locator(par + ' > a').first().click();
    await p.waitForTimeout(500);
    console.log('2nd click:', await vis(par + ' .sub-menu'));
    await p.locator(par + ' > a').first().click();
    await p.waitForTimeout(400);
    await p.mouse.click(600, 700);
    await p.waitForTimeout(500);
    console.log('after outside click:', await vis(par + ' .sub-menu'));
  }
  await ctx.close();
}
await run(1440, 900);
await run(900, 800);
await run(390, 844);
await b.close();
