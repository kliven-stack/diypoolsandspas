// Self-host the four Google families Elementor requests (playbook §2: fontsource,
// latin subset, font-display: swap). The generated files reuse the WordPress
// stylesheet handles so the cascade order in pages.json stays untouched.
import { copyFile, mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';

const ROOT = new URL('..', import.meta.url).pathname;
const FONTS = path.join(ROOT, 'public/wp/fonts');
const CSSDIR = path.join(ROOT, 'public/wp/css');

const FAMILIES = [
  { pkg: 'roboto', family: 'Roboto', weights: [300, 400, 500, 600, 700], italics: [400, 700] },
  { pkg: 'poppins', family: 'Poppins', weights: [300, 400, 500, 600, 700], italics: [400] },
  { pkg: 'cabin', family: 'Cabin', weights: [400, 500, 600, 700], italics: [400] },
  { pkg: 'lato', family: 'Lato', weights: [400, 700], italics: [400] },
];

await mkdir(FONTS, { recursive: true });

for (const { pkg, family, weights, italics } of FAMILIES) {
  const rules = [];
  const faces = [
    ...weights.map((w) => ({ w, style: 'normal' })),
    ...italics.map((w) => ({ w, style: 'italic' })),
  ];
  for (const { w, style } of faces) {
    const file = `${pkg}-latin-${w}-${style}.woff2`;
    await copyFile(path.join(ROOT, 'node_modules/@fontsource', pkg, 'files', file), path.join(FONTS, file));
    rules.push(
      `@font-face{font-family:'${family}';font-style:${style};font-weight:${w};font-display:swap;` +
      `src:url(/wp/fonts/${file}) format('woff2');` +
      `unicode-range:U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,` +
      `U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD}`
    );
  }
  await writeFile(path.join(CSSDIR, `elementor-gf-${pkg}.css`), rules.join('') + '\n');
  console.log(`elementor-gf-${pkg}.css  ${faces.length} faces`);
}
