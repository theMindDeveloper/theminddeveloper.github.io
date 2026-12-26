// The network's section on the journal's first page: its markup and its words. Its looks are in page/network.css, its behaviour in page/network-section.js, the drawing in studio/live/main-page/inside/network.js.
// build.mjs calls network(). data: { index, notes } with every entry and every heading. t(words, tag, more): an English word of the frame with its German one from frame-de.json. smart(text): text of an entry, safe for HTML
/** the net as words: every entry with all its headings, each a link. It is there without any script; journal.js puts the picture of the net in its place */
const list = (all, smart) => { const way = (l) => l.replace(/^\/journal\//, ''); return `<ul>${all.filter((n) => n.kind === 'entry').sort((a, b) => (a.date < b.date ? 1 : -1)).map((e) => { const mine = all.filter((p) => p.parent === e.id), top = Math.min(...mine.map((p) => p.level)); let open = false; return `
      <li><a href="${way(e.link)}" lang="en">${smart(e.short ?? e.title)}</a>${mine.length ? `<ul lang="en">${mine.map((p) => { const s = p.level === top ? `${open ? '</ul></li>' : ''}<li><a href="${way(p.link)}">${smart(p.short ?? p.title)}</a><ul>` : `<li><a href="${way(p.link)}">${smart(p.short ?? p.title)}</a></li>`; if (p.level === top) open = true; return s }).join('')}</ul></li></ul>` : ''}</li>` }).join('').replaceAll('<ul></ul>', '')}
    </ul>` }

export const network = ({ data, t, smart }) => `  <section class="net" id="network" aria-labelledby="net-name">
    <div class="says"><button class="out" type="button" hidden>${t('All entries')}</button>
      <div class="net-here">${t('The index', 'h2', ' id="net-name"')}
        ${t('Every entry and its chapters, in the order they are read.', 'p')}
        <button class="as" type="button" aria-controls="net-list" aria-expanded="true" hidden>${t('Show as a list')}${t('Show as a network', 'span', ' hidden')}</button></div>
      <div class="net-now" hidden><p class="net-title" lang="en"></p><p class="net-first" lang="en"></p><a class="read" href="#entries">${t('Read the entry')}${t('Read this chapter', 'span', ' hidden')}</a></div></div>
    <div class="place" hidden></div>
    <div class="list" id="net-list">${list(data.notes, smart)}</div>
  </section>
`
