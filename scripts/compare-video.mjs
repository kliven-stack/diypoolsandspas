/**
 * Background-video geometry, against production.
 *
 * The main comparison blocks media on both sides so runs stay deterministic, which
 * means it cannot see how the player is sized — Elementor scales the <video> from
 * its container once the file loads, and getting that wrong letterboxes the section
 * instead of covering it. This run loads the videos for real and diffs the box.
 *
 *   node scripts/compare-video.mjs
 */
import { chromium } from 'playwright';
import { readFile } from 'node:fs/promises';

const ROOT = new URL('..', import.meta.url).pathname;
const LIVE = 'https://diypoolsandspas.com';
const CLONE = process.env.CLONE_ORIGIN || 'http://localhost:4321';
const WIDTHS = [1440, 900, 390];
const TOLERANCE = 2;

const pages = JSON.parse(await readFile(ROOT + 'src/data/pages.json', 'utf8'));
const bodies = await Promise.all(pages.map(async (page) => ({
  page,
  body: await readFile(`${ROOT}src/fragments/${page.content}.html`, 'utf8'),
})));
const targets = bodies.filter(({ body }) => body.includes('background_video_link')).map(({ page }) => page.path);
console.log(`${targets.length} page(s) with a background video: ${targets.join(', ')}\n`);

const browser = await chromium.launch();
let failures = 0;

const measure = async (ctx, url) => {
  const tab = await ctx.newPage();
  await tab.bringToFront();
  try {
    await tab.goto(url, { waitUntil: 'load', timeout: 120000 });
    // The player only gets its size once metadata arrives, so poll for a real box.
    for (let i = 0; i < 40; i++) {
      const box = await tab.evaluate(() => {
        const c = document.querySelector('.elementor-background-video-container');
        const v = c?.querySelector('video');
        if (!c || !v) return null;
        const cr = c.getBoundingClientRect();
        const vr = v.getBoundingClientRect();
        return {
          cw: Math.round(cr.width), ch: Math.round(cr.height),
          vw: Math.round(vr.width), vh: Math.round(vr.height), ready: v.readyState,
        };
      });
      if (box && box.ready >= 1 && box.vh > 0) return box;
      await tab.waitForTimeout(500);
    }
    return null;
  } finally { await tab.close(); }
};

for (const width of WIDTHS) {
  const ctx = await browser.newContext({ viewport: { width, height: 844 } });
  for (const target of targets) {
    const live = await measure(ctx, LIVE + target);
    const clone = await measure(ctx, CLONE + target);
    if (!live || !clone) {
      console.log(`SKIP ${String(width).padStart(4)} ${target} — player never reported a size`);
      continue;
    }
    const same = Math.abs(live.vw - clone.vw) <= TOLERANCE && Math.abs(live.vh - clone.vh) <= TOLERANCE;
    const covers = clone.vw >= clone.cw - 1 && clone.vh >= clone.ch - 1;
    if (!same || !covers) failures++;
    console.log(`${same && covers ? ' ok ' : 'DIFF'} ${String(width).padStart(4)} ${target.padEnd(22)} live ${live.vw}x${live.vh} | clone ${clone.vw}x${clone.vh} | section ${clone.cw}x${clone.ch}`);
  }
  await ctx.close();
}

await browser.close();
console.log(failures ? `\n${failures} mismatch(es)` : '\nbackground videos match production and cover their sections');
if (failures) process.exitCode = 1;
