import { chromium } from 'playwright';
const b = await chromium.launch();
for (const origin of ['https://diypoolsandspas.com', 'http://localhost:4321']) {
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } });
  await ctx.route('**/*.{mp4,mov,webm}', r => r.abort());
  const page = await ctx.newPage();
  await page.bringToFront();
  await page.goto(origin + '/', { waitUntil: 'load' });
  await page.waitForTimeout(3000);
  const parent = 'header > :not(.elementor-sticky__spacer) .elementor-nav-menu--main .menu-item-has-children';
  const sub = `${parent} .sub-menu`;
  const shown = () => page.evaluate((s) => getComputedStyle(document.querySelector(s)).display, sub);
  const fine = async (x, y) => { for (let i = 0; i < 6; i++) { await page.mouse.move(x + i * 2, y); await page.waitForTimeout(40); } };
  await fine(300, 500);
  const box = await page.locator(`${parent} > a`).first().boundingBox();
  await fine(box.x + box.width / 2 - 6, box.y + box.height / 2);
  await page.waitForTimeout(500);
  const afterHover = await shown();
  await page.mouse.down(); await page.mouse.up();
  await page.waitForTimeout(400);
  const afterClick = await shown();
  await page.mouse.down(); await page.mouse.up();
  await page.waitForTimeout(400);
  const afterSecondClick = await shown();
  console.log(origin, { afterHover, afterClick, afterSecondClick });
  await ctx.close();
}
await b.close();
