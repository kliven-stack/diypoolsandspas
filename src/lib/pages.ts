import pagesData from '../data/pages.json';

export interface CssRef { type: 'file'; name: string }
export interface Favicon { rel: string; href: string; sizes: string | null }

export interface PostMeta {
  title: string;
  /** ISO date (YYYY-MM-DD) read from the post-info day-archive link. */
  date: string;
  author: string;
  excerpt: string;
  image: string | null;
}

export interface PageRecord {
  slug: string;
  path: string;
  post: PostMeta | null;
  title: string;
  description: string | null;
  robots: string | null;
  bodyClass: string;
  lang: string;
  hasSkipLink: boolean;
  header: string | null;
  footer: string | null;
  popups: string[];
  content: string;
  css: CssRef[];
  favicons: Favicon[];
}

export const pages = pagesData as PageRecord[];

/** Raw Elementor markup, keyed by fragment name (`page-index`, `header-162-…`). */
const fragmentModules = import.meta.glob<string>('../fragments/*.html', {
  query: '?raw',
  import: 'default',
  eager: true,
});

const fragments = new Map<string, string>(
  Object.entries(fragmentModules).map(([file, html]) => [
    file.replace(/^.*\/([^/]+)\.html$/, '$1'),
    html,
  ]),
);

export function fragment(name: string | null): string {
  if (!name) return '';
  const html = fragments.get(name);
  if (html === undefined) throw new Error(`Missing fragment: ${name}`);
  return html;
}

export const pageByPath = new Map(pages.map((p) => [p.path, p]));

/** Blog posts, newest first — the order WordPress used for the feed and archives. */
export const posts = pages
  .filter((p): p is PageRecord & { post: PostMeta } => p.post !== null)
  .sort((a, b) => b.post.date.localeCompare(a.post.date));
