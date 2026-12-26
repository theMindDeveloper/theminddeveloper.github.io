// The list of everything in the brain: topics with their notes. Search filters this same list, so there is one place to look. Plain page elements: it works without the picture of the brain too.
import { t as say_ } from "./words.js"
import { createSearch, put } from "./search.js"
/** the name of a note where there is little room: some have a short one */
export const nameOf = (n) => n.short ?? n.title
/** the numbers of the notes of a topic, in the order in which they are shown everywhere: its middle first, then the largest. Parts of an entry stand with their entry, not here */
export const sorted = (notes, t) => notes.map((n, i) => i).filter((i) => notes[i].topic === t.id && notes[i].kind !== "part").sort((a, b) => (notes[b].id === t.centre) - (notes[a].id === t.centre) || notes[b].size - notes[a].size || notes[a].title.localeCompare(notes[b].title))
/** the topics in the order of the list: one that stands under another comes right after it. [number, how deep] */
export const tree = (topics) => { const out = [], ids = new Set(topics.map((t) => t.id)), add = (up, deep) => topics.forEach((t, i) => { if ((ids.has(t.parent) ? t.parent : undefined) === up && !out.some((o) => o[0] === i)) { out.push([i, deep]); add(t.id, deep + 1) } }); add(undefined, 0); return out }
/** what was looked for when a note was opened from the search: the reading place goes to where it stands */
export const looked = { note: -1, words: [], at: undefined }
const make = (tag, props = {}, ...inside) => { const e = Object.assign(document.createElement(tag), props); e.append(...inside); return e }
/** orderOf: the notes of a topic, the largest first. onTopic(i, or -1 for none), onNote(i), onPoint({ kind, i } or null), onFound(the numbers of the found notes, or null when nobody looks for anything) */
export function createList({ box, field, say, data, notes, topicOf, onTopic, onNote, onPoint, onFound = () => {} }) {
  const own = data.topics.map((t) => sorted(notes, t)), search = createSearch({ notes, topics: data.topics, url: data.test ? "" : "/brain/pinned/search.json", onReady: () => field.value && draw() }); let now = { words: [], hits: [], topics: [] }
  let open = -1, lit = null, talk, silent = false // silent: the focus is only put back where it was, nobody points at anything
  const point = (b, h) => { b.addEventListener("pointerenter", (e) => e.pointerType === "mouse" && onPoint(h)); b.addEventListener("pointerleave", (e) => e.pointerType === "mouse" && onPoint(null)); b.addEventListener("focus", () => !silent && b.matches(":focus-visible") && onPoint(h)); b.addEventListener("blur", () => !silent && onPoint(null)) }
  const rows = data.topics.map((t, i) => {
    const mark = make("span", { className: "cell", ariaHidden: "true" }), name = make("span", { className: "name", lang: t.lang ?? "" }), head = make("button", { type: "button" }, mark, name), ul = make("ul", { id: "in-" + t.id, hidden: true }), li = make("li", { className: "topic" }, head, ul)
    head.setAttribute("aria-controls", ul.id); head.dataset.k = "t" + i; head.onclick = () => { if (field.value) { clear(); return onTopic(i) } if (open === i && (!window.brain3d || window.brain3d.pages)) return onNote("topic/" + t.id) /* it stands open: its name leads to its page */; onTopic(open === i ? -1 : i) }; point(head, { kind: "topic", i })
    const items = own[i].map((n) => { const text = make("span"), b = make("button", { type: "button" }, make("span", { className: "cell", ariaHidden: "true" }), text); if (notes[n].lang) text.lang = notes[n].lang; b.dataset.k = "n" + n; b.onclick = () => openNote(n); point(b, { kind: "note", i: n }); return { n, text, li: make("li", {}, b) } }); ul.append(...items.map((x) => x.li)); return { li, head, name, ul, items } }), order_ = tree(data.topics)
  for (const r of rows) for (const x of r.items) { x.line = make("span", { className: "line", hidden: true }); if (notes[x.n].lang) x.line.lang = notes[x.n].lang; x.li.firstChild.append(x.line) } for (const [i, deep] of order_) if (deep) rows[i].li.classList.add("under")
  const first_ = make("button", { type: "button" }, make("span", { className: "cell", ariaHidden: "true" }), make("span", { className: "name" })), index = make("li", { className: "topic" }, first_); first_.dataset.k = "index"; first_.onclick = () => { clear(); onNote("index") }; point(first_, { kind: "index" })
  box.replaceChildren(...(data.index ? [index] : []), ...order_.map(([i]) => rows[i].li)); const none = make("p", { className: "none", hidden: true }); box.after(none)
  /** a note from the search opens at the words that were looked for, if they stand in its text */
  function openNote(n) { const h = now.hits.find((h) => h.i === n); looked.note = n; looked.words = h && h.rank > 0 && h.rank < 3 ? now.words : []; looked.at = h?.at; clear(); onNote(n) }
  let shown = "", found_ = null
  /** what is looked for stands first: the topics by their best note, the notes in them too; without a search everything goes back to its place */
  function arrange(q) { const best = new Map(now.hits.map((h, k) => [h.i, k])), of = (x) => best.get(x.n) ?? 1e6, topicBest = (i) => Math.min(now.topics.includes(i) ? (now.hits[0]?.rank === 0 && !now.topics.includes(topicOf.get(notes[now.hits[0].i].topic)) ? 0.5 : -1) : 1e6, ...rows[i].items.map(of)); const plan = order_.map(([i]) => i); if (q) plan.sort((a, b) => topicBest(a) - topicBest(b)); const lists = rows.map((r, i) => (q ? [...r.items].sort((a, b) => of(a) - of(b)) : own[i].map((n) => r.items.find((x) => x.n === n)))), key = plan.join() + "|" + lists.map((l) => l.map((x) => x.n)).join(";"); if (key === shown) return plan; shown = key
    const on = document.activeElement; silent = true; box.append(...plan.map((i) => rows[i].li)); rows.forEach((r, i) => r.ul.append(...lists[i].map((x) => x.li))); if (on !== document.activeElement && box.contains(on)) on.focus({ focusVisible: false, preventScroll: true }); silent = false; return plan }
  function draw() {
    const query = field.value.trim(); now = search.find(query); const q = now.words, on = query !== "", hit = new Map(now.hits.map((h) => [h.i, h])); let found = 0; const plan = arrange(on)
    first_.lastChild.textContent = say_("Index"); index.hidden = on && !(q.length === 1 && "index".startsWith(q[0]) && q[0].length > 2)
    rows.forEach((r, i) => { const whole = on && now.topics.includes(i); let n = 0; for (const x of r.items) { const h = hit.get(x.n), y = !on || whole || !!h; x.li.hidden = !y; if (y) n++; x.line.hidden = !(on && h?.line && h.rank > 0); x.line.hidden ? (x.line.textContent = "") : put(x.line, h.line, q); put(x.text, nameOf(notes[x.n]), h && h.rank < 3 ? q : []) } const show = !on || n > 0, out = on ? show : open === i
      r.li.hidden = !show; r.ul.hidden = !out; r.li.classList.toggle("open", open === i); r.head.setAttribute("aria-expanded", out); put(r.name, data.topics[i].name, whole ? q : []); if (on) found += n })
    const seen_ = plan.map((i) => rows[i]).filter((r) => !r.li.hidden), last = seen_.at(-1); for (const r of rows) r.li.classList.toggle("last", r === last); box.classList.toggle("chosen", !on && open >= 0); field.form.classList.toggle("filled", field.value !== "")
    none.hidden = !on || found > 0 || !index.hidden; none.textContent = on && !found && index.hidden ? say_("Nothing found") : ""; clearTimeout(talk); if (on) talk = setTimeout(() => (say.textContent = found ? (found === 1 ? say_("1 found") : say_("{n} found", { n: found })) : none.textContent), 500); else say.textContent = ""
    // the boxes of what was found light, the others go dark (main.js)
    const those = on ? rows.flatMap((r) => r.items.filter((x) => !x.li.hidden).map((x) => x.n)) : null, key = those && [...those].sort().join(); if (key !== found_) { found_ = key; onFound(those) }
    if (on && !index.hidden) return { index: true }; if (!on || !seen_.length) return null; const i = rows.indexOf(seen_[0]); return now.topics.includes(i) ? { t: i } : { n: +seen_[0].ul.querySelector("li:not([hidden]) > button").dataset.k.slice(1) } }
  function clear() { finding(false); if (!field.value) return; field.value = ""; draw() }
  /** on a phone the search takes the screen while one looks for something; it stays when a finger leaves the field for a found note */
  function finding(on) { if (on) listing(false); document.body.classList.toggle("finding", on) }
  field.addEventListener("focus", () => { finding(true); search.load() }); field.form.querySelector("#stop").addEventListener("click", () => { clear(); field.blur() }); document.addEventListener("focusin", (e) => { if (!field.value && !box.closest("#browse").contains(e.target)) finding(false) })
  /** on a phone the topics come up as a sheet: a tap beside it, a pull down, the cross, Escape or a choice sends it away */
  const area = box.closest("#panel"), pane = box.parentElement, opener = area.querySelector("#sheet"), up_ = () => document.body.classList.contains("listing")
  function listing(on) { if (on === up_()) return; const inside = pane.contains(document.activeElement); document.body.classList.toggle("listing", on); opener.setAttribute("aria-expanded", on); if (on) { pane.scrollTop = 0; box.querySelector("button").focus({ preventScroll: true, focusVisible: opener.matches(":focus-visible") }) } else if (inside) opener.focus({ preventScroll: true, focusVisible: false }) }
  opener.addEventListener("click", () => listing(!up_())); area.querySelector("#shut").addEventListener("click", () => listing(false)); area.addEventListener("click", (e) => e.target === area && listing(false)); box.addEventListener("click", () => listing(false)); document.querySelector("#take")?.addEventListener("click", () => listing(false))
  let pulled = null; pane.addEventListener("touchstart", (e) => { pulled = up_() && e.touches.length === 1 && pane.scrollTop <= 0 ? e.touches[0].clientY : null }, { passive: true }); pane.addEventListener("touchend", (e) => { if (pulled !== null && pane.scrollTop <= 0 && e.changedTouches[0].clientY - pulled > 48) listing(false); pulled = null }, { passive: true })
  addEventListener("keydown", (e) => { if (e.key !== "Escape" || !up_()) return; e.preventDefault(); e.stopImmediatePropagation(); listing(false) }, true)
  const seen = () => [...box.querySelectorAll("button")].filter((b) => b.offsetParent)
  field.addEventListener("input", () => { search.load(); draw(); box.parentElement.scrollTop = 0 }); field.form.addEventListener("submit", (e) => { e.preventDefault(); const f = field.value.trim() && draw(); if (!f) return; if (f.index) return first_.click(); if (f.n !== undefined) return openNote(f.n); clear(); onTopic(f.t) })
  // the arrows walk through the rows, also down from the field and back up to it
  box.closest("#browse").addEventListener("keydown", (e) => { const d = { ArrowDown: 1, ArrowUp: -1 }[e.key]; if (!d) return; const all = seen(), at = all.indexOf(document.activeElement); if (at < 0 && document.activeElement !== field) return; e.preventDefault(); const to = at + d; to < 0 ? field.focus() : all[Math.min(to, all.length - 1)]?.focus({ focusVisible: true }) })
  // Before anybody else hears it, also before the page around the frame: Escape first empties the field, then leaves it
  addEventListener("keydown", (e) => { const here = document.activeElement; if (e.key !== "Escape" || (here !== field && !(field.value && box.contains(here)))) return; e.preventDefault(); e.stopImmediatePropagation(); if (field.value) { clear(); field.focus() } else { finding(false); field.blur() } }, true)
  /** moves only the list, never the page around it: the topic with its notes comes into view, its name at the top if it does not fit */
  function bring(e) { const p = box.parentElement, a = p.getBoundingClientRect(), b = e.getBoundingClientRect(); if (p.scrollWidth > p.clientWidth + 1) { p.scrollLeft += b.left - a.left - 8; return } if (b.top < a.top || (b.bottom > a.bottom && b.height > a.height)) p.scrollTop += b.top - a.top; else if (b.bottom > a.bottom) p.scrollTop += Math.min(b.bottom - a.bottom + 8, b.top - a.top) }
  draw()
  return {
    own, clear, /** the words of the frame are in another language now; the notes stay English */ renew: draw, focus() { field.focus(); field.select() }, get filled() { return field.value !== "" },
    /** the topic that stands open */
    show(i) { if (open === i) return; if (open >= 0 && rows[open].ul.contains(document.activeElement)) rows[open].head.focus({ preventScroll: true }); open = i; draw(); if (i >= 0) bring(rows[i].li) },
    /** the same thing is pointed at in the brain */
    light(topic, note) { if (notes[note]?.kind === "part") note = notes.findIndex((n) => n.id === notes[note].parent); const e = note === "index" ? first_ : note >= 0 && box.querySelector(`[data-k="n${note}"]`), t = topic >= 0 ? rows[topic].head : null, on = e && e.offsetParent ? e : t; if (on === lit) return; lit?.classList.remove("lit"); lit = on; lit?.classList.add("lit"); box.classList.toggle("points", !!lit) },
    to(id, visible) { const list = /^ntopic\/(.+)$/.exec(id); if (list) id = "t" + data.topics.findIndex((t) => t.id === list[1]); const m = /^n(\d+)$/.exec(id), n = m && notes[m[1]]; if (n?.kind === "part") id = "n" + notes.findIndex((o) => o.id === n.parent); const e = box.querySelector(`[data-k="${id}"]`); if (!e) return; e.focus({ preventScroll: true, focusVisible: visible }); bring(e) },
  }
}
