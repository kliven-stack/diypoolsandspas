import { chromium } from 'playwright';
const b = await chromium.launch();
const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } });
const page = await ctx.newPage();
await page.bringToFront();
await page.goto('http://localhost:4321/', { waitUntil: 'load' });
await page.waitForTimeout(800);
const parent = 'header .elementor-nav-menu--main .menu-item-has-children';
const sub = `${parent} .sub-menu`;
const shown = () => page.evaluate((s) => getComputedStyle(document.querySelector(s)).display, sub);
const fine = async (x, y) => { for (let i = 0; i < 6; i++) { await page.mouse.move(x + i * 2, y); await page.waitForTimeout(40); } };

const box = await page.locator(`${parent} > a`).first().boundingBox();
await fine(box.x + box.width / 2 - 6, box.y + box.height / 2);
await page.waitForTimeout(500);
console.log('hover open:', await shown());

await page.mouse.move(300, 700);
for (const t of [100, 200, 300, 400, 600, 900]) {
  await page.waitForTimeout(t === 100 ? 100 : 100);
  console.log(` +${t}ms:`, await shown());
}

console.log('--- click test');
console.log('before click:', await shown());
await page.locator(`${parent} > a`).first().click();
await page.waitForTimeout(400);
console.log('after click:', await shown());
await page.mouse.click(600, 700);
await page.waitForTimeout(400);
console.log('after outside click:', await shown());
await b.close();
