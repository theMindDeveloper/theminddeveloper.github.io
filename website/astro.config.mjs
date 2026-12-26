import fs from 'node:fs';
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';
import { JOURNAL } from './scripts/addresses.mjs';
import { quiet } from './scripts/brain-pages.mjs';
import { finish } from './scripts/finish.mjs';
import { release } from './scripts/release.mjs';
import entries from './src/journal/entries.json' with { type: 'json' };
import journal from './src/journal/pages.json' with { type: 'json' };

/** The script of a page names further scripts, and the browser finds them only after reading it. This tells it in the head, one round trip earlier. Not for the ten screens: they come by themselves. */
const early = {
  name: 'early-scripts',
  hooks: {
    'astro:build:done': ({ dir, pages }) => {
      const named = (file, found = new Set()) => {
        for (const [, one] of fs.readFileSync(new URL(`_astro/${file}`, dir), 'utf8').matchAll(/(?:\bfrom|\bimport)\s*"\.\/([^"]+\.js)"/g)) if (!found.has(one)) named(one, found.add(one));
        return found;
      };
      for (const { pathname } of pages) {
        const page = new URL(pathname === '404/' ? '404.html' : `${pathname}index.html`, dir);
        if (!fs.existsSync(page)) continue;
        const html = fs.readFileSync(page, 'utf8');
        const scripts = [...html.matchAll(/<script type="module" src="\/_astro\/([^"]+)"/g)].flatMap(([, file]) => [file, ...named(file)]);
        if (scripts.length) fs.writeFileSync(page, html.replace('</head>', () => `${scripts.map((file) => `<link rel="modulepreload" href="/_astro/${file}">`).join('')}</head>`));
      }
    },
  },
};

const left = new Set(['/legal/', '/de/legal/', ...quiet()]);
/** Only an entry of the journal says when it was last changed. */
const revised = Object.fromEntries(journal.filter((one) => one.dates).map((one) => [`${JOURNAL}${one.slug}/`, one.dates.at(-1)]));

export default defineConfig({
  // The address of the site. Set SITE_URL when it goes online.
  site: process.env.SITE_URL || 'https://example.com',

  // Keeps the spaces between words and links that stand in a row.
  compressHTML: true,

  // Not for search engines: imprint and privacy, a note with very few words, and a category of the brain without words of its own.
  integrations: [sitemap({ filter: (page) => !left.has(new URL(page).pathname), serialize: (one) => ({ ...one, lastmod: revised[new URL(one.url).pathname] }), i18n: { defaultLocale: 'en', locales: { en: 'en', de: 'de' } } }), early, release, finish(entries)],

  // Astro's own button at the bottom edge would lie over the page while one works.
  devToolbar: { enabled: false },

  // Ready for sections that want it. No page loads Tailwind now: its reset would change the first screen.
  vite: { plugins: [tailwindcss()] },

  // Script protection: only the site's own files may run.
  security: {
    csp: {
      scriptDirective: { resources: ["'self'"] },
      styleDirective: {
        resources: [
          { resource: "'self'", kind: 'element' },
          // The brain page and formulas use style="" in the HTML.
          { resource: "'unsafe-inline'", kind: 'attribute' },
        ],
      },
      directives: ["object-src 'none'", "base-uri 'self'", "form-action 'self'"],
    },
  },
});
