// Builds the journal "Large Language Mind": node studio/assets/src/journal/build.mjs
//   --texts          keeps the pictures that are there; only a new entry gets its own
//   --out <folder>   writes there and leaves the draft alone; pictures that the draft has are not made again (website/scripts/take-over.mjs)
// Every Markdown file with a date in the folder of the journal (../brain-notes/notes/Large Language Mind/) becomes a page of its own. Only the date and a text are needed; the first page, the lenses and the lists follow from the front matter (see README.md).
// Nothing is changed in the texts. Formulas are set here, so no page asks another server for anything.
import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import { createRequire } from 'node:module'
import { hero, specimen, lenses } from './pictures.mjs'
import { sharp } from './cells.mjs'
import { make, NOTES } from '../brain-notes/notes.mjs'
import { network } from './network-section.mjs'
const here = import.meta.dirname, root = path.join(here, '../../../..'), main = path.join(root, 'studio/live/main-page'), draft = path.join(main, 'journal/'), out = process.argv.includes('--out') ? path.join(path.resolve(process.argv[process.argv.indexOf('--out') + 1]), '/') : draft, need = createRequire(path.join(root, 'website/x.js')), store = ['website/node_modules/satteri', 'website/node_modules/.pnpm/node_modules/satteri'].map((p) => path.dirname(path.join(root, p))).find((p) => fs.existsSync(path.join(p, 'satteri'))) // pnpm lays its packages out in one of these two ways
/** where a picture is: in the draft, or here because it is new. missing: it has to be made */
const picture = (name) => { const file = [out, draft].map((d) => d + 'pictures/' + name).find((f) => fs.existsSync(f)); return { file: file ?? out + 'pictures/' + name, missing: !file } }
const fault = (...says) => { console.error(...says); process.exitCode = 1 } // whoever called this must know
const katex = need('katex'), yaml = createRequire(path.join(store, 'x.js'))('yaml'), { markdownToHtml } = await import(path.join(store, 'satteri/dist/index.js'))
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'), smart = (s) => esc(s).replace(/(^|[\s(])&quot;/g, '$1“').replace(/&quot;/g, '”').replace(/'/g, '’')
const DE = { ...JSON.parse(fs.readFileSync(path.join(root, 'studio/words/de.json'), 'utf8')), ...JSON.parse(fs.readFileSync(path.join(here, 'frame-de.json'), 'utf8')) }
/** a word of the frame (never of the texts): English, with the German one beside it */
const t = (en, tag = 'span', more = '') => { if (!DE[en]) console.error('No German for:', en); return `<${tag}${more} data-de="${esc(DE[en] ?? en)}">${esc(en)}</${tag}>` }
/** a label nobody sees, for screen readers: English, with the German one beside it */
const label = (en) => { if (!DE[en]) console.error('No German for:', en); return `aria-label="${esc(en)}" data-de-label="${esc(DE[en] ?? en)}"` }
const site = yaml.parse(fs.readFileSync(path.join(here, '_config.yml'), 'utf8')), site_intro = site.intro.trim()
const dayDe = (d) => new Date(d).toLocaleDateString('de-DE', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })
const day = (d, short) => new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: short ? 'short' : 'long', year: 'numeric', timeZone: 'UTC' })

// ---------- the notes ----------
// The folder is read by the note tool of the brain, so both always know the same entries. It works in a folder of its own that goes afterwards; the places in the brain are only read
const from = process.argv.includes('--notes') ? path.resolve(process.argv[process.argv.indexOf('--notes') + 1]) : NOTES, made = fs.mkdtempSync(path.join(os.tmpdir(), 'entries-')), known = path.join(here, '../brain-notes/kept.json')
process.on('exit', () => fs.rmSync(made, { recursive: true, force: true })); if (fs.existsSync(known)) fs.copyFileSync(known, made + '/kept.json')
const brain = await make({ from, to: made, address: 'BRAIN/' }), roman = (n) => [[10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']].reduce((s, [v, l]) => { while (n >= v) { s += l; n -= v } return s }, ''), byDate = (a, b) => new Date(b.date) - new Date(a.date) || (a.slug < b.slug ? -1 : 1)
const notes = brain.shown.filter((n) => n.entry).map((n) => { const h = n.head, title = h.title ?? n.en.title, seed = [...n.slug].reduce((s, c) => (s * 31 + c.charCodeAt(0)) % 997, 7); return { ...h, title, date: n.date, body: n.en.body, inBrain: n, id: n.id, slug: n.slug, old: n.old[0], source: n.old[0]?.replace(/\.html$/, '.md'), name: h.headline ?? title, summary: h.summary ?? n.lineShown, topics: [h.topics ?? n.tags].flat(), neuron: h.neuron ?? { type: seed % 2 ? 'pyramidal' : 'purkinje', seed } } }).sort(byDate)
notes.forEach((n, i) => (n.numeral ??= roman(notes.length - i)))
/** what only Obsidian knows (links in double brackets, callouts, marks, pictures beside the note) is set by the note tool; everything else as before */
const OBSIDIAN = /\[\[|^[ \t]*>[ \t]*\[!|==\S|%%|\^\[|^\s*[-*+] \[[ xX]\]|!\[[^\]]*\]\((?!https?:)/m
const OWN = /^!\[[^\n]*\]\((?!https?:)[^\n]*\)[^\n]*(?:\n[^\n]*\S[^\n]*)*/gm, FIGURE = /<figure\b[\s\S]*?<\/figure>/g, taken = (html) => html.replace(/BRAIN\/notes\/(pictures|files)\/([\w.-]+)/g, (_, kind, f) => { const to = out + 'pictures/note-' + f; fs.copyFileSync(`${made}/notes/${kind}/${f}`, to); return '../pictures/note-' + f })
function fromBrain(n) {
  const contents = []; for (const h of n.inBrain.textEn.headings) if (h.level === 2 || !contents.length) contents.push({ id: h.id, says: esc(h.text), parts: [] }); else if (h.level === 3) contents.at(-1).parts.push({ id: h.id, says: esc(h.text) })
  const html = taken(n.inBrain.textEn.html).replace(/href="#note-([^"]+)"/g, 'href="../../stage/#brain/$1"').replace(/<div class="table">/g, `<div class="table" tabindex="0" role="region" data-may-overflow ${label('Table')}>`)
  return { html, contents }
}

const math = (tex, big) => katex.renderToString(tex.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').trim(), { displayMode: big, throwOnError: true })
async function text(n) {
  // a picture that lies beside the entry is set by the note tool (it knows the file for the phone), the text around it as before
  const own = (n.inBrain.textEn.html.match(FIGURE) ?? []).filter((f) => f.includes('"BRAIN/notes/pictures/')), body = n.body.replace(OWN, '\nFIGUREFROMTHENOTE\n'); if (OBSIDIAN.test(body) || own.length !== (n.body.match(OWN) ?? []).length) return fromBrain(n)
  // "$50M" is money, not the beginning of a formula
  let h = markdownToHtml(body.replace(/\$(?=\d)/g, '\\$'), { features: { gfm: true, math: true, smartPunctuation: { dashes: false } } }).html
  h = h.replace(/<p><code class="language-math math-inline">([\s\S]*?)<\/code><\/p>|<pre><code class="language-math math-display">([\s\S]*?)<\/code><\/pre>/g, (_, a, b) => `<div class="formula">${math(a ?? b, true)}</div>`).replace(/<code class="language-math math-inline">([\s\S]*?)<\/code>/g, (_, a) => math(a, false))
  const many = h.split('<table>').length > 2; let table = 0 // several tables are told apart by a number
  h = h.replace(/<hr\s*\/?>/g, '').replace(/<table>/g, () => `<div class="table" tabindex="0" role="region" data-may-overflow ${many ? label('Table').replace(/="([^"]+)"/g, `="$1 ${++table}"`) : label('Table')}><table>`).replace(/<\/table>/g, '</table></div>')
  let i = 0, k = 0; const contents = []
  h = h.replace(/<h2[^>]*>([\s\S]*?)<\/h2>/g, (_, s) => { const id = 'section-' + ++i; return `<h2 id="${id}">${s}</h2>` }).replace(/<h([34])[^>]*>([\s\S]*?)<\/h\1>/g, (_, l, s) => `<h${l} id="part-${++k}">${s}</h${l}>`)
  for (const [, l, id, s] of h.matchAll(/<h([23]) id="([^"]+)">([\s\S]*?)<\/h\1>/g)) { const says = s.replace(/<span class="katex">[\s\S]*?<annotation[^>]*>([\s\S]*?)<\/annotation>[\s\S]*?<span class="katex-html"[\s\S]*?<\/span><\/span><\/span><\/span>/g, '$1').replace(/<[^>]+>/g, ''); l === '2' || !contents.length ? contents.push({ id, says, parts: [] }) : contents.at(-1).parts.push({ id, says }) }
  // a picture with the line below it. Pictures from elsewhere are kept here, so that nobody else is asked for them
  for (const [all, src, alt, cap] of [...h.matchAll(/<p><img src="([^"]+)" alt="([^"]*)"[^>]*>\s*(?:<br\s*\/?>)?\s*(?:<em>([\s\S]*?)<\/em>)?<\/p>/g)]) {
    const name = 'picture-' + path.basename(src).toLowerCase().replace(/\.\w+$/, '').replace(/[^a-z0-9]+/g, '-') + '.webp', { file, missing } = picture(name)
    if (missing) { const keep = path.join(from, path.dirname(n.inBrain.path), 'pictures', path.basename(src)); if (fs.existsSync(keep)) await sharp(keep).grayscale().linear(1, -6).resize({ width: 1800, withoutEnlargement: true }).webp({ quality: 82 }).toFile(file); else { fault('Picture missing in the folder pictures beside the entry:', src); continue } }
    const m = await sharp(file).metadata(); h = h.replace(all, `<figure><img src="../pictures/${name}" width="${m.width}" height="${m.height}" alt="${alt}" loading="lazy" decoding="async">${cap ? `<figcaption>${cap}</figcaption>` : ''}</figure>`)
  }
  h = h.replace(/<p>FIGUREFROMTHENOTE<\/p>/g, () => taken(own.shift()))
  h = h.replace(/<p>(Author: [\s\S]*?)<\/p>\s*$/, (_, s) => `<p class="author">${s.replace(/\n/g, '<br>')}</p>`)
  return { html: h, contents }
}

// ---------- the frame: header, menu, signs and footer are read from the main page, so they stay the same ----------
const stage = fs.readFileSync(path.join(main, 'stage/index.html'), 'utf8'), pick = (re) => stage.match(re)[0]
const says = (h) => h.replace(/(<a\b[^>]*>)((?:<svg[\s\S]*?<\/svg>)?)([^<>]+)(<\/a>)/g, (all, a, s, w, z) => (DE[w] && DE[w] !== w && !/lang/.test(a) ? a + s + `<span data-de="${esc(DE[w])}">${w}</span>` + z : all))
/** the sign of the search, from the brain */
const SEARCH = fs.readFileSync(path.join(main, 'inside/index.html'), 'utf8').match(/<symbol id="i-search"[\s\S]*?<\/symbol>/)[0]
const frame = (up, self) => {
  const way = (h) => says(h.replace(/<a([^>]*)href="#([a-z]*)"([^>]*)>/g, (_, a, id, b) => `<a${a}href="${up}../stage/${id ? '#' + id : ''}"${b.replace(/ data-open-head/, '')}>`).replace(/href="\?"/g, 'href="?en"')).replaceAll('<a class="llm" href="/journal/">', `<a class="llm" href="${up || './'}" aria-current="${up ? 'true' : 'page'}">`).replace(/aria-label="([^"]+)"/g, (all, en) => (DE[en] ? label(en) : all))
  const brain = `${up}../stage/#brain/${self}`
  return {
    top: way(pick(/<header class="top">[\s\S]*?<\/header>/)) + '\n' + way(pick(/<dialog class="ways-all"[\s\S]*?<\/dialog>/)), signs: pick(/<svg width="0" height="0"[\s\S]*?<symbol id="i-copy"[\s\S]*?<\/svg>/).replace('</svg>', SEARCH + '</svg>'),
    foot: way(pick(/<footer class="foot">[\s\S]*?<\/footer>/)).replace(/<a href="[^"]*">(<span[^>]*>Read my mind<\/span>)<\/a>/, `<a href="${brain}">$1</a>`).replace(/(data-sources>)Picture sources</, `$1${t('Picture sources')}<`),
  }
}
const lay = (up, self, title, about, inner) => { const f = frame(up, self); return `<!doctype html>
<html lang="en">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
<meta name="description" content="${esc(about)}">
${pick(/<link rel="icon"[^>]*>/)}
<link rel="stylesheet" href="${up}../journey/page.css">
<link rel="stylesheet" href="${up}../stage/stage.css">
<link rel="stylesheet" href="${up}formulas.css">
<link rel="stylesheet" href="${up}journal.css">${up ? '' : '\n<link rel="stylesheet" href="network.css">\n<link rel="stylesheet" href="find.css">'}
<a class="skip" href="#content">${t('Skip to content')}</a>
${f.top}
${f.signs}
${inner}
${f.foot}
<dialog class="sheet" aria-labelledby="sources"><h2 id="sources" tabindex="-1" autofocus>${t('Picture sources')}</h2>
  <p>${t('The cells on the first page and beside the entries are drawn by a program. They are not scans.')}</p>
  <p>${t('Brain: section of the cerebellum of a mouse,')} <a href="https://commons.wikimedia.org/wiki/File:Mouse_cerebellar_sclices_showing_Purkinje_neurons.jpg">Achinraj</a>, <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>, ${t('changed')}.</p>
  <p>${t('Learning: four-week-old neurons in the hippocampus,')} <a href="https://commons.wikimedia.org/wiki/File:4-week-old_neurons_(7184654817).jpg">Jason Snyder</a>, <a href="https://creativecommons.org/licenses/by/2.0/">CC BY 2.0</a>, ${t('changed')}.</p>
  <button class="second" type="button">${t('Close')}</button></dialog>
<script type="module" src="${up}journal.js"></script>
</html>
` }
/** on the German page: one quiet line, for the entries are in English only */
const onlyEnglish = (tag = 'span') => `<${tag} class="tongue" data-in="de" lang="de" hidden>Dieser Eintrag ist auf Englisch.</${tag}>`
const icon = (n) => `<svg class="icon" aria-hidden="true"><use href="#i-${n}"/></svg>`
const dates = (n) => `<time datetime="${new Date(n.date).toISOString().slice(0, 10)}" data-de="${dayDe(n.date)}">${day(n.date)}</time>${n.last_update && +new Date(n.last_update) !== +new Date(n.date) ? `, ${t('revised')} <time datetime="${new Date(n.last_update).toISOString().slice(0, 10)}" data-de="am ${dayDe(n.last_update)}">${day(n.last_update)}</time>` : ''}`
const cell = (n, up, lazy = true) => `<img class="own" src="${up}pictures/cell-${n.slug}.webp" width="1120" height="1200" alt="" decoding="async"${lazy ? ' loading="lazy"' : ' fetchpriority="high"'}>`

// ---------- pictures ----------
fs.mkdirSync(out + 'pictures', { recursive: true }); fs.mkdirSync(out + 'fonts', { recursive: true })
if (!process.argv.includes('--texts')) { fs.writeFileSync(out + 'cells.json', JSON.stringify(await hero(out + 'pictures/'))); await lenses(out + 'pictures/') }
for (const n of notes) { const { file, missing } = picture(`cell-${n.slug}.webp`); if (missing || !process.argv.includes('--texts')) await specimen(missing ? file : out + `pictures/cell-${n.slug}.webp`, n.neuron ?? { seed: 1 }) }
{ // the letters of the formulas, from KaTeX as it is installed for the website: only the three files the notes need are ever loaded
  const from = path.join(root, 'website/node_modules/katex/dist/'), css = fs.readFileSync(from + 'katex.min.css', 'utf8'); fs.writeFileSync(out + 'formulas.css', css.replace(/,url\([^)]*\.(?:woff|ttf)\) format\("[^"]*"\)/g, ''))
  for (const f of fs.readdirSync(from + 'fonts')) if (f.endsWith('.woff2')) fs.copyFileSync(from + 'fonts/' + f, out + 'fonts/' + f)
}
for (const f of ['journal.css', 'journal.js', 'hero.js', 'network.css', 'network-section.js', 'find.css', 'find.js']) fs.copyFileSync(path.join(here, 'page', f), out + f)
// the net: its program is the one of the 3D brain, its data only what the net needs
for (const f of ['network.js', 'search.js']) fs.copyFileSync(path.join(main, 'inside', f), out + f)
fs.writeFileSync(out + 'network.json', JSON.stringify({ index: brain.network.index, notes: brain.network.notes.map(({ id, title, short, kind, parent, level, links, link, lang, line, words, date }) => ({ id, title, short, kind, parent, level, links, link, lang, line, words, date })) }).replace(/\{"id"/g, '\n{"id"') + '\n')

// what there is, with the addresses the entries had in the old journal: website/scripts/take-over.mjs makes the pages and the ways from the old addresses from it
fs.writeFileSync(out + 'entries.json', JSON.stringify(notes.map((n) => ({ slug: n.slug, file: n.source ?? n.inBrain.path, old: n.old ?? n.slug + '.html', title: n.title, headline: n.headline, summary: n.summary, date: new Date(n.date).toISOString().slice(0, 10) })), null, 1) + '\n')

// ---------- the first page ----------
const boxes = JSON.parse(fs.readFileSync(out + 'cells.json', 'utf8')), place = (n) => { const { box: [X, Y, W, H], fibre: { box: [x, y, w, h] } } = boxes[n]; return [(x - X) / W, (y - Y) / H, w / W, h / H].map((v, i) => `--${n[0]}${i}:${(v * 100).toFixed(4)}%`).join(';') } // where the picture of the fibre lies
fs.writeFileSync(out + 'index.html', lay('', 'journal', 'Large Language Mind', site_intro, `<main id="content">
  <div class="opening">
    <div class="pair" aria-hidden="true" data-may-overflow>
      <picture><source media="(max-aspect-ratio: 1/1), (max-width: 480px)" srcset="pictures/cell-phone.webp"><img src="pictures/cell-desktop.webp" alt="" fetchpriority="high"></picture>
      <picture class="lit"><source media="(max-aspect-ratio: 1/1), (max-width: 480px)" srcset="pictures/cell-phone-lit.webp"><img src="pictures/cell-desktop-lit.webp" alt=""></picture>
      <picture class="fibre" style="${place('desktop')};${place('phone')}"><source media="(max-aspect-ratio: 1/1), (max-width: 480px)" srcset="pictures/fibre-phone.webp"><img src="pictures/fibre-desktop.webp" alt=""></picture>
      <canvas></canvas>
      <button class="fire" type="button" tabindex="-1"></button>
    </div>
    <h1>Large&nbsp;Language Mind</h1>
    <p class="intro">${esc(site_intro)}</p>
    <button class="send" type="button">${t('Send a signal from the neuron into the network')}</button>
  </div>
${brain.network.notes.length ? network({ data: brain.network, t, smart }) : ''}  <div class="lenses" id="lenses">
    <div class="three">${site.lenses.map((l) => { const mine = notes.filter((n) => n.lenses?.[l.key]); return `
      <div class="lens" data-lens="${l.key}">
        <a class="view" href="#entries" data-show="${l.key}" tabindex="-1" aria-hidden="true"><img src="pictures/lens-${l.key}.webp" width="896" height="960" alt="" loading="lazy" decoding="async"></a>
        <h2><a href="#entries" data-show="${l.key}">${l.title}</a></h2>
        <p>${esc(l.sub)}</p>
        <ul>${mine.slice(0, 3).map((n) => `<li><a href="${n.slug}/">${smart(n.lenses[l.key])}</a></li>`).join('')}</ul>
      </div>` }).join('')}
    </div>
  </div>
  <div class="entries" id="entries">
    <div class="bar">${t('Entries', 'h2')}
      <p class="show" role="group" ${label('Show')}><button type="button" data-key="" aria-pressed="true">${t('All')}</button>${site.lenses.map((l) => `<button type="button" data-key="${l.key}" aria-pressed="false">${l.title}</button>`).join('')}</p></div>
    <form class="find" role="search" hidden><svg class="icon" aria-hidden="true"><use href="#i-search"/></svg><label for="find">${t('Search the journal and my notes')}</label><input id="find" type="search" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="search"><button type="button" hidden ${label('Clear')}><svg class="icon" aria-hidden="true"><use href="#i-close"/></svg></button></form><div class="found" hidden></div><p class="sr" role="status"></p>
    <ul>${notes.map((n) => `
      <li data-lenses="${Object.keys(n.lenses ?? {}).join(' ')}"><a href="${n.slug}/">${cell(n, '')}
        <span class="number">${n.numeral}</span>
        <h3 lang="en">${smart(n.name)}</h3>
        <p class="summary" lang="en">${smart(n.summary)}</p>${Object.entries(n.lenses ?? {}).map(([k, v]) => `<p class="summary" lang="en" data-for="${k}" hidden>${smart(v)}</p>`).join('')}
        <p class="about"><span class="when">${dates(n)}</span><span class="topics" lang="en">${smart(n.topics.slice(0, 4).join(', '))}</span>${onlyEnglish()}</p></a></li>`).join('')}
    </ul>
    <p class="none" hidden>${t('No entry under this lens yet.')}</p>
  </div>
</main>`))

// ---------- one page for every entry ----------
for (const [i, n] of notes.entries()) {
  const { html, contents } = await text(n), next = notes[(i + 1) % notes.length], folder = out + n.slug + '/', stand = n.standfirst ? markdownToHtml(n.standfirst).html.replace(/^<p>|<\/p>\s*$/g, '') : ''
  fs.mkdirSync(folder, { recursive: true })
  fs.writeFileSync(folder + 'index.html', lay('../', n.id, `${smart(n.name)} · Large Language Mind`, n.summary, `<main id="content" class="entry">
  <div class="head-of">
    <p class="where"><a href="../#entries">Large Language Mind</a></p>
    <h1 lang="en">${smart(n.name)}</h1>
    ${stand ? `<p class="stand" lang="en">${stand}</p>` : ''}
    <p class="when">${t('Entry')} ${n.numeral}, ${dates(n)}</p>
    ${onlyEnglish('p')}
    ${cell(n, '../', false)}
  </div>
  <div class="reading">
    <nav class="contents" ${label('Contents')}><button class="open" type="button" aria-expanded="false">${t('Contents')}<b></b></button><ol>${contents.map((c) => `<li><a href="#${c.id}">${c.says}</a>${c.parts.length ? `<ol>${c.parts.map((p) => `<li><a href="#${p.id}">${p.says}</a></li>`).join('')}</ol>` : ''}</li>`).join('')}</ol></nav>
    <article class="prose" lang="en">
${html}
    </article>
    <aside class="filed" ${label('About this entry')}>
      ${n.topics.length || Object.keys(n.lenses ?? {}).length ? `<dl>${site.lenses.filter((l) => n.lenses?.[l.key]).map((l) => `<div><dt>${l.title}</dt><dd>${smart(n.lenses[l.key])}</dd></div>`).join('')}${n.topics.length ? `<div>${t('Topics', 'dt')}<dd>${n.topics.map((x) => smart(x)).join(', ')}</dd></div>` : ''}</dl>` : ''}
      <p><a href="../../stage/#brain/${n.id}">${t('See its place in the brain')}</a></p>
${n.source ? `      <p><a href="${site.github_repo}/blob/main/notes/${encodeURIComponent(n.source)}">${t('Read the source on GitHub')}${icon('external')}</a></p>` : ''}
    </aside>
  </div>
  ${next !== n ? `<a class="next" href="../${next.slug}/">${cell(next, '../')}${t('Next entry')}<b>${smart(next.name)}</b>${icon('arrow')}</a>` : ''}
</main>`))
  // nothing of the text may be lost or changed: the words of the Markdown file against the words of the page
  const words = (s) => s.toLowerCase().replace(/[“”"’'‘]/g, '').match(/[\p{L}\p{N}]+/gu) ?? [], plain = (h) => h.replace(/<span class="katex-html"[\s\S]*?<\/annotation>|/g, '').replace(/<annotation[\s\S]*?<\/annotation>/g, '').replace(/<(?!\/?(?:b|strong|em|i|a|code|span)\b)[^>]+>/g, ' ').replace(/<[^>]+>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'")
  const want = words(n.body.replace(/!\[([^\]]*)\]\([^)]*\)/g, '').replace(/\]\((?:[^()]|\([^)]*\))*\)/g, ']').replace(/\$\$[^$]+\$\$|\$(?!\d)[^$\n]+?\$/g, ' ').replace(/^\s*\d+\. /gm, '').replace(/[*_`]/g, '')), got = words(plain(html.replace(/<span class="katex">[\s\S]*?<\/annotation><\/semantics><\/math><\/span>[\s\S]*?(?=<\/span><\/span>(?:<\/span>)*)/g, ' ')))
  console.log(n.slug, '| words in the file', want.length, '| on the page', got.length)
}
