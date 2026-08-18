import { chromium } from 'playwright';
const b = await chromium.launch();
const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } });
const p = await ctx.newPage();
p.on('pageerror', (e) => console.log('PAGEERROR:', e.message));
await p.goto('http://localhost:4321/', { waitUntil: 'load' });
await p.waitForTimeout(1500);
console.log(await p.evaluate(() => {
  const el = document.querySelector('[data-settings*="background_video_link"]');
  const s = JSON.parse(el.getAttribute('data-settings'));
  const v = document.createElement('video');
  v.src = s.background_video_link;
  return {
    link: s.background_video_link,
    attrAfterSet: v.getAttribute('src'),
    existing: document.querySelector('.elementor-background-video-hosted').outerHTML.slice(0, 220),
  };
}));
await b.close();
