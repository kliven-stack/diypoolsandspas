/** Site-wide switches that a project lead may want to flip without touching markup. */

/**
 * How the lead-capture forms render.
 *
 * - `growthmap`  — our own static form, POSTing to `PUBLIC_CONTACT_ENDPOINT`
 *                  (playbook §4b). This is the migration target.
 * - `embed`      — the original LeadConnector / GoHighLevel iframes, byte-identical
 *                  to the WordPress site. Those widgets live on the client's own
 *                  `links.diypoolsandspas.com` subdomain and keep working after the
 *                  WordPress site is retired, so this is a safe fallback until the
 *                  Growthmap endpoint is live.
 */
export const FORM_MODE: 'growthmap' | 'embed' =
  (import.meta.env.PUBLIC_FORM_MODE as 'growthmap' | 'embed') || 'growthmap';

/** Growthmap lead endpoint (public by design — it is read in the browser). */
export const CONTACT_ENDPOINT = import.meta.env.PUBLIC_CONTACT_ENDPOINT || '';

export const SITE_NAME = 'DIY Pools & Spas';
