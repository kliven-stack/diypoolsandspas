import { chromium } from 'playwright';
const b = await chromium.launch();
const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } });
await ctx.route('**/*.{mp4,mov,webm}', r => r.abort());
const PROPS = ['position','top','right','bottom','left','width','height','display','alignItems','justifyContent','backgroundColor','zIndex','overflow','borderRadius','boxShadow','padding','margin','maxWidth','maxHeight','pointerEvents','flexDirection'];
const dump = (sel) => (el) => {
  if (!el) return null;
  const cs = getComputedStyle(el);
  const out = { __sel: sel };
  for (const p of PROPS) out[p] = cs[p];
  return out;
};

// Lightbox
let p = await ctx.newPage(); await p.bringToFront();
await p.goto('https://diypoolsandspas.com/gallery/', { waitUntil: 'load' });
await p.waitForTimeout(3000);
await p.locator('.e-gallery-item').first().click();
await p.waitForTimeout(2500);
console.log('=== LIGHTBOX');
console.log(JSON.stringify(await p.evaluate((PROPS) => {
  const grab = (sel) => { const el = document.querySelector(sel); if (!el) return null; const cs = getComputedStyle(el); const o = {}; for (const k of PROPS) o[k] = cs[k]; return o; };
  return {
    root: grab('.elementor-lightbox'),
    content: grab('.elementor-lightbox .dialog-widget-content'),
    message: grab('.elementor-lightbox .dialog-message'),
    close: grab('.elementor-lightbox .dialog-close-button'),
    img: grab('.elementor-lightbox img'),
    imgHtml: document.querySelector('.elementor-lightbox .dialog-message')?.innerHTML.replace(/\s+/g,' ').slice(0, 500),
  };
}, PROPS), null, 1));
await p.close();

// Popup
p = await ctx.newPage(); await p.bringToFront();
await p.goto('https://diypoolsandspas.com/learn-more-first/', { waitUntil: 'load' });
await p.waitForTimeout(3000);
await p.locator('a[href*="popup"]').first().click();
await p.waitForTimeout(2000);
console.log('=== POPUP');
console.log(JSON.stringify(await p.evaluate((PROPS) => {
  const grab = (sel) => { const el = document.querySelector(sel); if (!el) return null; const cs = getComputedStyle(el); const o = {}; for (const k of PROPS) o[k] = cs[k]; return o; };
  const modal = document.querySelector('.elementor-popup-modal');
  return {
    root: grab('.elementor-popup-modal'),
    content: grab('.elementor-popup-modal .dialog-widget-content'),
    message: grab('.elementor-popup-modal .dialog-message'),
    rect: modal && (r => [r.x|0, r.y|0, r.width|0, r.height|0])(modal.getBoundingClientRect()),
    contentRect: (r => [r.x|0, r.y|0, r.width|0, r.height|0])(document.querySelector('.elementor-popup-modal .dialog-widget-content').getBoundingClientRect()),
  };
}, PROPS), null, 1));
await b.close();
