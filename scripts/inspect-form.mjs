// The WordPress pages embed LeadConnector (GoHighLevel) form widgets in iframes.
// Read the real field set, labels, options and rendered height straight from the
// widget so our own form can replace it without changing the page geometry
// (playbook §7.5).
import { chromium } from 'playwright';

const WIDGETS = process.argv.slice(2);
const b = await chromium.launch();
for (const url of WIDGETS) {
  for (const width of [800, 390]) {
    const ctx = await b.newContext({ viewport: { width, height: 1200 } });
    const p = await ctx.newPage();
    try {
      await p.goto(url, { waitUntil: 'networkidle', timeout: 60000 });
      await p.waitForTimeout(2500);
      const info = await p.evaluate(() => ({
        title: document.title,
        height: document.body.scrollHeight,
        fields: [...document.querySelectorAll('input, select, textarea')].map((el) => ({
          tag: el.tagName.toLowerCase(),
          type: el.type || null,
          name: el.name || el.id || null,
          placeholder: el.placeholder || null,
          required: el.required || el.getAttribute('aria-required') === 'true',
          label: (el.closest('.form-group, .field, div')?.querySelector('label')?.textContent || '').trim().slice(0, 80),
          options: el.tagName === 'SELECT' ? [...el.options].map((o) => o.text) : undefined,
        })),
        buttons: [...document.querySelectorAll('button, input[type=submit]')].map((el) => el.textContent.trim() || el.value),
        consent: [...document.querySelectorAll('p, span, label')].map((el) => el.textContent.trim()).filter((t) => /consent|agree|terms|privacy|msg|sms/i.test(t)).slice(0, 4),
      }));
      console.log(`\n=== ${url} @${width}`);
      console.log(JSON.stringify(info, null, 1));
    } catch (e) {
      console.log(`\n=== ${url} @${width} FAILED: ${e.message}`);
    }
    await ctx.close();
  }
}
await b.close();
