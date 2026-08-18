// The WordPress uploads hold ~1 GB of unprocessed camera footage (a single 291 MB
// testimonial clip). GitHub rejects files over 100 MB and the pages stall on mobile,
// so the originals are kept out of the repo in _extract/video-src/ and re-encoded to
// web-sized H.264 here. Container and filename are preserved so no markup changes.
import { readdir, mkdir, stat, readFile } from 'node:fs/promises';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import ffmpeg from 'ffmpeg-static';
import path from 'node:path';

const run = promisify(execFile);
const ROOT = new URL('..', import.meta.url).pathname;
const SRC = path.join(ROOT, '_extract/video-src');
const assets = JSON.parse(await readFile(path.join(ROOT, '_extract/assets.json'), 'utf8'));

// Map each source file back to the public/ path the markup references.
const targets = new Map();
for (const url of assets) {
  if (!/\.(mp4|mov|webm)$/i.test(url)) continue;
  const p = new URL(url).pathname;
  targets.set(path.basename(p), path.join(ROOT, 'public', p));
}

const mb = (n) => (n / 1024 / 1024).toFixed(1) + ' MB';

for (const file of (await readdir(SRC)).sort()) {
  const out = targets.get(file);
  if (!out) { console.log('skip (unreferenced)', file); continue; }
  try { await stat(out); console.log('cache', file); continue; } catch { /* encode it */ }
  await mkdir(path.dirname(out), { recursive: true });
  const src = path.join(SRC, file);
  const before = (await stat(src)).size;
  process.stdout.write(`encoding ${file} (${mb(before)})… `);
  await run(ffmpeg, [
    '-y', '-i', src,
    // 1280 wide at CRF 28 keeps these comfortably above the widths they render at
    // (the largest video box is ~800 px) while fitting GitHub's 100 MB file limit.
    '-vf', "scale='min(1280,iw)':-2",
    '-c:v', 'libx264', '-preset', 'slow', '-crf', '28', '-profile:v', 'high', '-pix_fmt', 'yuv420p',
    '-c:a', 'aac', '-b:a', '96k', '-ac', '2',
    '-movflags', '+faststart',
    out,
  ], { maxBuffer: 1 << 26 });
  const after = (await stat(out)).size;
  console.log(`→ ${mb(after)} (${Math.round((1 - after / before) * 100)}% smaller)`);
}
