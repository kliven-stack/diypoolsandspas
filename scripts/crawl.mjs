// Crawl the live WordPress site: fetch every page in wp-sitemap plus anything
// linked from a crawled page on the same host. Saves raw HTML to _extract/html/
// and a manifest of what was found.
import { mkdir, writeFile, readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';

const ORIGIN = 'https://diypoolsandspas.com';
const OUT = new URL('../_extract/', import.meta.url).pathname;
const UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function get(url, { tries = 4 } = {}) {
  for (let i = 0; i < tries; i++) {
    try {
      const res = await fetch(url, { headers: { 'user-agent': UA, accept: 'text/html,application/xhtml+xml,application/xml' }, redirect: 'follow' });
      const body = await res.text();
      return { status: res.status, url: res.url, body, type: res.headers.get('content-type') || '' };
    } catch (err) {
      if (i === tries - 1) return { status: 0, url, body: '', type: '', error: String(err) };
      await sleep(800 * (i + 1));
    }
  }
}

// slug for a URL path: "/" -> "index", "/blog/foo/" -> "blog__foo"
export const slugOf = (pathname) => {
  const p = pathname.replace(/^\/+|\/+$/g, '');
  return p === '' ? 'index' : p.replace(/\//g, '__');
};

const norm = (u) => {
  try {
    const url = new URL(u, ORIGIN);
    if (url.origin !== ORIGIN) return null;
    if (/\.(jpe?g|png|gif|svg|webp|avif|pdf|mp4|zip|css|js|xml|ico)$/i.test(url.pathname)) return null;
    if (/^\/(wp-admin|wp-json|wp-content|wp-includes|feed)/.test(url.pathname)) return null;
    if (url.pathname.includes('/feed')) return null;
    url.hash = '';
    url.search = '';
    if (!url.pathname.endsWith('/')) url.pathname += '/';
    return url.href;
  } catch { return null; }
};

async function sitemapUrls() {
  const idx = await get(`${ORIGIN}/wp-sitemap.xml`);
  const maps = [...idx.body.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  const urls = new Set();
  for (const m of maps) {
    const r = await get(m);
    for (const u of [...r.body.matchAll(/<loc>([^<]+)<\/loc>/g)].map((x) => x[1])) {
      const n = norm(u);
      if (n) urls.add(n);
    }
  }
  return [...urls];
}

const run = async () => {
  await mkdir(path.join(OUT, 'html'), { recursive: true });
  const seeds = await sitemapUrls();
  // Extra roots WordPress serves that the sitemap omits.
  const extras = ['/blog/', '/blog/category/uncategorized/', '/blog/author/blendmode/'].map((p) => ORIGIN + p);
  const queue = [...new Set([...seeds, ...extras])];
  const seen = new Set(queue);
  const manifest = [];

  for (let i = 0; i < queue.length; i++) {
    const url = queue[i];
    const file = path.join(OUT, 'html', slugOf(new URL(url).pathname) + '.html');
    let res;
    if (existsSync(file) && !process.env.FORCE) {
      res = { status: 200, url, body: await readFile(file, 'utf8'), cached: true };
    } else {
      res = await get(url);
      if (res.status === 200 && /html/.test(res.type)) await writeFile(file, res.body);
      await sleep(250);
    }
    const finalPath = new URL(res.url || url).pathname;
    manifest.push({ url, status: res.status, finalUrl: res.url, slug: slugOf(finalPath), fromSitemap: seeds.includes(url) });
    console.log(`${res.status} ${res.cached ? 'cache' : 'fetch'} ${url}`);
    if (res.status !== 200) continue;

    // Discover more same-host links (pagination, archives, orphan pages).
    for (const m of res.body.matchAll(/href=["']([^"']+)["']/g)) {
      const n = norm(m[1]);
      if (n && !seen.has(n)) { seen.add(n); queue.push(n); }
    }
  }

  // The theme's 404 template, so unknown URLs land on the site's own page rather
  // than the host's default. Fetched from a URL WordPress is guaranteed to miss.
  const notFound = await get(`${ORIGIN}/this-page-does-not-exist-clone-probe/`);
  if (notFound.status === 404) {
    await writeFile(path.join(OUT, 'html', '404.html'), notFound.body);
    manifest.push({ url: `${ORIGIN}/404/`, status: 200, finalUrl: `${ORIGIN}/404/`, slug: '404', fromSitemap: false });
    console.log('404 template captured');
  }

  await writeFile(path.join(OUT, 'crawl-manifest.json'), JSON.stringify(manifest, null, 2));
  console.log(`\n${manifest.length} urls, ${manifest.filter((m) => m.status === 200).length} ok`);
};

if (import.meta.url === `file://${process.argv[1]}`) await run();
