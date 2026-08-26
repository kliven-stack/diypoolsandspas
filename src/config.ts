/** Site-wide switches that a project lead may want to flip without touching markup. */

/**
 * There is no form switch on this site, and that is the decision rather than an
 * omission: both lead forms ship exactly as WordPress serves them.
 *
 * They are LeadConnector / GoHighLevel iframes on the client's own
 * `links.diypoolsandspas.com` subdomain, so the embed *is* the working form and it
 * outlives the WordPress install untouched. Each ships with the `form_embed.js`
 * resizer that sizes it — the iframe is served with `style="height:100%"`, which on
 * a block-level iframe resolves to the default 150px, and the resizer is what
 * receives the rendered height from inside the frame and rewrites the inline style
 * to it.
 */

export const SITE_NAME = 'DIY Pools & Spas';
