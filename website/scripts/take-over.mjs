// Brings the page, the 3D brain with its notes, and the journal from the studio into the site, as source files that Astro builds.
//   node scripts/take-over.mjs           bring the present state
//   node scripts/take-over.mjs --check   only say what is different (ends with 1 if something is)
//   node scripts/take-over.mjs --list    also say how large every file is
//   ... --brain live/main-page/inside    take the brain from another folder of the studio, to try a new one
// It starts at the page's own index.html and takes only what is reached from there, so nothing dead comes along.
// Every part is written twice, in English and in German. The German texts stand in studio/words/de.json; a text without one stays English and is named.
// Never edit the copies: change the original in the studio and run this again. src/stage/files.json lists every copy.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';
import { translate } from '../../studio/live/main-page/stage/translate.js';
import { ours } from './addresses.mjs';

const SITE = path.resolve(import.meta.dirname, '..');
const STUDIO = path.resolve(SITE, '../studio');
const PAGE = path.join(STUDIO, 'live/main-page/stage');
const SMALL = path.join(STUDIO, 'live/main-page/small-pages');
const { values } = parseArgs({ options: { check: { type: 'boolean' }, list: { type: 'boolean' }, brain: { type: 'string', default: 'live/neurons/brain-notes' } } });
const BRAIN = path.join(STUDIO, values.brain);
const NOTES = path.join(STUDIO, 'assets/src/brain-notes');
const JOURNAL = path.join(STUDIO, 'live/main-page/journal');
const LIST = 'src/stage/files.json';

/** The only places where a copy differs from its original: [file in src/, what stands there, what the site needs]. */
const CHANGES = [
  // The head reaches over the edge on purpose; the gate must not call that a fault.
  ['stage/Hero.astro', 'class="head-picture" data-head>', 'class="head-picture" data-head data-may-overflow>'],
  ['stage/de/Hero.astro', 'class="head-picture" data-head>', 'class="head-picture" data-head data-may-overflow>'],
  ['stage/Hero.astro', '<img class="side"', '<img class="side" data-may-overflow'],
  ['stage/de/Hero.astro', '<img class="side"', '<img class="side" data-may-overflow'],
  ['stage/open.js', '"/neurons/brain-notes/?held"', '(document.documentElement.lang === "de" ? "/de" : "") + "/brain/?held"'],
  // So does the hand while it comes in: one or two pixels, cut off by the stage.
  ['stage/screens/product.js', '<div class="hand" style=', '<div class="hand" data-may-overflow style='],
  // And so do the pictures while the stage moves: they grow past the edge, which cuts them off. No control lies in them.
  ['stage/stage.js', 's.layer.dataset.layer = s.name;', 's.layer.dataset.layer = s.name; s.layer.dataset.mayOverflow = "";'],
  // On a phone the 3D brain (4.4 MB) comes with a tap on the head or a touch of the button, not with a swipe that begins on the head.
  ['stage/open.js', 'e.target.closest?.("[data-open-head],[data-head]") && bring(), { passive: true })', 'e.target.closest?.(t === "touchstart" ? "[data-open-head]" : "[data-open-head],[data-head]") && bring(), { passive: true })'],
  // In German the main page has an address of its own; the journal says it with ?de.
  ['journal/journal.js', 'const inGerman = (path) => path + "?de"', 'const inGerman = (path) => (path === "/" || path === "/legal/" ? "/de" + path : path + "?de")'],
  // The search of the journal: its data lies with the brain, and a note has a page of its own (src/pages/brain), in English.
  ['journal/find.js', 'data = "../inside/pinned/"', 'data = "/brain/pinned/"'],
  ['journal/find.js', 'new URL(data + name + ".json", import.meta.url).href', 'data + name + ".json"'],
  ['journal/find.js', '(german() ? inGerman("../stage/") : "../stage/") + "#brain/" + n.id + (h.at ? "/" + h.at : "")', '"/brain/" + n.id + "/" + (h.at ? "#" + h.at : "")'],
  // A hit on a page of the site: the main page has its German at /de/, the journal at ?de.
  ['journal/find.js', '{ const to = link.startsWith("/#") ? "../stage/" : ".." + link; return (de ? inGerman(to) : to) + (link.startsWith("/#") ? link.slice(1) : "") }', '(!de ? link : link.startsWith("/#") ? "/de" + link : inGerman(link))'],
  // A note that stands on the main page leads to its German page in German.
  ['brain/reader.js', 'export const inOwn = (link) => (', 'export const inOwn = (link) => (document.documentElement.lang === "de" && link.startsWith("/#") ? "/de" + link : '],
  ['brain/reader.js', 'href: "/journal/formulas.css"', 'href: "/brain/formulas/formulas.css"'],
  // The made-up test notes stay in the studio.
  ['brain/main.js', 'ask.get("notes") !== "test"', 'true'],
  ['brain/main.js', ' : "/brain/pinned/notes.json"', ' : ""'],
  ['brain/main.js', 'if (data.test) $("#test").hidden = false; ', ''],
  ['brain/main.js', '`${data.notes.length} ${data.test ? "test " : ""}`.trim()', 'data.notes.length'],
  // The name of the page stays what it is: search engines read it after the script has run.
  ['brain/main.js', 'document.title = "The brain in 3D: ready"', 'document.documentElement.dataset.ready = ""'],
];

/** The one address that is meant to be public. Every other address and number is refused. */
const PUBLIC_MAIL = /(mailto:)?theminddevlab@gmail\.com|mailto:\$\{address\.textContent\}/g; // the second: the ending reads it from the page

const stop = (text) => {
  console.error(`Nothing was changed. ${text}`);
  process.exit(1);
};
const read = (file) => (fs.existsSync(file) ? fs.readFileSync(file) : stop(`This file is missing: ${path.relative(STUDIO, file)}`));
const cut = (text, pattern, what) => text.match(pattern)?.[1] ?? stop(`${what} was not found. Was the page built differently? Then change scripts/take-over.mjs.`);
const all = (text, pattern) => [...text.matchAll(pattern)].map((m) => m[1]);

/** path in the site -> content */
const out = new Map();

// ---------- the words: the header, the first screen, and every other screen inside its own section. Once in English, once in German ----------
const german = JSON.parse(read(path.join(STUDIO, 'words/de.json')));
const missing = new Set();
const inGerman = (text) => translate(text, german, missing);
// A picture the page names beside the screens ("screens/portrait.webp") lies on the site at /assets/stage/. The portrait gets the name people look for.
const CALLED = { 'portrait.webp': 'mohammad-alhaj.webp' };
const html = read(path.join(PAGE, 'index.html')).toString().replace(/ src="screens\/([\w-]+\.webp)"/g, (_, name) => {
  const file = `/assets/stage/${CALLED[name] ?? name}`;
  out.set(`public${file}`, read(path.join(PAGE, 'screens', name)));
  return ` src="${file}"`;
});
const NOTE = '<!-- Written by scripts/take-over.mjs from the studio page. Do not edit it here. -->\n';
/** Astro reads { and } as code */
const astro = (text) => NOTE + text.replace(/[{}]/g, (c) => (c === '{' ? '&#123;' : '&#125;')).trim() + '\n';
const names = all(html, /<section id="([\w-]+)"[^>]*><\/section>/g).filter((name) => !new RegExp(`<section id="${name}"[^>]*data-wait`).test(html));
if (names[0] !== 'start' || names.length < 3) stop('The list of the screens was not found.');
const plain = (text) => text.replace(/<svg[\s\S]*?<\/svg>/g, '').replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
/** The way to the page "Imprint and privacy", in every footer. It stands only here: in the studio that page has another address. */
const LEGAL = { en: 'Imprint and privacy', de: 'Impressum und Datenschutz' };
const withLegal = (text, link) => (text.split(/<button class="sources"[\s\S]*?<\/button>/).length === 2 ? text.replace(/<button class="sources"[\s\S]*?<\/button>/, (all) => all + link) : stop('The footer must hold the button for the picture sources once.'));
/** Writes the parts of the page into one folder. page: the whole index.html, in one language */
function parts(page, folder) {
  if (folder.endsWith('/de')) page = page.replaceAll('href="/journal/"', 'href="/journal/?de"');
  // The words of one screen end where the next ones begin, or where the stage ends.
  const stage = cut(page, /<div class="stage">([\s\S]*)<\/div>\s*(?:<!--[\s\S]*?-->\s*)?<section id="start"/, 'The stage');
  const pieces = stage.split(/\n(?=\s*<(?:div|footer) class="words)/);
  const hero = pieces.shift();
  const words = new Map(pieces.map((piece) => [cut(piece, /data-screen="([\w-]+)"/, 'The name of a screen'), piece.trim()]));
  for (const name of names.slice(1)) if (!words.has(name)) stop(`The screen "${name}" has no words in index.html.`);
  const put = (name, text) => out.set(`${folder}/${name}.astro`, astro(text));
  put('Header', page.slice(page.indexOf('<header'), page.indexOf('<main>')).replace(/<!--[\s\S]*?-->\n?/g, '').replaceAll('href="?de"', 'href="/de/"').replaceAll('href="?"', 'href="/"'));
  put('Hero', hero);
  const inThis = folder.endsWith('/de') ? 'de' : 'en';
  put('Footer', withLegal(cut(page, /<\/main>\s*(<footer class="foot">[\s\S]*?)<script\b/, 'The footer'), `<a href="${inThis === 'de' ? '/de' : ''}/legal/">${LEGAL[inThis]}</a>`)); // with the window of the picture sources
  put('Sections', names.map((name) => (words.has(name) ? `<section id="${name}">\n    ${words.get(name)}\n</section>` : `<section id="${name}"></section>`)).join('\n'));
  return { headline: plain(cut(hero, /<h1>([\s\S]*?)<\/h1>/, 'The headline')), lead: plain(cut(hero, /<\/h1>\s*<p>([\s\S]*?)<\/p>/, 'The first sentence')) };
}
const about = { en: parts(html, 'src/stage'), de: parts(inGerman(html), 'src/stage/de') };

// ---------- the scripts, from the one in the page on through everything it imports ----------
const start = cut(html, /<script type="module">([\s\S]*?)<\/script>/, 'The script of the page').trim();
/** Files from other folders of the studio come to lie beside the stage. */
const home = (name) => name.replace(/^(\.\.\/)+journey\//, './');
/** A style that a script writes into the head ("pictures cannot be dragged away"): it goes for every page, so src/layouts/Head.astro brings it (src/stage/pictures.css) */
const noStyle = (text) =>
  text.replace(/const (\w+) = document\.createElement\("style"\); \1\.textContent = "([^"]*)"; document\.head\.append\(\1\);? ?/g, (_, name, css) => {
    const sheet = `/* Written by scripts/take-over.mjs. Do not edit it here. */\n${css}\n`;
    if ((out.get('src/stage/pictures.css') ?? sheet) !== sheet) stop('The main page and the journal keep their pictures in two different ways. They must say the same.');
    out.set('src/stage/pictures.css', sheet);
    return '';
  });
const styles = []; // written into a script; the site forbids that, so they become a style file
/** Where the site needs a file of its own. The switch EN DE takes the other page of the site, which is ready in German; the studio makes it from the English one. */
const OWN = {
  'stage/other.js': `// The page in the other language, for the switch EN DE (language.js): the other page of the site, with its words in the same order as here (src/scripts/arrange.js).
export async function other(link) {
  const answer = await fetch(link.pathname);
  if (!answer.ok) throw Error(link.pathname + ' ' + answer.status);
  const page = new DOMParser().parseFromString(await answer.text(), 'text/html');
  page.querySelector('.stage').append(...page.querySelectorAll('main > section > .words'));
  return { page, words: JSON.parse(page.getElementById('german')?.textContent ?? '{}') };
}
`,
};
const done = new Set();
function script(file, name) {
  if (done.has(name)) return;
  done.add(name);
  if (OWN[name]) return void out.set(`src/${name}`, OWN[name]);
  let text = noStyle(read(file).toString());
  const beside = (one) => (one.startsWith('/stage/') ? [path.join(PAGE, one.slice(7)), one.slice(1)] : [path.resolve(path.dirname(file), one), path.posix.join(path.posix.dirname(name), one)]);
  for (const one of [...all(text, /^import[^"'\n]*["']((?:\.|\/stage\/)[^"']+)["']/gm), ...all(text, /\bimport\("(\.[^"]+)"\)/g)]) script(...beside(one));
  if (text.includes('import(`./screens/${s.name}.js`)')) for (const one of names.slice(1)) script(...beside(`./screens/${one}.js`));
  for (const one of all(text, /new URL\("(\.\/[^"]+)", import\.meta\.url\)/g)) out.set(`src/${beside(one)[1]}`, read(beside(one)[0]));
  // A name that is put together or chosen while the page runs cannot be followed by the build: such a picture lies at a fixed address, public/assets/stage/.
  if (name.startsWith('stage/')) text = text.replace(/new URL\("\.", import\.meta\.url\)/g, 'new URL("/assets/stage/", location.href)').replace(/(new URL\("\.\/[^"]+", )?import\.meta\.url/g, (as, plain) => (plain ? as : 'new URL("/assets/stage/", location.href)'));
  text = text.replace(/ from "\/(stage\/[^"]+)"/g, (_, one) => ` from "${path.posix.relative(path.posix.dirname(name), one).replace(/^(?!\.)/, './')}"`);
  text = text.replace(/<style>([\s\S]*?)<\/style>/g, (_, css) => {
    styles.push({ name, file, css: css.trimEnd() });
    return '<template></template>'; // something stays in its place: a screen may count its elements
  });
  out.set(`src/${name}`, text);
}
for (const one of all(start, /from "([^"]+)"/g)) script(path.resolve(PAGE, one), path.posix.join('stage', home(one)));
if (!out.has('src/stage/pictures.css')) stop('The style of stage/pictures.js was not found. Was it written differently? Then change noStyle in scripts/take-over.mjs.');
out.set('src/stage/start.js', `import "../scripts/arrange.js"\n${start.replace(/from "([^"]+)"/g, (_, one) => `from "${home(one)}"`)}\n`);

// ---------- values inside a style, such as ${DIM} or ${frameStyle("design")}: the screen itself works them out, once, here ----------
// The files behind a screen ask for the browser while they are being loaded; there is none here, so an empty one answers. A value that depends on the window therefore belongs into @media, not into ${}.
const nothing = new Proxy(() => {}, { get: (_, key) => (key === Symbol.toPrimitive ? () => 0 : key === 'then' ? undefined : nothing), apply: () => nothing });
for (const one of ['screen', 'matchMedia', 'document', 'window', 'location', 'addEventListener', 'requestAnimationFrame', 'ResizeObserver', 'IntersectionObserver', 'Image']) globalThis[one] ??= nothing;
async function filled({ name, file, css }) {
  const source = read(file).toString();
  css = css.replace(/\$\{(\w+)\}/g, (as, key) => source.match(new RegExp(`\\bconst ${key} = "([^"]*)"`))?.[1] ?? as); // a plain text, wherever it stands in the file
  if (!css.includes('${')) return `/* ${name} */${css}`;
  const whole = (one) => JSON.stringify(pathToFileURL(one.startsWith('/stage/') ? path.join(PAGE, one.slice(7)) : path.resolve(path.dirname(file), one)).href);
  const code = source.replaceAll('import.meta.url', JSON.stringify(pathToFileURL(file).href)).replace(/^(import[^"'\n]*)["']((?:\.|\/stage\/)[^"']+)["']/gm, (_, start, one) => start + whole(one));
  try {
    const { valueOf } = await import(`data:text/javascript,${encodeURIComponent(`${code}\nexport const valueOf = (what) => eval(what)`)}`);
    const text = css.replace(/\$\{([^{}]+)\}/g, (_, what) => {
      const value = valueOf(what);
      return ['string', 'number'].includes(typeof value) ? value : stop(`${name}: \${${what}} in the style is neither a text nor a number.`);
    });
    return text.includes('${') ? stop(`${name}: the style holds a calculation that cannot be read.`) : `/* ${name} */${text}`;
  } catch (error) {
    return stop(`${name}: the style cannot be worked out before the page runs (${error.message}). It may only use what stands at the top of the file.`);
  }
}

// ---------- the styles: all in one layer, so that the version without script can overrule them ----------
const sheets = all(html, /<link rel="stylesheet" href="([^"]+)">/g);
if (!sheets.length) stop('The page names no style file.');
const css = sheets.map((one) => `/* ${path.basename(one)} */\n${read(path.resolve(PAGE, one))}`);
out.set('src/stage/stage.css', `/* Written by scripts/take-over.mjs. Do not edit it here. */\n@layer stage {\n${[...css, ...(await Promise.all(styles.map(filled)))].join('\n')}\n}\n`);

// ---------- the brain, a page of its own ----------
const brain = read(path.join(BRAIN, 'index.html')).toString();
const body = cut(brain, /<body[^>]*>([\s\S]*)<\/body>/, 'The body of the brain page');
let frame = body.replace(/<script\b[\s\S]*?<\/script>/g, '').replace(/<!--[\s\S]*?-->/g, '').trim() + '\n';
for (const test of ['<span id="test" style="display:inline" hidden>Test notes, not real ones. </span>']) frame = frame.split(test).length === 2 ? frame.replace(test, '') : stop(`The brain page must hold this once: ${test}`);
out.set('src/brain/body.html', frame);
// The German one carries its English words too (data-was): the visitor may change the language while the brain is open.
const marked = frame.replace(/<[a-z][^>]*? data-t(?:="([\w-]+)")?(?=[ >])[^>]*>([^<]*)/g, (all, name, text) => all.replace(' data-t', ` data-was="${(name ? cut(all, new RegExp(` ${name}="([^"]*)"`), 'A word of the brain page') : text.trim()).replaceAll('"', '&quot;')}" data-t`));
if (all(marked, /( data-was=")/g).length !== all(frame, /( data-t[ =>])/g).length) stop('A word of the brain page could not be read.');
out.set('src/brain/body.de.html', inGerman(marked));
out.set('src/brain/first.js', all(body, /<script>([\s\S]*?)<\/script>/g).map((code) => code.trim()).join('\n') + '\n');
out.set('src/brain/start.js', 'import "./first.js"\nimport "./german.js"\nimport "./main.js"\n');
out.set('src/brain/german.js', 'import { speak } from "./words.js"\nconst german = document.getElementById("german")\nif (german) speak(JSON.parse(german.textContent))\n');
{ // The reading place. The same style shows the page of a note without the brain (src/layouts/Reading.astro), where #note is .note-page (not .reading: the brain gives that name to its body while a note is open).
  const own = all(brain, /<link rel="stylesheet" href="([\w-]+\.css)">/g);
  if (!own.length) stop('The brain page names no style file for the reading place.');
  const text = own.map((one) => `/* ${one} */\n${read(path.join(BRAIN, one))}`).join('\n');
  out.set('src/brain/reader.css', `/* Written by scripts/take-over.mjs. Do not edit it here. */\n${text.replace(/#note(?![\w-])/g, ':is(#note, .note-page)').replace(/(?<=[",\s])Zalando,(?=\s*sans-serif)/g, 'Zalando, "Zalando Sans", ')}\n`);
}
out.set('src/brain/brain.css', cut(brain, /<style>\s*([\s\S]*?)<\/style>/, 'The style of the brain page').replace(/url\(["']?(?!\/|data:)[^)]*?([\w-]+-latin-wght-normal)\.woff2["']?\)/g, (_, font) => `url(/fonts/${font.replace('-latin-wght-normal', '')}/files/${font}.woff2)`));
script(path.join(BRAIN, 'main.js'), 'brain/main.js');
// Only the scan of the look in use: the file for large windows (url) and, if there is one, the smaller file for phones (small).
const look = cut(String(out.get('src/brain/main.js')), /const USE = "(\w+)"/, 'The setting USE in main.js');
const engine = String(out.get('src/brain/brain.js'));
const used = cut(engine, new RegExp(`\\b${look}: \\{([^}]*)\\}`), `The look "${look}" in brain.js`);
const scan = cut(used, /\burl: "([^"]+)"/, `The scan file of the look "${look}"`);
for (const one of [scan, ...all(used, /\bsmall: "([^"]+)"/g)]) out.set(`public/brain/scan/${path.basename(one)}`, read(path.join(BRAIN, one)));
out.set('src/brain/brain.js', engine.replace(/\b(url|small): "([^"]+)"/g, (_, what, one) => `${what}: "/brain/scan/${path.basename(one)}"`));
CHANGES.push(['brain/brain.js', 'new URL("pinned/brain-whole.vol", import.meta.url).href', `"/brain/scan/${path.basename(scan)}"`]); // the other scan does not come along
for (const [file, text] of out) if (/^src\/brain\/.*\.js$/.test(file) && file !== 'src/brain/brain.js') out.set(file, String(text).replace(/(["'`])pinned\//g, '$1/brain/pinned/')); // the German page has another address

// ---------- the notes of the brain: notes.mjs makes them from the folder with the notes, so a new one comes along by itself ----------
// The same files `pnpm notes` writes, and the workflow on GitHub: the lists, a text for every note and category, their pictures, the search, the zip.
// The brain fetches them, and the pages of the notes (src/pages/brain) are built from them (scripts/brain-pages.mjs). Their folder has no fingerprint: whoever writes them later would not know it.
{
  const made = fs.mkdtempSync(path.join(os.tmpdir(), 'notes-'));
  const kept = [path.join(NOTES, 'kept.json'), path.join(made, 'kept.json')];
  try {
    fs.copyFileSync(...kept); // a copy: the places of new notes are written down only by `pnpm notes`
    try {
      execFileSync(process.execPath, [path.join(NOTES, 'notes.mjs'), '--to', path.join(made, 'pinned'), '--address', '/brain/pinned/', '--kept', kept[1]], { stdio: ['ignore', 'ignore', 'inherit'] });
    } catch {
      stop('The notes of the brain could not be made (studio/assets/src/brain-notes/notes.mjs).');
    }
    if (!fs.readFileSync(kept[0]).equals(fs.readFileSync(kept[1]))) console.log('A note is new or has moved. Run "pnpm notes" once, so that its place in the brain is remembered.');
    const all = fs.readdirSync(path.join(made, 'pinned'), { recursive: true, withFileTypes: true }).filter((one) => one.isFile() && !one.name.startsWith('.'));
    for (const one of all) {
      const file = path.join(one.parentPath, one.name);
      out.set(`public/brain/pinned/${path.relative(path.join(made, 'pinned'), file)}`, fs.readFileSync(file));
    }
    for (const name of ['notes-real.json']) {
      const { index, topics, notes } = JSON.parse(out.get(`public/brain/pinned/${name}`) ?? '{}');
      if (!index?.file || !topics?.length || !notes?.length) stop(`${name} has another form now: index, topics and notes are needed.`);
      for (const one of [index, ...topics, ...notes]) if (one.file && !out.has(`public${one.file}`)) stop(`${name} names ${one.file}, which is not there.`);
    }
  } finally {
    fs.rmSync(made, { recursive: true, force: true });
  }
  out.set('src/brain/data.json', JSON.stringify({ about: 'Written by scripts/take-over.mjs. Do not edit it here.', formulas: '/brain/formulas/formulas.css' }, null, 2) + '\n');
  // The letters of the formulas, for a note that has some.
  const formulas = read(path.join(JOURNAL, 'formulas.css')).toString();
  out.set('public/brain/formulas/formulas.css', formulas);
  for (const one of new Set(all(formulas, /url\((fonts\/[\w-]+\.woff2)\)/g))) out.set(`public/brain/formulas/${one}`, read(path.join(JOURNAL, one)));
}

// ---------- the journal: build.mjs makes its pages anew from the Markdown files, so a new entry comes along by itself ----------
{
  const made = fs.mkdtempSync(path.join(os.tmpdir(), 'journal-'));
  try {
    fs.copyFileSync(path.join(JOURNAL, 'cells.json'), path.join(made, 'cells.json')); // where the light runs: made with the pictures, which come from there too
    try {
      execFileSync(process.execPath, [path.join(STUDIO, 'assets/src/journal/build.mjs'), '--texts', '--out', made], { stdio: ['ignore', 'ignore', 'inherit'] });
    } catch {
      stop('The journal could not be made from its Markdown files (studio/assets/src/journal/build.mjs).');
    }
    const ready = (name) => read([made, JOURNAL].map((folder) => path.join(folder, name)).find((file) => fs.existsSync(file)) ?? path.join(JOURNAL, name));
    const entries = JSON.parse(ready('entries.json'));
    const signs = { amp: '&', lt: '<', gt: '>', quot: '"', nbsp: ' ' };
    const words = (text) => text.replace(/&(\w+);/g, (as, name) => signs[name] ?? as).trim();
    const pages = [];
    let journal = '';
    for (const slug of ['', ...entries.map((one) => one.slug)]) {
      const page = ready(path.join(slug, 'index.html')).toString();
      const inside = cut(page, /(<a class="skip"[\s\S]*?)<script type="module"/, `The body of the journal page "${slug}"`)
        .replace(/(["'])(?:\.\.\/)+stage\/(?=[#"'])/g, '$1/')
        .replace(/(["'\s])(?:\.\.\/)?pictures\//g, '$1/assets/journal/pictures/')
        .trim();
      if (/(?:href|src|srcset)="(?:\.\.\/)*(?:stage|journey|pictures)\//.test(inside)) stop(`The journal page "${slug}" still leads to a folder of the studio.`);
      out.set(`src/journal/pages/${slug || 'index'}.html`, `${withLegal(inside, `<a href="/legal/"><span data-de="${LEGAL.de}">${LEGAL.en}</span></a>`)}\n`);
      pages.push({ slug, title: words(cut(page, /<title>([^<]*)<\/title>/, 'The title of a journal page')), description: words(cut(page, /<meta name="description" content="([^"]*)"/, 'The description of a journal page')), ...(slug && { headline: words(cut(page, /<h1[^>]*>([\s\S]*?)<\/h1>/, 'The heading of a journal page').replace(/<[^>]+>/g, '')).replace(/\s+/g, ' ').trim(), dates: all(cut(page, /<p class="when">([\s\S]*?)<\/p>/, 'The dates of an entry'), /datetime="([\d-]+)"/g) }) });
      if (!slug) journal = all(page, /<link rel="stylesheet" href="([^"]+)">/g).map((one) => `/* ${path.basename(one)} */\n${ready(one)}`).join('\n');
    }
    out.set('src/journal/pages.json', JSON.stringify(pages, null, 2) + '\n');
    out.set('src/journal/entries.json', JSON.stringify(entries, null, 2) + '\n');
    // The same files in the same order as in the draft, for the page's own style file also holds the styles of its screens.
    out.set('src/journal/journal.css', `/* Written by scripts/take-over.mjs. Do not edit it here. */\n@layer stage {\n${journal}\n}\n`);
    for (const one of new Set(all(journal, /url\((fonts\/[\w-]+\.woff2)\)/g))) out.set(`src/journal/${one}`, ready(one));
    // The scripts, from journal.js on through everything it imports, and the data they ask for.
    const scripts = ['journal.js'];
    for (const one of scripts) {
      const text = noStyle(ready(one).toString()).replace(/new URL\((["`])([\w-]+\.json|pictures\/[^"`]*)\1, import\.meta\.url\)/g, '$1/assets/journal/$2$1');
      for (const next of all(text, /(?:\bfrom\s*|\bimport\s*\(?\s*)["']\.\/([\w-]+\.js)["']/g)) if (!scripts.includes(next)) scripts.push(next);
      out.set(`src/journal/${one}`, text);
    }
    const code = [...out].filter(([file]) => file.startsWith('src/journal/') && /\.(html|js)$/.test(file)).map(([, text]) => String(text)).join('\n');
    for (const name of new Set(all(code, /\/assets\/journal\/([\w-]+\.json)/g))) out.set(`public/assets/journal/${name}`, ready(name));
    for (const name of new Set([...all(code, /\/assets\/journal\/pictures\/([\w.-]+\.(?:webp|svg|png|jpe?g|gif|avif|mp4|webm))/g), ...['desktop', 'phone'].map((size) => `fibre-${size}.webp`)])) out.set(`public/assets/journal/pictures/${name}`, ready(`pictures/${name}`));
  } finally {
    fs.rmSync(made, { recursive: true, force: true });
  }
}

// ---------- the small pages: a wrong address, and imprint and privacy. Header, footer and head are those of the site (src/layouts/Small.astro) ----------
{
  const pages = {};
  for (const [name, from] of [['lost', '404.html'], ['legal', 'legal.html']]) {
    const page = read(path.join(SMALL, from)).toString();
    const main = cut(page, /(<main id="content"[\s\S]*?<\/main>)/, `The words of ${from}`)
      .replace(/<!--[\s\S]*?-->/g, '')
      .replace(/\s*<p class="draft"[\s\S]*?<\/p>/, ''); // the note to the owner stays in the studio
    // Every German text stands beside the English one, in data-de.
    const inDe = main
      .replace(/<(\w+)([^>]*?) data-de="([^"]*)"([^>]*)>[^<]*(?=<)/g, '<$1$2$4>$3')
      .replace(/ aria-label="[^"]*" data-de-label="([^"]*)"/g, ' aria-label="$1"')
      .replace(/\s*<p class="also"[\s\S]*?<\/p>/, '') // the one line of German on the English page
      .replace(/href="(\/(?:brain\/)?(?:#[\w/-]*)?)"/g, 'href="/de$1"')
      .replace(/href="(\/journal\/(?:[\w-]+\/)?)((?:#[^"]*)?)"/g, 'href="$1?de$2"');
    const inEn = main.replace(/ data-de(?:-label)?="[^"]*"/g, '');
    for (const text of [inEn, inDe]) if (/data-de|small-pages|<script/.test(text)) stop(`${from} holds something the site cannot show.`);
    out.set(`src/small/${name}.html`, inEn + '\n');
    out.set(`src/small/${name}.de.html`, inDe + '\n');
    const signs = { amp: '&', nbsp: ' ', quot: '"' };
    const words = (text) => text.replace(/&(\w+);/g, (as, one) => signs[one] ?? as).trim();
    pages[name] = { en: words(cut(page, /<title>([^<]*)<\/title>/, 'The title of a small page')), de: words(cut(page, /data-de-title="([^"]*)"/, 'The German title of a small page')) };
  }
  out.set('src/small/titles.json', JSON.stringify(pages, null, 2) + '\n');
  out.set('src/small/small.css', `/* Written by scripts/take-over.mjs. Do not edit it here. */\n@layer stage {\n${read(path.join(SMALL, 'small.css'))}\n}\n`);
}

// ---------- the few changes ----------
for (const [name, old, now] of CHANGES) {
  const text = String(out.get(`src/${name}`) ?? stop(`${name} is missing.`));
  if (text.split(old).length !== 2) stop(`In ${name} this must stand exactly once: ${old}. Correct CHANGES in scripts/take-over.mjs.`);
  out.set(`src/${name}`, text.replace(old, () => now));
}

for (const [file, text] of out) if (/^src\/journal\/.*\.js$/.test(file) && String(text).includes('import.meta.url')) stop(`${file} asks for a file that does not come along. Correct the part "the journal" in scripts/take-over.mjs.`);
for (const [file, text] of out) if (/^src\/(?:brain|journal)\/.*\.(?:js|html)$/.test(file) && /["'`(](?:\.\.\/)*(?:inside|stage|journey)\/(?!#)|["'`]pinned\//.test(String(text).replace(/^\s*\/\/.*$/gm, '').replace(/(?:from\s*|import\s*\()["'][^"']+["']/g, ''))) stop(`${file} still leads to a folder of the studio.`);

// ---------- what the scripts say in German: only these words go into the German pages, as data ----------
const say = (keys) => Object.fromEntries([...new Set(keys)].flatMap((key) => (german[key] ? [[key, german[key]]] : german.same.includes(key) ? [] : (missing.add(key), []))));
const spoken = [...out].filter(([file]) => /^src\/stage\/.*\.js$/.test(file)).flatMap(([, text]) => all(String(text), /\bt\("([^"]+)"/g));
const regions = Object.values(JSON.parse(read(path.join(NOTES, 'places.json')))).map((one) => one.name);
/** The first sentence of the index, as panel.js writes it */
const INTRO = cut(String(out.get('src/brain/panel.js')), /reader\.text\.replaceChildren\(make\("p", \{ textContent: say\("([^"]+)"\)/, 'The first sentence of the index');
const more = ['Skip to content', 'My brain in 3D, with notes', 'Index', 'Topics', 'Download my brain', 'Markdown files and pictures, opens in Obsidian', INTRO]; // what the site itself says on a German page
// The page hands its words on to the open brain when the language changes, so both carry the same ones.
const both = say([...spoken, ...all(String(out.get('src/brain/words.js')), /"([^"]+)": ""/g), ...regions, 'My brain in 3D, with notes']);
out.set('src/stage/words.json', JSON.stringify({ ...about, german: { scripts: both, site: say(more) }, index: INTRO }, null, 2) + '\n');

// ---------- pictures, data and fonts with an address of their own ----------
const FONTS = path.join(SITE, 'node_modules/@fontsource-variable');
const wanted = new Set();
for (const [file, content] of out) if (/\.(astro|html|css|js)$/.test(file)) for (const one of String(content).matchAll(/\/(assets|fonts|scenes)\/([\w@./-]+\.\w+)/g)) if (!one[0].startsWith('/assets/src/')) wanted.add(one[0]); // a comment may name a tool of the studio
// The drawing of the brain names its files piece by piece: A + "name", and one or two pictures for every view.
const drawing = String(out.get('src/stage/brain.js'));
const A = cut(drawing, /\bA = "(\/assets\/[\w/]+\/)"/, 'The folder of the brain pictures');
for (const name of all(drawing, /"(\w[\w-]*\.(?:webp|json|bin))"/g)) wanted.add(A + name);
// The volume for the turns and its list, each once more for phones: `volume-soft${PHONE}.bin`.
const turned = all(drawing, /`([\w-]+\$\{PHONE\}\.(?:bin|json))`/g).map((name) => ['', '-phone'].map((size) => name.replace('${PHONE}', size)));
const [volume, list] = ['.bin', '.json'].map((end) => turned.find(([name]) => name.endsWith(end)) ?? stop(`brain.js names no volume (${end}).`));
for (const name of turned.flat()) wanted.add(A + name);
const changedAt = (name) => fs.statSync(path.join(STUDIO, A, name)).mtimeMs;
for (const [large, small] of [volume, list]) if (changedAt(large) > changedAt(small) + 2000) stop(`${small} is older than ${large}, so phones would show another brain. Make it anew first.`);
const views = JSON.parse(read(path.join(STUDIO, A, list[0]))).views;
// Only the views a screen shows; the page asks for no other.
const shown = new Set([...out].filter(([file]) => file.startsWith('src/stage/screens/')).flatMap(([, content]) => all(String(content), /view: "(\w+)"/g)));
for (const [name, view] of Object.entries(views)) {
  if (!shown.has(name)) continue;
  if (view.still !== false && name !== 'side') for (const size of ['', '-phone']) wanted.add(`${A}${name}${size}.webp`);
  if (view.light) wanted.add(`${A}${name}-light.webp`);
}
// A screen with a picture folder of its own, "/assets/system-design/": there a name is a word, "_" and the size, put together while the page runs. What the screen names comes along, whole or by its word.
for (const [file, content] of out) {
  if (!file.startsWith('src/stage/screens/')) continue;
  const code = String(content).replace(/^\s*\/\/.*$/gm, '');
  for (const folder of all(code, /"(\/assets\/[\w/-]+\/)"/g)) {
    if (folder === A || folder === '/assets/stage/') continue;
    const named = fs.readdirSync(path.join(STUDIO, folder)).filter((name) => /\.(?:webp|json|bin)$/.test(name) && [name, name.split('_')[0]].some((one) => code.includes(`"${one}"`)));
    if (!named.length) stop(`${file} names nothing in ${folder}.`);
    for (const name of named) wanted.add(folder + name);
  }
}
// A picture with a small one for phones: `/assets/stage/hand-still${phone ? "-phone" : ""}.webp`.
for (const [file, content] of out) if (/\.js$/.test(file)) for (const [, start, end] of String(content).matchAll(/`(\/assets\/[\w/-]+)\$\{[^`{}]*"-phone"[^`{}]*\}(\.\w+)`/g)) for (const size of ['', '-phone']) wanted.add(start + size + end);
// Two still scans for the page without script (public/plain.css has a fixed name, so the addresses stand in the style of the page).
const STILLS = { analysis: 'behind', minds: 'minds-brain' };
const stills = (end) => `:root { ${Object.entries(STILLS).map(([screen, name]) => `--still-${screen}: url(/assets/stage/${name}${end}.webp);`).join(' ')} }`;
out.set('src/stage/stage.css', `${out.get('src/stage/stage.css')}${stills('')} @media (max-width: 480px) { ${stills('-phone')} }\n`);
for (const name of Object.values(STILLS).flatMap((one) => [one, `${one}-phone`])) if (!wanted.has(`/assets/stage/${name}.webp`) && !fs.existsSync(path.join(PAGE, 'screens', `${name}.webp`))) stop(`The picture ${name}.webp for the page without script is not there any more.`);
for (const one of wanted) if (!one.startsWith('/assets/journal/') && !out.has(`public${one}`)) out.set(`public${one}`, read(one.startsWith('/fonts/') ? path.join(FONTS, one.slice(7)) : path.join(STUDIO, one.startsWith('/scenes/') ? 'live/main-page' : '.', one)));
// The pictures of the scripts with a fixed address: every file beside them whose name stands in them. "-phone" and a number at the end are put on while the page runs.
for (const [file, text] of [...out].filter(([, text]) => String(text).includes('new URL("/assets/stage/", location.href)'))) {
  if (!file.startsWith('src/stage/screens/')) continue;
  const code = String(text).replace(/^\s*\/\/.*$/gm, '');
  const files = fs.readdirSync(path.join(PAGE, 'screens')).filter((name) => {
    const stem = /^(.+?)(?:-\d+)?(?:-phone)?\.(?:webp|json|bin)$/.exec(name)?.[1];
    return stem && new RegExp(`["'\`]${stem}(?:["'\`.$]|-(?:phone|\\d|["'\`$]))`).test(code);
  });
  if (!files.length) stop(`${file} names no picture beside it.`);
  for (const name of files) out.set(`public/assets/stage/${name}`, read(path.join(PAGE, 'screens', name)));
}

// ---------- an address such as "/stage/screens/minds.js" exists only on the studio's own server ----------
for (const [file, content] of out) {
  if (!file.startsWith('src/') || !file.endsWith('.js')) continue;
  const found = String(content).replace(/^\s*\/\/.*$/gm, '').match(/(?:\bfrom\s*|\bimport\s*\(?\s*)["'`]\/[^"'`]+["'`]/);
  if (found) stop(`${file} says ${found[0]}. In the site there is no such address: write it from the file itself, such as "../stage/...".`);
}

// ---------- the journal has the name people look for in its address; the studio calls it /journal/. The notes say it too, but `pnpm notes` writes them without this script: scripts/finish.mjs ----------
for (const [file, content] of out) if (/\.(astro|html|js|json)$/.test(file) && !file.startsWith('public/brain/pinned/')) out.set(file, ours(String(content)));

// ---------- nothing private, nothing that only exists on this computer (lines of comment are left out by the build) ----------
for (const [file, content] of out) {
  if (!/\.(astro|html|css|js|json|md)$/.test(file)) continue;
  const found = String(content).replace(/^\s*\/\/.*$/gm, '').replace(PUBLIC_MAIL, '').match(/localhost|127\.0\.0\.1|\b(?:10|192\.168|172\.(?:1[6-9]|2\d|3[01]))(?:\.\d{1,3}){2,3}\b|\/Users\/|mailto:|tel:|[\w.+-]+@[\w-]+\.(?!js\b)[a-z]{2,}/);
  if (found && !file.endsWith('LICENSE.md')) stop(`${file} holds "${found[0]}", which must not go into the site.`);
}

// ---------- write only what is different ----------
// ---------- text shows at once, in the nearest font every computer has, until our own is there (its sizes: src/styles/site.css) ----------
for (const [file, content] of out) {
  if (!file.endsWith('.css')) continue;
  let text = String(content).replace(/@font-face\s*\{(?![^}]*font-display)/g, '$& font-display: swap;');
  if (['src/stage/stage.css', 'src/journal/journal.css'].includes(file)) text = text.replace(/"(Zalando Sans(?: Expanded)?)", (?="Helvetica Neue")/g, '"$1", "$1 at first", ');
  out.set(file, text);
}

// ---------- a fingerprint in the names of folders whose files belong together ----------
// The host lets browsers keep every file for ten minutes. Without this, somebody who comes back could get the new list with the old brain.
for (const folder of ['/assets/stage/', '/assets/system-design/', '/assets/journal/', '/brain/scan/', '/brain/formulas/']) {
  const inside = [...out.keys()].filter((file) => file.startsWith(`public${folder}`)).sort();
  if (!inside.length) continue;
  const print = createHash('sha256');
  for (const file of inside) print.update(file).update(out.get(file));
  const now = `${folder.slice(0, -1)}-${print.digest('hex').slice(0, 8)}/`;
  for (const file of inside) {
    out.set(file.replace(folder, now), out.get(file));
    out.delete(file);
  }
  for (const [file, content] of out) if (/\.(?:js|css|astro|html|json)$/.test(file) && file.startsWith('src/')) out.set(file, String(content).replaceAll(folder, now));
}

const files = [...out.keys()].sort();
const at = (file) => path.join(SITE, file);
const { files: before = [], notes = {} } = fs.existsSync(at(LIST)) ? JSON.parse(fs.readFileSync(at(LIST), 'utf8')) : {};
out.set(LIST, JSON.stringify({ about: 'Written by scripts/take-over.mjs. Do not edit these files here.', files }, null, 2) + '\n');
const changed = [...out].filter(([file, content]) => !fs.existsSync(at(file)) || !fs.readFileSync(at(file)).equals(Buffer.from(content)));
const gone = before.filter((file) => !out.has(file) && fs.existsSync(at(file)));
// Before the new brain, notes could be written in the site itself. One that was changed there must first go to the studio.
const sum = (content) => createHash('sha256').update(content).digest('hex').slice(0, 16);
const own = Object.entries(notes).filter(([file, was]) => gone.includes(file) && sum(fs.readFileSync(at(file))) !== was).map(([file]) => file);
if (own.length) stop(`These notes were changed in the site and would be lost. Bring them into studio/assets/src/brain-notes/notes first: ${own.join(', ')}`);
if (!values.check && !fs.existsSync(at('scripts/brain-pages.mjs'))) stop('The pages for the new brain are not in the site yet (studio/tasks/switch-over). Only --check works until then.');
if (values.list) for (const file of files) console.log(`${String(Buffer.byteLength(out.get(file))).padStart(9)}  ${file}`);
for (const [file] of changed) console.log(`${values.check ? 'different' : 'brought'}: ${file}`);
for (const file of gone) console.log(`${values.check ? 'no longer needed' : 'removed'}: ${file}`);
console.log(changed.length || gone.length ? `${changed.length} files ${values.check ? 'differ' : 'brought'}, ${gone.length} ${values.check ? 'no longer needed' : 'removed'}, ${files.length} in all.` : `The site has the newest state (${files.length} files).`);
if (missing.size) console.log(`No German text in studio/words/de.json, so these stay English: ${[...missing].join(' | ')}`);
if (values.check) process.exit(changed.length || gone.length ? 1 : 0);
for (const [file, content] of changed) {
  fs.mkdirSync(path.dirname(at(file)), { recursive: true });
  fs.writeFileSync(at(file), content);
}
for (const file of gone) {
  fs.rmSync(at(file));
  for (let folder = path.dirname(at(file)); !fs.readdirSync(folder).length; folder = path.dirname(folder)) fs.rmdirSync(folder);
}
