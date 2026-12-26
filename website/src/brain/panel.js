// What stands in the reading place: a note (its number), the index ("index") or the page of a category ("topic/ml"). reader.js shows the text itself; here are the way to where one is, the stations at the side, what a note is joined to, and the next one.
import { t as say } from "./words.js"
import { nameOf, sorted, tree, looked } from "./list.js"
import { createReader, inOwn } from "./reader.js"
const make = (tag, props = {}, ...inside) => { const e = Object.assign(document.createElement(tag), props); e.append(...inside); return e }
export function createPanel({ el, list, data, notes, topicOf, calm, onNote: open }) {
  let asked = null; const onNote = (i, at) => { asked = at ? { i, at } : null; const [j, h] = real(i, at); if (isOpen && j === shown) { asked = null; mark = h; address(); const goal = h && reader.place(h); return reader.reach(goal || title, true) } open(i, at) }
  const $ = (s) => el.querySelector(s), title = $("h1"), side = $(".side"), stand = $(".stand"), ids = new Map(notes.map((n, i) => [n.id, i])), reader = createReader({ el, notes, ids, onNote, calm })
  const own = data.topics.map((t) => sorted(notes, t)), walk = tree(data.topics), order = walk.flatMap(([k]) => own[k])
  /** a part of an entry opens its entry at that heading */
  const real = (i, at) => (typeof i === "number" && notes[i].kind === "part" && ids.has(notes[i].parent) ? [ids.get(notes[i].parent), at ?? notes[i].at ?? notes[i].id.split(/[/#]|--/).pop()] : [i, at])
  const link = (i, at) => "#brain/" + (typeof i === "string" ? i : notes[i].id) + (at ? "/" + at : "")
  /** a real link, so it can be opened in a new tab; a plain click stays here */
  const go = (i, at, ...inside) => { const a = make("a", { href: link(i, at) }, ...inside); a.addEventListener("click", (e) => { if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return; e.preventDefault(); onNote(i, at) }); const what = typeof i === "number" ? notes[real(i)[0]] : data.topics[category(i)]; if (what?.file) a.addEventListener("pointerenter", () => reader.ahead(what), { once: true }); return a }
  /** "topic/ml" -> its number, else -1 */
  const category = (i) => (typeof i === "string" && i.startsWith("topic/") ? data.topics.findIndex((t) => t.id === i.slice(6)) : -1), page = (k) => "topic/" + data.topics[k].id
  /** a category and those it stands under, the outermost first */
  const line = (k) => { const out = []; for (let j = k; j >= 0 && !out.includes(j); j = data.topics.findIndex((t) => t.id === data.topics[j].parent)) out.unshift(j); return out }
  const cell = () => make("span", { className: "cell", ariaHidden: "true" }), named = (i) => make("span", { className: "name", lang: notes[i].lang ?? "", textContent: nameOf(notes[i]) }), /** the name of a category. Notes and categories are English on every page and say so; the words around them follow the page */ topicName = (k, more) => make("span", { lang: data.topics[k].lang ?? "", textContent: data.topics[k].name, ...more })
  let shown = -1, mark = null, step = 0, turn = 0, isOpen = false; const places = new Map() // step of the way -> how far one had read

  /** Index / Machine learning / Heart model */
  function way(i, k) {
    const here = make("a", { href: link(i), textContent: i === "index" ? say("Index") : typeof i === "string" ? data.topics[k].name : nameOf(notes[i]) }); here.setAttribute("aria-current", "page"); const tongue = (notes[i] ?? data.topics[k])?.lang; if (tongue) here.lang = tongue; here.addEventListener("click", (e) => { e.preventDefault(); reader.reach(title, true) })
    $(".way ol").replaceChildren(...(i === "index" ? [here] : [go("index", undefined, say("Index")), ...line(k).filter((j) => typeof i === "number" || j !== k).map((j) => go(page(j), undefined, topicName(j))), here]).map((a) => make("li", {}, a)))
  }
  /** the stations at the side. rows: [{ link, goal, lang, deep, now }]. lang: if the label is the name of a category */
  function stations(label, rows, folds, lang = "") {
    side.hidden = rows.length < 2; side.classList.remove("open"); side.lang = lang || document.documentElement.lang; side.setAttribute("aria-label", label); const ol = make("ol"), watched = []
    for (const r of rows) { const a = r.link; if (r.lang) a.lang = r.lang; const li = make("li", { className: r.deep ? "deep" : "" }, a); if (r.now) { li.classList.add("now"); a.setAttribute("aria-current", "page") } ol.append(li); if (r.goal) watched.push({ goal: r.goal, link: a, deep: r.deep }) }
    const fold = make("button", { type: "button", className: "fold" }, make("span", { textContent: label }), make("b", { lang: rows[0]?.lang ?? "" })); fold.setAttribute("aria-expanded", "false"); fold.addEventListener("click", () => fold.setAttribute("aria-expanded", side.classList.toggle("open")))
    side.classList.toggle("folds", folds); side.replaceChildren(...(folds ? [fold] : []), ol); reader.watch(watched)
  }
  const jump = (goal, name, at) => { const a = make("a", { href: link(shown, at), textContent: name }); a.addEventListener("click", (e) => { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); side.classList.remove("open"); side.querySelector(".fold")?.setAttribute("aria-expanded", "false"); reader.reach(goal, true); mark = at; address() }); return a }
  /** rows of notes, each with its one line */
  const rows = (list) => list.map((j) => make("li", {}, go(j, undefined, cell(), named(j), ...(notes[j].line ? [make("span", { className: "line", lang: notes[j].lang ?? "", textContent: notes[j].line })] : []))))

  /** rows of categories. Their sign is the box of a list: a frame around it. what: the words beside it */
  const lists = (list) => list.map(([j, what]) => { const c = cell(); c.classList.add("frame"); return make("li", {}, go(page(j), undefined, c, topicName(j, { className: "name" }), ...(what ? [make("span", { className: "line", lang: data.topics[j].lang ?? "", textContent: what })] : []))) })
  /** the categories this one is connected with, and through which of their pages: a line between two pages counts in both directions */
  function around(k) { const mine = new Set(own[k].map((j) => notes[j].id)), found = new Map(); notes.forEach((n, j) => { if (n.kind === "part" || mine.has(n.id) || !topicOf.has(n.topic)) return; if ((n.links ?? []).some((l) => mine.has(l)) || own[k].some((m) => notes[m].links?.includes(n.id))) { const t = topicOf.get(n.topic); found.set(t, [...(found.get(t) ?? []), j]) } }); const by = walk.map(([j]) => j); return [...found].sort((a, b) => b[1].length - a[1].length || by.indexOf(a[0]) - by.indexOf(b[0])).map(([t, l]) => [t, l.sort((a, b) => order.indexOf(a) - order.indexOf(b)).map((j) => nameOf(notes[j])).join(", ")]) }

  /** the address of what one reads: the page around the frame writes it, or the page itself */
  function address() { const hash = isOpen ? link(shown, mark).slice(1) : "brain"; if (window.onPlace) return window.onPlace(hash); if (window.top === window) try { history.replaceState(history.state, "", location.pathname + location.search + (isOpen ? "#" + hash : "")) } catch {} }

  async function fill(i, at, scroll) {
    const mine = ++turn, n = typeof i === "string" ? undefined : notes[i], k = i === "index" ? -1 : n ? topicOf.get(n.topic) : category(i); shown = i; mark = at; el.classList.remove("brief", "late", "broken"); el.classList.toggle("index", i === "index"); el.classList.toggle("category", !n && k >= 0); way(i, k); $(".trouble").hidden = true
    title.textContent = i === "index" ? say("Index") : n ? n.title : data.topics[k].name; title.classList.toggle("long", title.textContent.length > 40); const tongue = (n ?? data.topics[k])?.lang; for (const e of [title, stand, reader.text]) tongue ? (e.lang = tongue) : e.removeAttribute("lang")
    if (i === "index") { index(); return arrive(at, scroll) } if (!n) return list_(k, mine, scroll)
    $(".contents").replaceChildren(); reader.text.hidden = $(".all-of-it").hidden = false; stand.hidden = n.kind !== "entry" || !n.line; stand.textContent = n.line ?? ""
    const s = $(".source"); s.hidden = !n.link; if (n.link) { const a = s.firstElementChild, inside = n.link.startsWith("/"); a.href = inOwn(n.link); const page = n.kind === "page"; a.target = page ? "_top" : "_blank"; a.querySelector(".sr").hidden = page; a.querySelector(".icon use").setAttribute("href", page ? "#i-arrow" : "#i-external"); a.onclick = page ? (e) => { if (window.onPage && !e.metaKey && !e.ctrlKey && !e.shiftKey) { e.preventDefault(); window.onPage(n.link.split("#")[1]) } } : null; /* the words stand on the main page: it closes the brain and goes there */ a.querySelector(".what").textContent = say(n.entry || n.kind === "entry" ? "Read it in the journal" : inside ? "See it on the page" : "Open the source"); a.querySelector(".host").textContent = inside ? "" : new URL(n.link).hostname.replace(/^www\./, ""); a.querySelector(".host").hidden = inside }
    const ends = (back) => { const known = (list) => [...new Set(list)].map((id) => ids.get(id)).filter((j) => j !== undefined && j !== i && notes[j].kind !== "part"), out = [...reader.text.querySelectorAll('a[href^="#brain/"]')].map((a) => a.getAttribute("href").split("/")[1]), to = known([...out, ...(n.links ?? []).filter((id) => !back.includes(id))]), from = known(back).filter((j) => !to.includes(j)) /* every note stands in one of the two lists */, by = (a, b) => order.indexOf(a) - order.indexOf(b)
      for (const [name, list] of [[".joined", to.sort(by)], [".mentioned", from.sort(by)]]) { $(name).hidden = !list.length; $(name + " ul").replaceChildren(...rows(list)) }
      const next = order[(order.indexOf(i) + 1) % order.length]; $(".next").hidden = next === undefined || next === i; if (next !== undefined) { const a = go(next, undefined, make("span", { className: "quiet", textContent: say("Next") }, ...(notes[next].topic !== n.topic ? [", ", topicName(topicOf.get(notes[next].topic))] : [])), named(next)); $(".next").replaceChildren(a) } }
    const topic = () => own[k].map((j) => ({ link: go(j, undefined, nameOf(notes[j])), lang: notes[j].lang, now: j === i }))
    if (!n.file || !fresh.has(n.file)) { reader.text.replaceChildren(); stations(data.topics[k].name, topic(), false, data.topics[k].lang); $(".ends").hidden = true; if (scroll === undefined) el.scrollTop = 0; setTimeout(() => mine === turn && el.classList.contains("waits") && el.classList.add("late"), 400) } el.classList.add("waits")
    let f; try { f = await reader.load(n) } catch (e) { if (mine !== turn) return; el.classList.remove("waits", "late"); el.classList.add("broken"); $(".trouble").hidden = false; $(".ends").hidden = false; ends([]); return }
    if (mine !== turn) return; fresh.add(n.file); el.classList.remove("waits", "late"); reader.put(f.html || `<p>${say("This note has no text yet.")}</p>`); $(".ends").hidden = false; ends(f.back ?? [])
    const heads = [...reader.text.querySelectorAll(":scope > :is(h2, h3)")], big = heads.filter((h) => h.localName === "h2").length, brief = heads.length < 2 && reader.text.textContent.length < 900 && !reader.text.querySelector("figure, table, pre, video"); el.classList.toggle("brief", brief)
    if (heads.length > 1) stations(say("Contents"), heads.map((h) => ({ link: jump(h, h.textContent, h.id.slice(2)), goal: h, deep: big > 0 && h.localName === "h3", lang: n.lang })), true); else stations(data.topics[k].name, topic(), false, data.topics[k].lang)
    arrive(at, scroll)
  }
  const fresh = new Set() // texts that are here already: they stand at once, without an empty moment
  function arrive(at, scroll) { const place = at && reader.place(at), goal = place || (looked.note === shown && looked.words.length && reader.find(looked.words, looked.at)); looked.note = -1; if (scroll !== undefined) el.scrollTop = scroll; else if (goal) reader.reach(goal); else el.scrollTop = 0; reader.look() }

  /** the page of a category: its sentence, all its pages with one line each, the categories it is connected with, and the next one */
  async function list_(k, mine, scroll) {
    const t = data.topics[k], under = walk.map(([j]) => j).filter((j) => data.topics[j].parent === t.id && j !== k), joined = around(k), all = walk.map(([j]) => j), next = all[(all.indexOf(k) + 1) % all.length]
    stand.hidden = $(".source").hidden = $(".mentioned").hidden = true; reader.text.replaceChildren(); reader.text.hidden = true; $(".all-of-it").hidden = $(".ends").hidden = false
    $(".contents").replaceChildren(make("section", {}, make("ul", { className: "rows" }, ...rows(own[k]))), ...(under.length ? [make("section", {}, make("h2", { textContent: say("Topics") }), make("ul", { className: "rows" }, ...lists(under.map((j) => [j, own[j].map((m) => nameOf(notes[m])).join(", ")]))))] : []))
    $(".joined").hidden = !joined.length; $(".joined ul").replaceChildren(...lists(joined)); $(".next").hidden = next === k; $(".next").replaceChildren(go(page(next), undefined, make("span", { className: "quiet", textContent: say("Next") }), topicName(next, { className: "name" })))
    stations(say("Topics"), walk.map(([j, deep]) => ({ link: go(page(j), undefined, data.topics[j].name), lang: data.topics[j].lang, deep: deep > 0, now: j === k })), false)
    if (scroll === undefined) el.scrollTop = 0; if (t.file) try { const f = await reader.load(t); if (mine !== turn) return; if (f.html) { reader.put(f.html); reader.text.hidden = false } } catch {} /* the page stands without its sentence */ if (mine === turn) arrive(undefined, scroll)
  }

  /** the index: every topic with its notes, each with its one line. It writes itself from the data */
  function index() {
    stand.hidden = true; reader.text.hidden = false; reader.text.replaceChildren(make("p", { textContent: say("This is what I build, know and still ask myself, in short notes. Each one belongs to a topic, and a line leads to whatever it has to do with.") })); $(".all-of-it").hidden = true; $(".ends").hidden = true
    const heads = walk.map(([k, deep]) => { const t = data.topics[k], h = make(deep ? "h3" : "h2", { id: "t-" + t.id, tabIndex: -1 }, go(page(k), undefined, topicName(k))), ul = make("ul", { className: "rows" }, ...rows(own[k])); return make("section", {}, h, ul) })
    $(".contents").replaceChildren(...heads); stations(say("Topics"), walk.map(([k, deep], r) => ({ link: jump(heads[r].firstChild, data.topics[k].name, data.topics[k].id), goal: heads[r].firstChild, lang: data.topics[k].lang, deep: deep > 0 })), true)
  }
  /** the whole brain as a file: its size and what is in it stand beside it */
  function offer() { const z = data.index?.zip, size = z && (z.bytes / 1e6 >= 0.95 ? (z.bytes / 1e6).toLocaleString(document.documentElement.lang, { maximumFractionDigits: 1 }) + " MB" : Math.max(1, Math.round(z.bytes / 1e3)) + " KB"); for (const e of document.querySelectorAll(".take")) { e.hidden = !z; if (!z) continue; const a = e.matches("a") ? e : e.querySelector("a"); a.href = z.file; a.setAttribute("download", z.file.split("/").pop()); a.querySelector(".more").textContent = `${say("Markdown files and pictures, opens in Obsidian")}, ${size}` } }
  offer()
  $(".trouble button").addEventListener("click", () => { fill(shown, mark); title.focus({ preventScroll: true }) })
  return {
    get open() { return isOpen },
    /** i: number of a note, or "index". at: a heading. step: which step of the way it is, so that the way back finds the place in the text */
    show(i, { at, step: to = 0 } = {}) { const was = isOpen, back = was && to < step; if (was) places.set(step, el.scrollTop); for (const k of places.keys()) if (k > to || (!back && k === to)) places.delete(k); step = to; const [j, h] = real(i, at ?? (asked?.i === i ? asked.at : undefined)); asked = null; isOpen = true; if (!was) { for (const a of el.getAnimations()) a.cancel(); el.inert = false } el.hidden = false; list.hidden = true; if (was && j === shown && h) { const goal = reader.place(h); if (goal) { mark = h; address(); return reader.reach(goal, true) } } fill(j, h, back ? places.get(to) : undefined); address(); title.focus({ preventScroll: true }); if (!was) { if (!calm()) el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300, delay: 200, fill: "backwards", easing: "ease-out" }) } else if (!calm()) $(".page").animate([{ opacity: 0 }, { opacity: 1 }], { duration: 220, easing: "ease-out" }) },
    hide() { if (!isOpen) return; isOpen = false; reader.shut(); turn++; places.clear(); step = 0; const done = () => { el.hidden = true; el.inert = false }; el.inert = true; list.hidden = false; if (calm()) done(); else { const a = el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200, easing: "ease-in", fill: "forwards" }); a.finished.then(() => { done(); a.cancel() }, () => {}); list.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 420, delay: 240, fill: "backwards", easing: "cubic-bezier(.65,0,.35,1)" }) } address() },
    /** the words around the note are in another language now; it stays at the same place of the text */
    async renew() { offer(); if (!isOpen) return; const far = el.scrollTop / Math.max(1, el.scrollHeight - el.clientHeight), on = [...el.querySelectorAll("a, button")].indexOf(document.activeElement); await fill(shown, mark, 0); el.scrollTop = far * (el.scrollHeight - el.clientHeight); reader.look(); if (on >= 0 && !document.activeElement?.isConnected) el.querySelectorAll("a, button")[on]?.focus({ preventScroll: true }) },
  }
}
