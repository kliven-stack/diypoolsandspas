/**
 * RSS feed replacing WordPress's /feed/, which every page's <head> advertises.
 * Same shape WordPress emitted: RSS 2.0, ten most recent posts, full content.
 */
import type { APIRoute } from 'astro';
import { posts, fragment } from '../lib/pages';
import { SITE_NAME } from '../config';

const escape = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const rfc822 = (iso: string) => new Date(`${iso}T00:00:00Z`).toUTCString();

export const GET: APIRoute = ({ site }) => {
  const origin = (site ?? new URL('https://diypoolsandspas.com')).origin;
  const abs = (url: string) => (url.startsWith('/') ? origin + url : url);

  const items = posts.slice(0, 10).map((page) => {
    // Absolute URLs: feed readers render the content outside the site.
    const content = fragment(page.content)
      .replace(/(src|href)="\//g, `$1="${origin}/`)
      .replace(/srcset="([^"]*)"/g, (_, set: string) =>
        `srcset="${set.split(',').map((p) => p.trim().replace(/^\//, `${origin}/`)).join(', ')}"`);

    return `	<item>
		<title>${escape(page.post.title)}</title>
		<link>${abs(page.path)}</link>
		<guid isPermaLink="true">${abs(page.path)}</guid>
		<dc:creator><![CDATA[${page.post.author}]]></dc:creator>
		<pubDate>${rfc822(page.post.date)}</pubDate>
		<category><![CDATA[Uncategorized]]></category>
		<description><![CDATA[${page.post.excerpt}]]></description>
		<content:encoded><![CDATA[${content}]]></content:encoded>
	</item>`;
  });

  const body = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0"
	xmlns:content="http://purl.org/rss/1.0/modules/content/"
	xmlns:dc="http://purl.org/dc/elements/1.1/"
	xmlns:atom="http://www.w3.org/2005/Atom"
	>
<channel>
	<title>${escape(SITE_NAME)}</title>
	<atom:link href="${origin}/feed.xml" rel="self" type="application/rss+xml" />
	<link>${origin}</link>
	<description></description>
	<lastBuildDate>${rfc822(posts[0].post.date)}</lastBuildDate>
	<language>en-US</language>
	<image>
		<url>${origin}/wp-content/uploads/2025/10/cropped-icon-32x32.jpg</url>
		<title>${escape(SITE_NAME)}</title>
		<link>${origin}</link>
		<width>32</width>
		<height>32</height>
	</image>
${items.join('\n')}
</channel>
</rss>
`;

  return new Response(body, { headers: { 'content-type': 'application/rss+xml; charset=utf-8' } });
};
