import { chromium } from 'playwright';
const b = await chromium.launch();
const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } });
await ctx.route('**/*.{mp4,mov,webm}', r => r.abort());

// --- popup
let p = await ctx.newPage();
await p.goto('https://diypoolsandspas.com/learn-more-first/', { waitUntil: 'load' });
await p.waitForTimeout(3500);
console.log('popup before:', await p.evaluate(() => {
  const e = document.querySelector('.elementor-location-popup');
  if (!e) return 'no .elementor-location-popup';
  return { attrs: [...e.attributes].map(a => a.name + '=' + a.value.slice(0, 60)), parentTag: e.parentElement.tagName + '.' + e.parentElement.className, disp: getComputedStyle(e).display, ancestors: (() => { let x = e, out = []; while ((x = x.parentElement) && out.length < 5) out.push(x.tagName + '.' + x.className); return out; })() };
}));
await p.locator('a[href*="popup%3Aopen"], a[href*="popup:open"]').first().click().catch(e => console.log('click fail', e.message));
await p.waitForTimeout(1500);
console.log('popup after:', await p.evaluate(() => {
  const m = document.querySelector('.elementor-popup-modal');
  return m ? { outer: m.outerHTML.slice(0, 900), disp: getComputedStyle(m).display, bodyCls: document.body.className.split(' ').filter(c=>/popup|modal|open/.test(c)) } : 'no modal';
}));
await p.close();

// --- countdown + background video
p = await ctx.newPage();
await p.goto('https://diypoolsandspas.com/live-event-thank-you/', { waitUntil: 'load' });
await p.waitForTimeout(3000);
console.log('countdown:', await p.evaluate(() => {
  const c = document.querySelector('.elementor-countdown-wrapper');
  return c ? c.outerHTML.replace(/\s+/g, ' ').slice(0, 900) : 'none';
}));
await p.close();

p = await ctx.newPage();
await p.goto('https://diypoolsandspas.com/', { waitUntil: 'load' });
await p.waitForTimeout(3500);
console.log('bg video:', await p.evaluate(() => {
  const c = document.querySelector('.elementor-background-video-container');
  return c ? { outer: c.outerHTML.replace(/\s+/g,' ').slice(0, 600), parentCls: c.parentElement.className } : 'none';
}));
console.log('bg video raw parent settings:', await p.evaluate(() => {
  const el = document.querySelector('[data-settings*="background_video_link"]');
  return el ? { cls: el.className, firstChild: el.firstElementChild?.className } : 'none';
}));
await b.close();
