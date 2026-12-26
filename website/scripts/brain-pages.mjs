/**
 * The pages of the brain that need no script: the index (/brain/, and /de/brain/ with German words around it), one page for every category (/brain/topic/<id>/) and one for every note (/brain/<id>/). The notes are English only.
 * They are made from the same files the 3D brain reads (public/brain/pinned/), which studio/assets/src/brain-notes/notes.mjs writes (`pnpm notes`, take-over, or the workflow on GitHub). Order, lists and names are those of the reading place (src/brain/panel.js, list.js).
 * An entry of the journal and the words of the main page have a page already: links lead there. Used by src/pages/brain and astro.config.mjs.
 */
import fs from 'node:fs';
import path from 'node:path';
import { JOURNAL, ours } from './addresses.mjs';

/**
 * @typedef {'en' | 'de'} Language
 * @typedef {{ id: string, title: string, short?: string, topic: string, size: number, links: string[], line?: string, kind: string, link?: string, file?: string, date?: string }} Note
 * @typedef {{ id: string, name: string, centre?: string, parent?: string, links?: string[], file?: string }} Topic
 * @typedef {{ html: string, back?: string[] }} Text
 * @typedef {{ to: string, name: string, line?: string, lang?: string, now?: boolean, deep?: boolean, box?: boolean }} Row
 */

const SITE = process.cwd();
const json = (/** @type {string} */ address) => JSON.parse(ours(fs.readFileSync(path.join(SITE, 'public', address), 'utf8')));
const escape = (/** @type {string} */ text) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const plain = (/** @type {string} */ html) => html.replace(/<(?:script|style|annotation)\b[\s\S]*?<\/(?:script|style|annotation)>/g, '').replace(/<[^>]+>/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();

/** The order of a category: its middle first, then the largest. */
const sorted = (/** @type {Note[]} */ notes, /** @type {Topic} */ topic) => notes.filter((one) => one.topic === topic.id).sort((a, b) => Number(b.id === topic.centre) - Number(a.id === topic.centre) || b.size - a.size || a.title.localeCompare(b.title));

/** Categories in the order of the list; one that stands under another comes right after it. */
export function tree(/** @type {Topic[]} */ topics) {
  /** @type {{ topic: Topic, deep: boolean }[]} */
  const out = [];
  const ids = new Set(topics.map((one) => one.id));
  const add = (/** @type {string | undefined} */ up, /** @type {boolean} */ deep) => {
    for (const topic of topics) {
      if ((topic.parent && ids.has(topic.parent) ? topic.parent : undefined) !== up || out.some((one) => one.topic === topic)) continue;
      out.push({ topic, deep });
      add(topic.id, true);
    }
  };
  add(undefined, false);
  return out;
}

/**
 * Everything the pages need.
 * @param {Language} language of the page around the notes: their own words are always English
 * @param {{ list: { index: any, topics: Topic[], notes: Note[], moved?: Record<string, string> }, text: (file?: string) => Text }} [from] other notes than the site's, for tests
 */
export function brain(language, from) {
  const { list, text } = from ?? stored();
  /** Around the English words, on a German page */
  const lang = language === 'de' ? 'en' : undefined;
  const notes = list.notes.filter((one) => one.kind !== 'part');
  const used = new Set(notes.map((one) => one.topic));
  const topics = list.topics.filter((one) => used.has(one.id) || list.topics.some((other) => other.parent === one.id && used.has(other.id)));
  const walk = tree(topics);
  const byId = new Map(notes.map((one) => [one.id, one]));
  const topicOf = new Map(topics.map((one) => [one.id, one]));
  const own = new Map(topics.map((one) => [one.id, sorted(notes, one)]));
  const order = walk.flatMap(({ topic }) => own.get(topic.id) ?? []);
  const place = new Map(order.map((one, at) => [one.id, at]));

  const nameOf = (/** @type {Note} */ one) => one.short ?? one.title;
  /** An address of the site in the language of the reader: the main page has a German one, the journal says it with ?de. */
  const inOwn = (/** @type {string} */ link) => (language !== 'de' ? link : link.startsWith('/#') ? `/de${link}` : link.startsWith(JOURNAL) && !link.includes('?') ? link.replace(/^([^?#]*)/, '$1?de') : link);
  /** Where a note is read */
  const addressOf = (/** @type {Note} */ one, at = '') => {
    if (one.kind !== 'note' && one.link) return inOwn(one.link.split('#')[0] + (at ? `#${at}` : one.link.includes('#') ? `#${one.link.split('#')[1]}` : ''));
    return `/brain/${one.id}/${at ? `#${at}` : ''}`;
  };
  const topicAddress = (/** @type {Topic} */ one) => `/brain/topic/${one.id}/`;
  /** @returns {Row} */
  const row = (/** @type {Note} */ one) => ({ to: addressOf(one), name: nameOf(one), line: one.line, lang });
  /** @returns {Row} */
  const topicRow = (/** @type {Topic} */ one) => ({ to: topicAddress(one), name: one.name, box: true, lang });

  /** The text of a note as a page shows it: links between notes become real addresses, a picture opens its file, wide things can be reached by keyboard. */
  function page(/** @type {string} */ html, /** @type {(text: string) => string} */ say) {
    return html
      .replace(/<a\b([^>]*?) href="#note-([^"]+)"([^>]*)>([\s\S]*?)<\/a>/g, (_, before, to, after, inside) => {
        const [, topic] = /^topic\/([^/]+)/.exec(to) ?? [];
        const [id, ...rest] = to.split('/').map(decodeURIComponent);
        const goal = to === 'index' ? (language === 'de' ? '/de/brain/' : '/brain/') : topic ? topicOf.has(topic) && topicAddress(/** @type {Topic} */ (topicOf.get(topic))) : byId.has(id) && addressOf(/** @type {Note} */ (byId.get(id)), rest.join('/'));
        return goal ? `<a${before} href="${escape(goal)}"${after}>${inside}</a>` : inside; // a note that is not public: only its words
      })
      .replace(/(<a\b[^>]*? href=")(\/(?:#|largelanguagemind\/)[^"]*)"/g, (_, before, link) => `${before}${inOwn(link)}"`)
      .replace(/<p>\s*(<img\b[^>]*>)\s*<\/p>/g, '<figure>$1</figure>')
      .replace(/<figure\b([^>]*)>([\s\S]*?)<\/figure>/g, (_, named, inside) => {
        let wide = false;
        const shown = inside.replace(/<picture\b[\s\S]*?<\/picture>|<img\b[^>]*>/g, (/** @type {string} */ whole) => {
          const img = /<img\b[^>]*>/.exec(whole)?.[0] ?? '';
          const value = (/** @type {string} */ name) => new RegExp(` ${name}="([^"]*)"`).exec(img)?.[1] ?? '';
          const [w, h] = [Number(value('width')), Number(value('height'))];
          if (w >= 960 && w / h > 1.15) wide = true;
          return `<a class="see" href="${value('src')}"${w && h ? ` style="--ratio:${(w / h).toFixed(4)};--most:${w}px"` : ''}>${whole}</a>`;
        });
        const row = / class="[^"]*\brow\b/.test(named);
        return `<figure${wide && !row && !/ class=/.test(named) ? `${named} class="wide"` : named}>${shown}</figure>`;
      })
      .replace(/<pre\b(?![^>]*tabindex)/g, '<pre tabindex="0"')
      .replace(/<(div|span|p)\b([^>]*class="[^"]*\bformula\b[^"]*"[^>]*)>/g, '<$1$2 tabindex="0">')
      .replace(/<div\b([^>]*class="[^"]*\btable\b[^"]*"[^>]*)>/g, `<div$1 tabindex="0" role="region" aria-label="${say('Table')}">`)
      .replace(/<li\b([^>]*)>(\s*(?:<p>)?\s*<input\b[^>]*type="checkbox")/g, '<li$1 class="task">$2')
      .replace(/<(div|section|blockquote)\b([^>]*class="[^"]*\bembed\b[^"]*"[^>]*data-note="([^"]+)"[^>]*)>/g, (as, _tag, _more, id) => (byId.has(id) ? `${as}<a class="from" href="${addressOf(/** @type {Note} */ (byId.get(id)))}">${escape(/** @type {Note} */ (byId.get(id)).title)}</a>` : as));
  }

  const headings = (/** @type {string} */ html) => [...html.matchAll(/<(h[23])\b[^>]*? id="([^"]+)"[^>]*>([\s\S]*?)<\/\1>/g)].map(([, tag, id, inside]) => ({ to: `#${id}`, name: plain(inside), deep: tag === 'h3' }));

  /** What a note is joined to: every note stands in one of the two lists, as in the brain. */
  function around(/** @type {Note} */ one) {
    const { html, back = [] } = text(one.file);
    const inText = [...html.matchAll(/ href="#note-([^"/]+)/g)].map(([, id]) => decodeURIComponent(id));
    const known = (/** @type {string[]} */ ids) => [...new Set(ids)].filter((id) => id !== one.id && byId.has(id)).map((id) => /** @type {Note} */ (byId.get(id))).sort((a, b) => (place.get(a.id) ?? 0) - (place.get(b.id) ?? 0));
    const joined = known([...inText, ...(one.links ?? []).filter((id) => !back.includes(id))]);
    return { joined: joined.map(row), mentioned: known(back).filter((other) => !joined.includes(other)).map(row) };
  }
  /** The categories one is connected with, and through which of their notes. A line counts in both directions. */
  function near(/** @type {Topic} */ topic) {
    const mine = own.get(topic.id) ?? [];
    const ids = new Set(mine.map((one) => one.id));
    /** @type {Map<string, Note[]>} */
    const found = new Map();
    for (const one of order) if (!ids.has(one.id) && ((one.links ?? []).some((id) => ids.has(id)) || mine.some((other) => other.links?.includes(one.id)))) found.set(one.topic, [...(found.get(one.topic) ?? []), one]);
    const at = walk.map((other) => other.topic.id);
    return [...found].sort(([a, x], [b, y]) => y.length - x.length || at.indexOf(a) - at.indexOf(b)).map(([id, list]) => ({ ...topicRow(/** @type {Topic} */ (topicOf.get(id))), line: list.map(nameOf).join(', ') }));
  }
  const after = (/** @type {any[]} */ list, /** @type {any} */ one) => (list.length > 1 ? list[(list.indexOf(one) + 1) % list.length] : undefined);

  return {
    index: list.index,
    /** Old addresses of notes, and where each leads now */
    moved: Object.entries(list.moved ?? {}).filter(([old, now]) => byId.has(now) && !byId.has(old)).map(([old, now]) => ({ old, to: addressOf(/** @type {Note} */ (byId.get(now))) })),
    /** The notes that get a page here */
    pages: order.filter((one) => one.kind === 'note'),
    topics: walk.map(({ topic }) => topic),
    /** @type {{ topic: Topic, deep: boolean, to: string, rows: Row[] }[]} */
    walk: walk.map(({ topic, deep }) => ({ topic, deep, to: topicAddress(topic), rows: (own.get(topic.id) ?? []).map(row) })),
    /** Search engines are asked to leave out a note with very few words and a category without words of its own, which only repeats the index. */
    quietNote: (/** @type {Note} */ one) => plain(text(one.file).html).split(' ').length < 80,
    quietTopic: (/** @type {Topic} */ topic) => plain(text(topic.file).html) === '',
    topicOf: (/** @type {Note} */ one) => /** @type {Topic} */ (topicOf.get(one.topic)),
    /** A category and those it stands under, the outermost first */
    line(/** @type {Topic} */ topic) {
      /** @type {Topic[]} */
      const out = [];
      for (let one = /** @type {Topic | undefined} */ (topic); one && !out.includes(one); one = one.parent ? topicOf.get(one.parent) : undefined) out.unshift(one);
      return out;
    },
    under: (/** @type {Topic} */ topic) => topics.filter((one) => one.parent === topic.id).map((one) => ({ ...topicRow(one), line: (own.get(one.id) ?? []).map(nameOf).join(', ') })),
    next: (/** @type {Note} */ one) => after(order, one),
    nextTopic: (/** @type {Topic} */ one) => after(walk.map(({ topic }) => topic), one),
    text, page, headings, around, near, plain, row, topicRow, nameOf, addressOf, topicAddress,
  };
}

function stored() {
  const file = '/brain/pinned/notes-real.json';
  if (!fs.existsSync(path.join(SITE, 'public', file))) throw new Error('The notes of the brain are not made yet. Run "pnpm notes" in the folder of the website.');
  return {
    list: json(file),
    text: (/** @type {string | undefined} */ file) => (file ? { html: '', ...json(file) } : { html: '' }),
  };
}

/** What the list for search engines leaves out */
export const quiet = () => {
  const all = brain('en');
  return [...all.pages.filter(all.quietNote).map((one) => all.addressOf(one)), ...all.topics.filter(all.quietTopic).map(all.topicAddress)];
};
