// The search of the journal page: the same as in the brain (search.js). The entries come first, below them the other notes, which open in the brain. Notes and entries are in English on both pages, so there is one set of data; it is fetched when somebody goes into the field.
// german(): is the page German now. inGerman(path): the address of its German page. onLanguage(f): f is called after every change of the language
import { createSearch, put } from "./search.js"
const make = (tag, props = {}, ...inside) => { const e = Object.assign(document.createElement(tag), props); e.append(...inside); return e }
const SAYS = { en: { none: "Nothing found", one: "1 found", more: (n) => n + " found", notes: "From my other notes" }, de: { none: "Nichts gefunden. Die Texte sind auf Englisch.", one: "1 gefunden", more: (n) => n + " gefunden", notes: "Aus meinen anderen Notizen" } }
export function search(form, { german, inGerman, onLanguage, data = "/brain/pinned/", page = (link, de) => (!de ? link : link.startsWith("/#") ? "/de" + link : inGerman(link)) }) {
  const field = form.querySelector("input"), shut = form.querySelector("button"), found = document.querySelector(".found"), list = form.parentElement.querySelector(":scope > ul"), show = document.querySelector(".show"), say = document.querySelector(".entries [role=status]")
  let engine = null, asks = null, talk; const at = (name) => data + name + ".json"
  /** names first, then the texts */
  function load() { asks ??= fetch(at("notes-real")).then((r) => (r.ok ? r.json() : Promise.reject(r.status))).then((d) => { const byId = new Map(d.topics.map((t) => [t.id, t])); engine = createSearch({ notes: d.notes, topics: [], url: at("search"), onReady: draw }); engine.notes = d.notes; engine.topic = (id) => byId.get(id); engine.load(); draw() }).catch(() => { asks = null }) }
  const address = (h, n) => { if (n.kind === "entry") { const to = n.link.replace(/^\/largelanguagemind\//, ""); return (german() ? inGerman(to) : to) + (h.at ? "#" + h.at : "") } if (n.kind === "page") return page(n.link, german()); return "/brain/" + n.id + "/" + (h.at ? "#" + h.at : "") }
  function row(h, q) { const n = engine.notes[h.i], a = make("a", { href: address(h, n) }), name = make("span", { className: "found-name" }), line = make("span", { className: "found-line" }); put(name, h.title, h.rank < 3 ? q : []); put(line, h.line || n.line || "", q); if (n.lang) name.lang = line.lang = n.lang; a.append(make("span", { className: "found-cell", ariaHidden: "true" }), name); const t = engine.topic(n.topic); if (n.kind !== "entry" && t) a.append(make("span", { className: "found-topic", lang: t.lang ?? "", textContent: t.name })); a.append(line); return make("li", {}, a) }
  function draw() {
    const query = field.value.trim(), on = query !== "", words = SAYS[german() ? "de" : "en"]; shut.hidden = field.value === ""; list.hidden = found.hidden = false; list.hidden = on; found.hidden = !on; if (show) show.style.visibility = on ? "hidden" : ""; clearTimeout(talk); if (!on) { found.replaceChildren(); say.textContent = ""; return } if (!engine) return
    const { hits, words: q } = engine.find(query, { most: 150 }), kind = (h) => engine.notes[h.i].kind === "entry", own = hits.filter(kind), others = hits.filter((h) => !kind(h)), parts = []
    if (own.length) parts.push(make("ul", {}, ...own.map((h) => row(h, q)))); if (others.length) parts.push(make("h3", { textContent: words.notes }), make("ul", {}, ...others.map((h) => row(h, q)))); if (!hits.length && engine.ready) parts.push(make("p", { textContent: words.none })); found.replaceChildren(...parts)
    if (engine.ready) talk = setTimeout(() => (say.textContent = hits.length ? (hits.length === 1 ? words.one : words.more(hits.length)) : words.none), 500)
  }
  const clear = () => { field.value = ""; draw() }, rows = () => [...found.querySelectorAll("a")]
  /** the field goes to the top of the window. While one types only if it lies low, for example over an open keyboard: what is found needs the room below it */
  function up(always) { const v = window.visualViewport, top = form.getBoundingClientRect().top - (v?.offsetTop ?? 0); if (always || top > (v?.height ?? innerHeight) * 0.25 || top < 0) form.scrollIntoView({ block: "start", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }) }
  field.addEventListener("focus", load); field.addEventListener("input", () => { load(); draw(); up() }); shut.addEventListener("click", () => { clear(); field.focus() })
  document.addEventListener("click", (e) => { if (field.value && e.target.closest?.("[data-show]")) clear() }, true) // the three pictures filter the entries: they have to be seen again
  form.addEventListener("submit", (e) => { e.preventDefault(); rows()[0]?.click() })
  // arrows walk through what was found, Escape empties the field, / leads into it
  form.parentElement.addEventListener("keydown", (e) => { const here = document.activeElement, all = rows(), i = all.indexOf(here), d = { ArrowDown: 1, ArrowUp: -1 }[e.key]; if (here !== field && i < 0) return; if (e.key === "Escape") { if (field.value) { e.preventDefault(); clear(); field.focus({ preventScroll: true }) } else field.blur() } else if (d) { e.preventDefault(); i + d < 0 ? field.focus() : all[Math.min(i + d, all.length - 1)]?.focus() } })
  addEventListener("keydown", (e) => { if (e.key !== "/" || e.metaKey || e.ctrlKey || e.altKey || e.target.closest?.("input, textarea, dialog[open]") || document.querySelector("dialog[open]")) return; e.preventDefault(); field.focus({ preventScroll: true }); up(true) })
  onLanguage(() => asks && draw()); form.hidden = false; if (field.value) { load(); draw() } // the browser may put back what stood there
}
