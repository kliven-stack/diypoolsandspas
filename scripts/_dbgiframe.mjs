import { chromium } from 'playwright';
const b = await chromium.launch();
const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } });
for (const r of ['**/*.{mp4,mov,webm}', '**://links.diypoolsandspas.com/**']) await ctx.route(r, (x) => x.abort());
for (const o of ['https://diypoolsandspas.com', 'http://localhost:4321']) {
  const p = await ctx.newPage(); await p.bringToFront();
  await p.goto(o + '/calculator/', { waitUntil: 'load' });
  await p.waitForTimeout(2500);
  console.log('\n' + o, await p.evaluate(() => {
    const w = document.querySelector('[data-id="2b116de"]');
    const f = w.querySelector('iframe');
    const cs = f && getComputedStyle(f);
    const wcs = getComputedStyle(w);
    return {
      widgetH: Math.round(w.getBoundingClientRect().height),
      widgetPad: wcs.padding, widgetH2: wcs.height, widgetDisplay: wcs.display,
      iframe: f ? { h: Math.round(f.getBoundingClientRect().height), cssH: cs.height, cssW: cs.width, style: f.getAttribute('style'), dataH: f.getAttribute('data-height') } : null,
      containerH: Math.round(w.querySelector('.elementor-widget-container')?.getBoundingClientRect().height ?? -1),
      innerHTML: w.innerHTML.replace(/\s+/g, ' ').slice(0, 300),
    };
  }));
  await p.close();
}
await b.close();
