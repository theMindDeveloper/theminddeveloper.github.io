// Reads the finished pages in dist/ as a search engine would, without a browser: node scripts/check-pages.mjs (pnpm check-pages, also the last step of pnpm validate).
// It names every fault and ends with 1 if there is one. What it looks at stands beside each check.
import fs from 'node:fs';
import path from 'node:path';
import { ours } from './addresses.mjs';

const DIST = path.resolve(import.meta.dirname, '../dist');
const faults = [];
const fault = (where, what) => faults.push(`${where}: ${what}`);
const signs = { amp: '&', lt: '<', gt: '>', quot: '"', nbsp: ' ', '#39': "'", '#38': '&', '#34': '"' };
const words = (html) => html.replace(/<(script|style)\b[\s\S]*?<\/\1>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/&(#?\w+);/g, (as, name) => signs[name] ?? as).replace(/\s+/g, ' ').trim();
const all = (text, pattern) => [...text.matchAll(pattern)].map((one) => one[1]);
/** The file that answers at an address, as GitHub Pages finds it */
const file = (address) => {
  const at = path.join(DIST, decodeURIComponent(address));
  return [at, `${at}.html`, path.join(at, 'index.html')].find((one) => fs.existsSync(one) && fs.statSync(one).isFile());
};

const files = fs.readdirSync(DIST, { recursive: true, withFileTypes: true }).filter((one) => one.isFile()).map((one) => path.join(one.parentPath, one.name));
const pages = new Map(); // address -> what stands in its head
const leads = new Set(); // addresses of small pages that only lead on
for (const one of files.filter((name) => name.endsWith('.html'))) {
  const address = `/${path.relative(DIST, one).split(path.sep).join('/')}`.replace(/(^|\/)index\.html$/, '$1');
  const html = fs.readFileSync(one, 'utf8').replace(/<template\b[\s\S]*?<\/template>/g, '').replace(/<!--[\s\S]*?-->/g, '');
  const canonical = all(html, /<link rel="canonical" href="([^"]+)"/g);
  if (/<meta http-equiv="refresh"/.test(html)) {
    leads.add(address);
    const to = /content="0; url=([^"]+)"/.exec(html)?.[1];
    // An old address: an instant refresh, an absolute canonical to the same place, and that place is a real page
    if (canonical.length !== 1 || !/^https?:/.test(canonical[0]) || new URL(to, canonical[0]).href !== canonical[0]) fault(address, 'leads to one address and names another one as the real one');
    if (to.startsWith('/') && !file(to)) fault(address, `leads to ${to}, which is not there`);
    continue;
  }
  pages.set(address, {
    html, canonical, titles: all(html.replace(/<svg[\s\S]*?<\/svg>/g, ''), /<title>([^<]*)<\/title>/g), about: all(html, /<meta name="description" content="([^"]*)"/g), heads: all(html, /<h1\b[^>]*>([\s\S]*?)<\/h1>/g).filter(words), // the empty one of the 3D brain gets the title of the note one opens
    lang: /<html\b[^>]* lang="(\w+)"/.exec(html)?.[1], quiet: /<meta name="robots" content="[^"]*noindex/.test(html), twins: [...html.matchAll(/<link rel="alternate" hreflang="([\w-]+)" href="([^"]+)"/g)].map(([, lang, href]) => ({ lang, href })),
  });
}
const home = new URL('/', pages.get('/')?.canonical[0] ?? 'https://example.com');

// One title, one description, one heading of the first rank, one own address; no two pages with the same words
for (const what of ['titles', 'about']) {
  const seen = new Map();
  for (const [address, one] of pages) {
    if (one[what].length !== 1 || !one[what][0].trim()) fault(address, `${one[what].length} ${what === 'titles' ? 'titles' : 'descriptions'}`);
    else if (seen.has(one[what][0])) fault(address, `the same ${what === 'titles' ? 'title' : 'description'} as ${seen.get(one[what][0])}`);
    else seen.set(one[what][0], address);
  }
}
for (const [address, { heads, canonical, lang, twins, html, quiet }] of pages) {
  if (heads.length !== 1) fault(address, `${heads.length} headings h1`);
  if (address === '/404.html') { if (!quiet || canonical.length) fault(address, 'a page for wrong addresses has no address of its own and is not for search engines'); }
  else if (canonical.length !== 1 || canonical[0] !== new URL(address, home).href) fault(address, `names ${canonical.join(', ') || 'no address'} as its own`);
  if (lang !== (address.startsWith('/de/') ? 'de' : 'en')) fault(address, `says it is written in "${lang}"`);
  // A page in two languages: both name each other, and themselves
  for (const { lang: other, href } of twins) {
    const twin = pages.get(new URL(href).pathname);
    if (!twin) fault(address, `names ${href} for ${other}, which is not a page`);
    else if (!twin.twins.some((one) => one.href === canonical[0])) fault(address, `names ${href}, which does not name it back`);
  }
  // Links inside the site: to a page or a file, and to the real address at once
  for (const link of new Set(all(html, /<a\b[^>]*? href="(\/[^"]*)"/g))) {
    const to = new URL(link.replace(/&amp;/g, '&'), home).pathname;
    if (leads.has(to)) fault(address, `links to ${to}, an old address`);
    else if (!file(to)) fault(address, `links to ${to}, which is not there`);
  }
  // Data for search engines: it can be read, and the texts in it stand on the page, in its head or in the owner's own profiles
  const shown = words(html.replace(/<head>[\s\S]*<\/head>/, '')) + all(html, /(?:title>|content=")([^<"]+)/g).join(' ') + all(html, / href="([^"]+)"/g).join(' ');
  const nice = (text) => words(text).toLowerCase();
  const known = nice(shown) + ' theminddev theminddeveloper ';
  for (const text of all(html, /<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
    let data;
    try { data = JSON.parse(text); } catch { fault(address, 'its data for search engines cannot be read'); continue; }
    const look = (value, key) => {
      if (value && typeof value === 'object') return Object.entries(value).forEach(([name, one]) => look(one, Array.isArray(value) ? key : name));
      if (typeof value !== 'string' || key.startsWith('@')) return;
      if (value.startsWith(home.href)) { const to = new URL(value).pathname; if (!file(to) || leads.has(to)) fault(address, `its data names ${value}, which is not there`); }
      else if (/^https?:/.test(value)) { if (!pages.get('/').html.includes(value)) fault(address, `its data names ${value}, which the front page does not link to`); }
      else if (key === 'inLanguage') { if (!['en', 'de'].includes(value)) fault(address, `its data names the language ${value}`); }
      else if (/^date/.test(key)) { if (!/^\d{4}-\d\d-\d\d$/.test(value)) fault(address, `its data names the day ${value}`); }
      else if (!known.includes(nice(value)) && !nice(words(pages.get('/').html)).includes(nice(value))) fault(address, `its data says "${value}", which stands nowhere on the page`);
    };
    look(data, '');
  }
}

// The list for search engines: every page that is for them and no other, each at its own address
const maps = files.filter((one) => /sitemap-\d+\.xml$/.test(one)).map((one) => fs.readFileSync(one, 'utf8')).join('');
const listed = all(maps, /<loc>([^<]+)<\/loc>/g).map((one) => new URL(one).pathname);
for (const address of listed) if (!pages.has(address)) fault('sitemap', `${address} is not a page`); else if (pages.get(address).quiet) fault('sitemap', `${address} is not for search engines`);
for (const [address, { quiet }] of pages) if (!quiet && !listed.includes(address)) fault('sitemap', `${address} is missing`);

// Pages, scripts and the notes name the journal at its real address; only the small pages at old addresses know the other one
for (const one of files) if (/\.(?:html|js|json|xml|css|txt)$/.test(one)) { const text = fs.readFileSync(one, 'utf8'); if (ours(text) !== text) fault(path.relative(DIST, one), 'still says /journal/'); }

for (const one of faults) console.log(one);
console.log(faults.length ? `${faults.length} faults in ${pages.size} pages.` : `${pages.size} pages and ${leads.size} old addresses read, no fault. ${listed.length} are in the list for search engines.`);
process.exit(faults.length ? 1 : 0);
