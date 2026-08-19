import { chromium } from 'playwright';
const width = Number(process.argv[2] || 390);
const b = await chromium.launch();
const ctx = await b.newContext({ viewport: { width, height: 844 }, deviceScaleFactor: 2 });
for (const o of ['https://diypoolsandspas.com', 'http://localhost:4321']) {
  const p = await ctx.newPage();
  await p.bringToFront();
  await p.goto(o + '/', { waitUntil: 'load' });
  await p.waitForTimeout(6000);
  console.log('\n=== ' + o, await p.evaluate(() => {
    const section = document.querySelector('[data-settings*="background_video_link"]');
    const container = section?.querySelector('.elementor-background-video-container');
    const video = container?.querySelector('video');
    const box = (el) => el ? (r => ({ x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) }))(el.getBoundingClientRect()) : null;
    const style = (el, props) => { if (!el) return null; const cs = getComputedStyle(el); const o = {}; for (const k of props) o[k] = cs[k]; return o; };
    return {
      section: box(section),
      sectionCls: section?.className,
      container: box(container),
      containerStyle: style(container, ['position','top','left','width','height','overflow','zIndex','display']),
      video: box(video),
      videoStyle: style(video, ['position','top','left','width','height','objectFit','transform','minWidth','minHeight','maxWidth','visibility','display']),
      videoState: video ? { src: video.getAttribute('src'), readyState: video.readyState, paused: video.paused, vw: video.videoWidth, vh: video.videoHeight } : null,
    };
  }));
  await p.close();
}
await b.close();
