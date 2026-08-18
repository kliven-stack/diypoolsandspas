import { chromium } from 'playwright';
const b = await chromium.launch();
const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } });
await ctx.route('**/*.{mp4,mov,webm}', r => r.abort());
const p = await ctx.newPage();
const added = [];
p.on('response', r => { if (/\.css/.test(r.url())) added.push(r.url()); });
await p.goto('https://diypoolsandspas.com/gallery/', { waitUntil: 'load' });
await p.waitForTimeout(3000);
const before = added.length;
await p.locator('.e-gallery-item').first().click();
await p.waitForTimeout(2500);
console.log('css after click:', added.slice(before));
console.log('lightbox dom:', await p.evaluate(() => {
  const l = document.querySelector('.elementor-lightbox, .dialog-widget');
  return l ? { cls: l.className, id: l.id, disp: getComputedStyle(l).display, pos: getComputedStyle(l).position, bg: getComputedStyle(l).backgroundColor, rect: (r => [r.x|0,r.y|0,r.width|0,r.height|0])(l.getBoundingClientRect()), html: l.outerHTML.replace(/\s+/g,' ').slice(0, 1200) } : 'none';
}));
console.log('injected styles:', await p.evaluate(() => [...document.querySelectorAll('style')].map(s => s.id || s.textContent.slice(0, 60)).slice(-6)));
await b.close();
