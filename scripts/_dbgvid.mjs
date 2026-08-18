import { chromium } from 'playwright';
const b = await chromium.launch();
const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } });
const p = await ctx.newPage();
await p.goto('http://localhost:4321/', { waitUntil: 'load' });
await p.waitForTimeout(1500);
console.log(await p.evaluate(() => [...document.querySelectorAll('.elementor-background-video-container video')].map(v => ({
  cls: v.className, src: v.getAttribute('src'), prop: v.src, parentChain: v.parentElement.parentElement.className.slice(0, 60),
}))));
console.log('settings:', await p.evaluate(() => [...document.querySelectorAll('[data-settings*="background_video_link"]')].map(e => e.getAttribute('data-settings').slice(0, 160))));
await b.close();
