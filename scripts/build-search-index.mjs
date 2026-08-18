// WordPress served /?s=… from the database. The static clone resolves search on a
// real /search/ page, driven by this index. Post cards are lifted from the category
// archive fragments, which already carry the exact title, thumbnail and excerpt
// WordPress renders in a result list.
import { readdir, readFile, writeFile } from 'node:fs/promises';
import * as cheerio from 'cheerio';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = new URL('..', import.meta.url).pathname;
const FRAG = path.join(ROOT, 'src/fragments');
const pages = JSON.parse(await readFile(path.join(ROOT, 'src/data/pages.json'), 'utf8'));

const entries = new Map();

/** Readable text of a post, for full-text matching. */
const bodyCache = new Map();
function postBody(url) {
  if (bodyCache.has(url)) return bodyCache.get(url);
  const slug = 'page-' + url.replace(/^\/|\/$/g, '').replace(/\//g, '__');
  let text = '';
  try {
    const $ = cheerio.load(fs.readFileSync(path.join(FRAG, `${slug}.html`), 'utf8'));
    $('script, style, iframe, header, footer').remove();
    text = $('.elementor-widget-theme-post-content').text().replace(/\s+/g, ' ').trim().slice(0, 6000);
  } catch { /* archive-only entry */ }
  bodyCache.set(url, text);
  return text;
}

// Posts: parse the category archive listings.
for (const file of (await readdir(FRAG)).filter((f) => /^page-blog__category__/.test(f))) {
  const $ = cheerio.load(await readFile(path.join(FRAG, file), 'utf8'));
  $('article.post').each((i, el) => {
    const $a = $(el);
    const link = $a.find('h2.entry-title a').first();
    const url = link.attr('href');
    if (!url || entries.has(url)) return;
    entries.set(url, {
      url,
      title: link.text().trim(),
      excerpt: $a.find('> p').first().text().trim(),
      image: $a.find('img').first().attr('src') || null,
      type: 'post',
      // WordPress searched full post content, so the index carries it too.
      body: postBody(url),
    });
  });
}

// Pages: title plus the first bit of readable copy from the page fragment.
for (const page of pages) {
  if (/^\/blog\//.test(page.path) || /\/page\/\d+\/$/.test(page.path)) continue;
  if (entries.has(page.path)) continue;
  const html = await readFile(path.join(FRAG, `${page.content}.html`), 'utf8');
  const $ = cheerio.load(html);
  $('script, style, iframe').remove();
  const text = $.root().text().replace(/\s+/g, ' ').trim();
  entries.set(page.path, {
    url: page.path,
    title: page.title.replace(/\s*[–|-]\s*DIY Pools.*$/i, '').trim() || page.title,
    excerpt: text.slice(0, 220),
    image: null,
    type: 'page',
    body: text.slice(0, 4000),
  });
}

const index = [...entries.values()];
await writeFile(path.join(ROOT, 'public/search-index.json'), JSON.stringify(index));
console.log(`search index: ${index.length} entries (${index.filter((e) => e.type === 'post').length} posts)`);
