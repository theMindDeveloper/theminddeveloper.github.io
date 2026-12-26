// The brain one can go into. Joins the brain (part 1), the notes (part 2) and the moving (part 3).
import { createCamera, clamp } from "./camera.js"
import { createGraph } from "./graph.js"
import { arrange } from "./islands.js"
import { keepPictures } from "./pictures.js" // the same as stage/pictures.js: no picture can be dragged away or saved by a right click or a long press
import { createNames } from "./names.js"
import { createBrain, LOOKS } from "./brain.js"
import { createComing, LAST, SHEET } from "./coming-in.js"
import { createPanel } from "./panel.js"
import { createList } from "./list.js"
import { createWay } from "./way-back.js"
import { createMap } from "./head.js"
import { t, translate, speak } from "./words.js"
const $ = (s) => document.querySelector(s), ask = new URLSearchParams(location.search), reduce = matchMedia("(prefers-reduced-motion: reduce)"), calm = () => reduce.matches
window.brainStarted = true
const SHOW = ask.get("show") // ?show=brain or ?show=graph: one of the two alone
if (SHOW === "brain") for (const s of ["#words", "#topics"]) $(s).style.opacity = 0
const gc = $("#brain"), gl = gc.getContext("webgl2", { alpha: false, antialias: false, depth: false, powerPreference: "high-performance" })
const USE = "confirmed" // the one setting of the look, scan file included: "confirmed" (the owner said yes to it) or "clear". For a comparison also in the address: ?look=clear
const REAL = ask.get("notes") !== "test" // the notes the tool made from Markdown files. ?notes=test: the made-up test notes
const small = Math.min(innerWidth, innerHeight) < 760
// In the frame of the page: the slice is bent onto the drawn brain of the head. The page gives its head picture and gets back what covers all of it but the brain
const fit = gl && window.top !== window ? createMap(gl) : null; let fitIn = () => {}, taken; const head = new Promise((ok) => (taken = ok))
if (fit) window.takeFront = (image) => fit.takeFront(image)
if (fit) window.takeHead = (image, more) => { fit.take(image, more); fitIn(); taken(); return fit.shade() }
/** the notes and topics; they are fetched once, also for the list without the brain */
const fetched = () => fetch(REAL ? "pinned/notes-real.json" : "pinned/notes.json").then((r) => { if (!r.ok) throw Error("notes " + r.status); return r.json() }).then((d) => { d.notes = d.notes.filter((n) => n.kind !== "part"); return d }) // one box for each page: a section of a text is a line in its contents
const notes_ = fetched().then((data) => { data.index = { at: [-7.2, 6.5, 1.7], title: "Index", ...data.index, id: "index" }; data.index.name = t(data.index.title)
  data.test = !REAL; const used = new Set(data.notes.map((n) => n.topic)); data.topics = data.topics.filter((t) => used.has(t.id) || data.topics.some((q) => q.parent === t.id && used.has(q.id)));  // a topic without a note has no island
  if (data.test) $("#test").hidden = false; about(data); return data })
const about = (data) => $("#words").setAttribute("aria-label", t("A real human brain, made of its scan slices. On it {n} notes as boxes, sorted by topic.", { n: `${data.notes.length} ${data.test ? "test " : ""}`.trim() }))
notes_.catch(() => {}); translate()
/** The page around the frame changes the language (language.js): it asks for the other words, and at the right moment calls what it gets back. The camera, the open note, the list and what somebody has typed stay as they are */
let renew = () => {}, wrong = null // renew: what is on the screen says its words again. wrong: the text of a message, in English
window.inLanguage = async (lang, words) => { const data = await notes_; return () => { document.documentElement.lang = lang; speak(words); data.index.name = t(data.index.title); translate(); about(data); if (wrong) $("#says").textContent = t(wrong); renew() } } // the notes and the names of the categories are English in every language
const dim = (l) => (small ? { ...l, gain: l.gain * 1.2 } : l) // on a phone the brain stands with its darker side to the front
async function parts() { const b = createBrain(gl, { look: dim(LOOKS[ask.get("look")] ?? LOOKS[USE]), small: small || !!navigator.connection?.saveData }); Object.defineProperty(window, "brainLoading", { configurable: true, get: () => b.loading }); const [data] = await Promise.all([notes_, Promise.race([b.begun, b.all])]); return { data, brain: b } }
/** Without the brain (no WebGL, or its file did not arrive): the list, the search and the texts, with the same steps in and out */
async function reading() {
  const data = await notes_, notes = data.notes, ids = new Map(notes.map((n, i) => [n.id, i])), near = notes.map(() => new Set()), topicOf = new Map(data.topics.map((k, i) => [k.id, i])), back = $("#whole"); notes.forEach((n, i) => { for (const l of n.links ?? []) { const j = ids.get(l); if (j !== undefined && j !== i) { near[i].add(j); near[j].add(i) } } })
  let topic = -1, open = -1; const nothing = () => {}
  const show = (v) => { const was = open; topic = v.topic; open = v.path.at(-1) ?? -1; back.hidden = topic < 0; document.body.classList.toggle("reading", open !== -1); list.show(topic); if (open !== -1) panel.show(open, { from: data.topics[topic]?.name ?? "", at: v.at, step: way.depth }); else { panel.hide(); if (was !== -1) list.to("n" + was, true) } }, way = createWay({ apply: show }), into = (v) => { way.into(v); show(v) }, up = (v) => { way.up(v); show(v) }, close = () => up({ topic, path: [] }), out = () => up({ topic: -1, path: [] })
  const goNote = (i, at) => (i !== open || at !== way.now.at) && into({ topic, path: open === -1 ? [i] : i === open ? way.now.path : [...way.now.path, i], at }), list = createList({ box: $("#all"), field: $("#q"), say: $("#said"), data, notes, topicOf, onTopic: (i) => (i < 0 ? out() : into({ topic: i, path: [] })), onNote: goNote, onPoint: nothing }), panel = createPanel({ el: $("#note"), list: $("#browse"), data, notes, near, topicOf, calm, onNote: goNote, onClose: () => close(), onPoint: nothing })
  $("#back")?.addEventListener("click", close); addEventListener("keydown", (e) => { if (e.target.closest?.("input")) return; if (e.key === "Escape") window.stepBack(); else if (e.key === "/") { e.preventDefault(); if (open !== -1) close(); list.focus() } })
  window.stepBack = () => { if (open !== -1) close(); else if (topic >= 0) out(); else return false; return true }; window.waySettled = way.done; window.holdIn = () => { list.clear(); out() }
  renew = () => { list.renew(); panel.renew() }; window.startIn = () => window.onWay?.({ over: true }); window.brainReady = true
}
keepPictures()
async function start() {
  const [{ data, brain }] = await Promise.all([parts().then((p) => { arrange(p.data); return p }), document.fonts.load("500 14px Zalando").catch(() => {})]), cam = createCamera({ calm }), graph = createGraph(gl, data), { notes, near, spots, half, want, at } = graph, topicOf = new Map(data.topics.map((t, i) => [t.id, i])), sheet = $("#note"), box = $("#panel"), slim = matchMedia("(max-aspect-ratio:1/1),(max-width:480px)"), back = $("#whole"), where = $("#where")
  let w = 0, h = 0, dpr = 1, topic = -1, open = -1, hover = -1, point = -1, dirty = true, running = false, last = 0, touched = -1e4, lock = null, sharp = false, down = false, slow = 16.7, count = 0, keys = false, corner = 0, lost = false, shelf = 264
  const islands = [...data.topics, data.index].map((t, q) => { const m = at.map((_, i) => i).filter((i) => graph.topics[i] === q), c = [0, 1, 2].map((k) => m.reduce((s, i) => s + at[i][k], 0) / m.length); return { m, c, R: Math.max(...m.map((i) => Math.hypot(...at[i].map((v, k) => v - c[k])))) + 2 } })
  const names = createNames({ box: $("#topics"), canvas: $("#words"), data, graph, onTopic: goTopic, onPoint: (i, e) => { if (coming.playing) return; if (i < 0) return meet(-1, e.clientX, e.clientY); hover = -1; point = i; light(); wake() } })

  /** what is bright and what is quiet (graph.js) */
  const T = graph.topics, INDEX = data.topics.length /* the index as a topic: it stands after the last one */, close_ = islands.map(() => false)
  let found = null // the notes the search has found, while somebody looks for something
  function light() {
    graph.light({ topic, point, hover, open, close: close_, found })
    const k = hover >= 0 ? T[hover] : point; list.light(k === INDEX ? -1 : k, k === INDEX ? "index" : hover)
  }
  /** going closer, by hand, opens one topic after the other: the boxes that hang on it come out by themselves */
  function closer() { let turned = false; for (const k of islands.keys()) { const s = spots[names.hubs[k]], x = s[2] > 4 && s[0] > 0 && s[0] < w && s[1] > 0 && s[1] < h && s[2] < cam.home * (close_[k] ? 0.68 : 0.62) && (topic < 0 || cam.now.r < cam.home * 0.6); if (x !== close_[k]) { close_[k] = x; turned = true } } if (turned) light() }
  /** the pointer is still at the topic it has opened: on the way from one of its boxes to the next */
  function around(k, x, y) { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const i of islands[k].m) { const s = spots[i]; a = Math.min(a, s[0]); c = Math.max(c, s[0]); b = Math.min(b, s[1]); d = Math.max(d, s[1]) } const e = names.tags[k].el.getBoundingClientRect(); return (x > a - 34 && x < c + 34 && y > b - 34 && y < d + 34) || (x > e.left - 8 && x < e.right + 8 && y > e.top - 8 && y < e.bottom + 8) }
  /** the pointer over the brain, at x, y: a box or a name (i), or nothing */
  function meet(i, x, y) { const was = hover, had = point, k = hover >= 0 ? T[hover] : point; hover = i; point = i >= 0 || open >= 0 || k < 0 || !around(k, x, y) ? -1 : k; if (hover !== was || point !== had) { light(); wake() } }
  function state() { const inn = topic >= 0 || cam.aim < cam.home * 0.9; if (back.hidden === inn) back.hidden = !inn; document.body.classList.toggle("inn", inn); names.wrap(slim.matches && !inn); $("#small").classList.toggle("gone", inn); document.body.classList.toggle("reading", open >= 0); const name = open >= 0 ? "" : topic >= 0 ? data.topics[topic].name : ""; if (where.textContent !== name) where.textContent = name; const f = free(); cam.shiftTo((f[0] + f[2]) / w - 1, 1 - (f[1] + f[3]) / h) }
  /** the part of the window that is free for the brain, beside or above the line of topics: left, top, right, bottom */
  function free(whole = !document.body.classList.contains("inn")) { if (slim.matches) return [16, whole ? 36 : 64, w - 16, whole ? h - edge("--pad") - 92 - shelf : h - 92]; const air = topic >= 0 ? 20 : 0; return [edge("--side") + 224, air, w - air, h - air] }
  /** where names may stand: never at the edge of the window or over the line of topics */
  function bounds() { return slim.matches ? free() : [edge("--side") + 208, 20, w - 20, h - 20] }
  /** a measure of index.html in px */
  const edges = new Map(), edge = (name) => { const key = name + w + "x" + h; if (!edges.has(key)) { if (edges.size > 8) edges.clear(); ruler.style.left = `var(${name})`; edges.set(key, ruler.getBoundingClientRect().left) } return edges.get(key) }, ruler = document.body.appendChild(Object.assign(document.createElement("i"), { style: "position:fixed;top:0;visibility:hidden" }))
  /** the brain turns and moves so that the topic with its notes fills the free part of the window */
  function stand(seconds = 0.6) { if (topic >= 0) { const s = islands[topic], own = new Set(s.m), f = free(), W = f[2] - f[0]; cam.fly(cam.frame(s.m.map((i) => at[i]), at.filter((_, i) => !own.has(i)), { ...cam.stand(s.c, s.R), yaw: cam.start.yaw, pitch: cam.start.pitch }, slim.matches ? [w * 0.16, 110, w * 0.84, h - 170] : [f[0] + W * 0.2, h * 0.25, f[2] - W * 0.22, h * 0.76], at[graph.index]), seconds * 1.8) } } // into the island: its boxes stand wide apart, the neighbours round it
  /** The reading place takes the whole window. In one movement the picture draws back a little and goes to black; the camera stays where it is, and nothing is drawn or calculated until one comes back to the very same place */
  const layers = [gc, $("#words"), $("#topics")]; let backs = []
  function recede(on) { const a = { opacity: 1, transform: "none" }, b = { opacity: 0, transform: "scale(.965)" }, o = { duration: calm() ? 0 : 500, easing: "cubic-bezier(.65,0,.35,1)", fill: "both" }, was = backs
    if (on) backs = layers.map((e) => e.animate([a, b], o)); else { backs = []; for (const [i, p] of was.entries()) { const k = p.effect.getComputedTiming().progress ?? 1; p.cancel(); layers[i].animate([{ opacity: 1 - k, transform: `scale(${1 - 0.035 * k})` }, a], { ...o, fill: "none" }) } } }
  /** shows one step of the way, without writing it down */
  function show(v, still = false) {
    const i = v.path.at(-1) ?? -1, was = open, wasTopic = topic; hover = point = -1; clearTimeout(show.lit); topic = v.topic; open = i
    if (i >= 0) { if (was < 0) recede(true); panel.show(i === graph.index ? "index" : i >= graph.real ? "topic/" + notes[i].topic : i, { from: data.topics[topic]?.name ?? "", at: v.at, step: way.depth }); state(); return }
    if (was >= 0) { panel.hide(); recede(false); if (!still) { if (was >= graph.real) point = T[was]; else hover = was; show.lit = setTimeout(() => { if (hover === was || point === T[was]) { hover = point = -1; light(); wake() } }, 1600) } /* the note one has read is lit for a moment, so one sees where it lies */ }
    if (topic !== wasTopic && !still) { if (topic < 0) cam.out(); else { state(); stand() } }
    list.show(topic); light(); state(); wake()
    if ((was >= 0 || topic !== wasTopic) && (document.activeElement === document.body || !document.activeElement || sheet.contains(document.activeElement))) focusOn(was >= 0 ? (was === graph.index ? "index" : was >= graph.real ? "t" + T[was] : T[was] === topic ? "n" + was : "t" + T[was]) : topic < 0 ? "t" + wasTopic : null) // the focus goes back to where one came from
  }
  const focusOn = (id) => id && list.to(id, keys)
  function goTopic(i) { if (coming.playing) return; if (i < 0) return out(); if (i === INDEX) return goNote(graph.index); if (i === topic && open < 0) return goNote(graph.real + i); /* one stands in it: its name leads to its page */ const v = { topic: i, path: [] }; way.into(v); show(v) }
  /** opens the reading place; the place in the brain stays the same, also when one reads on through links. i: a number in data.notes, "index", or "topic/ml" for the page of a category; at: the id of a heading in it, or of a topic in the index */
  function goNote(i, at) { if (typeof i === "string") i = i === "index" ? graph.index : graph.id.get(i.replace("/", ":")) ?? -1; if (i < 0 || coming.playing || (i === open && at === way.now.at)) return; const v = { topic, path: open < 0 ? [i] : i === open ? way.now.path : [...way.now.path, i], at }; way.into(v); show(v) }
  /** back to the place in the brain where the first note was opened */
  function close() { if (open < 0) return; const v = { topic, path: [] }; way.up(v); show(v) }
  function out(still = false) { const v = { topic: -1, path: [] }; way.up(v); show(v, still) }
  const way = createWay({ apply: (v) => show(v), quiet: () => coming.asleep || coming.playing })
  const list = createList({ box: $("#all"), field: $("#q"), say: $("#said"), data, notes: data.notes, topicOf, onTopic: goTopic, onNote: goNote, onPoint: (h) => { if (open >= 0) return; hover = h?.kind === "note" ? h.i : -1; point = h?.kind === "topic" ? h.i : -1; light(); wake() }, onFound: (l) => { found = l && new Set(l); light(); wake() } })
  const panel = createPanel({ el: sheet, list: $("#browse"), data, notes: data.notes, near, topicOf, calm, onNote: goNote, onClose: () => close(), onPoint: () => {} })
  /** under the list at the left no box is drawn, so none can be pointed at there */
  const covered = (s) => graph.corner[2] > 0.3 && s[0] < graph.corner[0] + 12 && s[1] < graph.corner[1] + 12
  /** the box right under the pointer, the front one of several. It comes before every name, and it does not matter how dim it is: every box that is drawn can be opened */
  function on(x, y) { let best = -1, z = 1e9; for (let i = 0; i < notes.length; i++) { const s = spots[i]; if (s[2] < 9 || s[2] >= z || want[i] < 0.1 || Math.abs(x - s[0]) > half[i][0] + 1.5 || Math.abs(y - s[1]) > half[i][1] + 1.5 || covered(s)) continue; z = s[2]; best = i } return best }
  function find(x, y, slack = 7) { const box = on(x, y); if (box >= 0) return box; const named = names.at(x, y); if (named >= 0) return named; let best = -1, z = 1e9; for (let i = 0; i < notes.length; i++) { const s = spots[i]; if (s[2] < 9 || want[i] < 0.1 || covered(s)) continue; const dx = Math.abs(x - s[0]) - half[i][0], dy = Math.abs(y - s[1]) - half[i][1]; if (dx < slack && dy < slack) { const q = s[2] + Math.max(0, dx, dy) * 6; if (q < z) { z = q; best = i } } } return best >= 0 ? best : names.at(x, y, slack - 5) }
  /** the place the wheel goes to: the note nearest to the pointer, else the depth of the middle of what is seen. It stays the same during one gesture. */
  function aim(x, y, t) {
    if (lock && t - lock.t < 260 && Math.hypot(x - lock.x, y - lock.y) < 8) { const d = depthOf(lock.p); if (d > 9) { lock.t = t; return lock.p } }
    let i = -1, best = 1e9; spots.forEach((s, j) => { if (s[2] < 14) return; const d = Math.hypot(s[0] - x, s[1] - y) + s[2] * 0.12; if (d < best) { best = d; i = j } })
    const p = cam.under(x, y, i >= 0 ? depthOf(at[i]) : Math.max(cam.goal.r * 0.9, 22)); if (i >= 0) for (const k of [0, 1, 2]) p[k] = at[i][k] // always to a note, so that one never arrives in empty tissue
    lock = { x, y, t, p }; return p }
  renew = () => { list.renew(); panel.renew(); names.renew(); if (coming.playing || coming.asleep) layOut(); state(); wake() }
  const depthOf = (p) => { const g = cam.goal, cp = Math.cos(g.pitch), b = [Math.sin(g.yaw) * cp, Math.sin(g.pitch), Math.cos(g.yaw) * cp]; return g.r - (p[0] - g.c[0]) * b[0] - (p[1] - g.c[1]) * b[1] - (p[2] - g.c[2]) * b[2] }
  function zoom(x, y, by, t) { touched = t; let to = null; if (by < 1) { to = aim(x, y, t); const d = depthOf(to); const least = w < 760 ? 52 : 40; if (d < least + 1) return; by = Math.max(by, least / d) } /* the way in ends in front of the note */ cam.zoom(by, to);  state(); wake() }

  // ---------- hands ----------
  // While the way in or the way back plays, no hand changes anything: no press, no movement, no wheel, no key. Only Escape and "Close the head" act (open.js).
  const hands = new Map(); let gone = 0, pinch = 0, rolled = -1e4, onName = false; const nc = $("#words"), tags = $("#topics") // a finger that starts on a name turns and zooms too
  const start = (e) => { if (coming.playing) return; if (e.currentTarget === nc) nc.setPointerCapture(e.pointerId); if (!hands.size) onName = e.currentTarget === tags; hands.set(e.pointerId, [e.clientX, e.clientY]); if (hands.size === 1) gone = 0; pinch = 0; down = true; touched = performance.now(); document.activeElement?.blur?.() }
  let mouse = null; const cursor = (i) => { nc.style.cursor = i >= 0 ? "pointer" : "" }
  const move = (e) => { const p = hands.get(e.pointerId), t = performance.now(); mouse = e.pointerType === "mouse" ? [e.clientX, e.clientY] : null; if (coming.playing) return
    if (!p) { if (e.pointerType === "mouse" && !e.target.closest("#topics button")) { const i = find(e.clientX, e.clientY); meet(i, e.clientX, e.clientY); cursor(i); if (i >= 0) touched = t } return }
    const dx = e.clientX - p[0], dy = e.clientY - p[1]; gone += Math.abs(dx) + Math.abs(dy); touched = t
    if (gone > 30) document.body.classList.add("turned") /* the hint has done its work */; if (hands.size === 1) { if (gone > 5) { if (onName && !nc.hasPointerCapture(e.pointerId)) nc.setPointerCapture(e.pointerId); p[0] = e.clientX; p[1] = e.clientY; if (e.shiftKey || e.buttons === 2) cam.slide(dx, dy); else cam.drag(dx, dy); if (hover >= 0 || point >= 0) { hover = point = -1; light() } wake() } return }
    p[0] = e.clientX; p[1] = e.clientY; const [a, b] = [...hands.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); gone = 99; cam.slide(dx / 2, dy / 2); if (pinch) zoom((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, clamp(pinch / d, 0.7, 1.4), t); pinch = d; wake() }
  const up = (e) => { const was = hands.delete(e.pointerId); pinch = 0; down = hands.size > 0; touched = performance.now(); if (was && e.type === "pointerup" && gone <= 5 && !hands.size && !onName && !coming.playing) { const slack = e.pointerType === "mouse" ? 7 : 16, i = find(e.clientX, e.clientY, slack); if (i >= 0) (graph.hub[i] === i ? goTopic(T[i]) : goNote(i)); else if (topic >= 0) out() } wake() }
  for (const e of [nc, tags]) { e.addEventListener("pointerdown", start); e.addEventListener("pointermove", move) }
  for (const e of [nc, tags]) { e.addEventListener("pointerup", up); e.addEventListener("pointercancel", up) } nc.addEventListener("contextmenu", (e) => e.preventDefault())
  nc.addEventListener("touchend", (e) => e.cancelable && e.preventDefault(), { passive: false }) // else the click that follows a tap lands on the sheet that has just come up under the finger, and opens a second note
  nc.addEventListener("pointerleave", (e) => { mouse = null; if (!down && !e.relatedTarget?.closest?.("#topics") && (hover >= 0 || point >= 0)) { hover = point = -1; light(); wake() } })
  document.addEventListener("wheel", (e) => { if (open >= 0) { if (e.ctrlKey) e.preventDefault(); return } /* the reading place scrolls by itself */ if (e.target.closest("#panel") && !(slim.matches ? false : e.target.closest("#browse") && !scrolls())) { if (e.ctrlKey) e.preventDefault(); return } e.preventDefault(); const now = performance.now(); if (coming.playing || now - rolled < 300) { rolled = now; return } const d = clamp(e.deltaY * (e.deltaMode ? 18 : 1) * (e.ctrlKey ? 5 : 1), -160, 160); zoom(e.clientX, e.clientY, Math.exp(d * 0.0021), performance.now()) }, { passive: false })
  const scrolls = () => { const r = $(".rows"); return r.scrollHeight > r.clientHeight + 1 }
  back.addEventListener("click", () => out()); $("#back")?.addEventListener("click", close)
  // Safari on a Mac tells of two fingers on the trackpad in its own way
  let grown = 1; addEventListener("gesturestart", (e) => { e.preventDefault(); grown = 1 }); addEventListener("gesturechange", (e) => { if (open >= 0) return; e.preventDefault(); if (coming.playing || hands.size || e.target.closest?.("#panel")) return; zoom(e.clientX, e.clientY, clamp(grown / e.scale, 0.7, 1.4), performance.now()); grown = e.scale })
  addEventListener("keydown", () => (keys = true), true); addEventListener("pointerdown", () => (keys = false), true)
  addEventListener("keydown", (e) => { const k = e.key; if (e.metaKey || e.ctrlKey || e.altKey || coming.playing || coming.asleep) return; if (e.target.closest?.("input")) return; if (k === "/") { e.preventDefault(); if (open >= 0) close(); list.focus() } else if (k === "Escape") { if (open >= 0) close(); else out() } else if (open >= 0 || box.contains(e.target)) return; else if (k === "+" || k === "=") zoom(w / 2, h / 2, 0.75, performance.now()); else if (k === "-") zoom(w / 2, h / 2, 1.33, performance.now()); else if (k.startsWith("Arrow")) { cam.drag(k === "ArrowLeft" ? 40 : k === "ArrowRight" ? -40 : 0, k === "ArrowUp" ? 40 : k === "ArrowDown" ? -40 : 0); touched = performance.now(); e.preventDefault(); wake() } })

  // ---------- the way in ----------
  /** when it can start. In the page the slice of the head is drawn from the head's own picture, so it starts before the whole scan is there; the rest arrives on the way. Without movement, or alone, the brain is complete first */
  const can = () => (!fit || calm() ? brain.all : Promise.race([brain.all, Promise.all([brain.soon, brain.first, head]).then(() => (fit.still && !calm() ? null : brain.all))]))
  const coming = createComing({ can, has: brain.has, last: () => fit?.last ?? LAST, cam, graph, islands: graph.topics, gate: names.gate, layers: [$("#topics"), $("#words")], rest: [$("#small"), box], calm, wake, layOut, hold: () => names.hold(true) })
  /** the topic names get their final places before the way in starts, so that none of them jumps on the way */
  function layOut() { const was = structuredClone(cam.now); names.hold(false); Object.assign(cam.now, { c: [...cam.mid], r: cam.home, yaw: cam.start.yaw, pitch: 0.3, roll: 0 }); Object.assign(cam.goal, structuredClone(cam.now)); graph.calm(want); graph.calm(graph.lift); cam.steer(cam.goalShift) /* the brain stands where it will stand at the end, not where the way begins */; cam.step(0.016, false); for (let i = 0; i < 14; i++) /* until names and boxes have settled: then no name changes its place at the end of the way in */ { graph.place(cam, 1, true); names.draw(cam, 1, { hot: -1, chosen: -1, area: bounds(), keep: keep(), close: false, slice: false }, true) } names.hold(true); Object.assign(cam.now, was); Object.assign(cam.goal, structuredClone(was)) }

  // ---------- drawing ----------
  function size() { w = innerWidth; h = innerHeight; dpr = Math.min(devicePixelRatio || 1, small ? 3 : 2); gc.width = Math.round(w * dpr); gc.height = Math.round(h * dpr); graph.size(gc.width, gc.height); names.size(w, h, devicePixelRatio || 1); document.body.classList.toggle("slim", slim.matches); if (slim.matches) { const cols = w >= 700 ? 4 : w >= 560 ? 3 : 2, rows = Math.ceil((data.topics.length + 1) / cols), row = clamp((h - edge("--pad") - 88 - 36 - w * 0.72 - 50) / rows, 44, 54) /* a high screen has higher rows, not empty room round the brain */; shelf = Math.min(rows * row, Math.max(132, h - edge("--pad") - 88 - 36 - 200)); for (const [k, v] of [["--cols", cols], ["--shelf", row + "px"], ["--name", (Math.min(w - 34, (h - edge("--pad") - 88 - 36 - shelf) * 1.35) < 360 ? 12 : 13) + "px"] /* a smaller brain has smaller names */, ["--list", shelf + "px"]]) document.documentElement.style.setProperty(k, v) } /* the list of the topics below the brain: all of it if the brain keeps 200 px, else it scrolls */ { const f = free(true); cam.room((f[2] - f[0]) / w / 0.93, (f[3] - f[1]) / h) } cam.size(w, h); coming.size(w, h); state(); if (!coming.playing && !coming.asleep) stand(); wake() }
  function wake() { dirty = true; sharp = false; if (!running && !document.hidden) { running = true; last = 0; requestAnimationFrame(tick) } }
  const NEAR = { black: 0.02, white: 0.95, clear: 38, crisp: 0.12 }, nearer = (u) => (u > 0 ? Object.fromEntries(Object.entries(NEAR).map(([k, v]) => [k, brain.look[k] + (v - brain.look[k]) * u])) : null) // inside, the folds get a little more contrast; as soft as in the early versions. From outside nothing changes
  const lens = [0, 0, 0, 16]; const FINE = small ? [260, 440, 620] : [620, 1200, 1500] // rays across the picture: least, start and most while something moves
  let fast = FINE[1] // follows the speed of the machine
  const log = (window.brainFrames = { gap: [], work: [] })
  const keep = () => [back, $("#browse"), sheet.firstElementChild, $("#small:not(.gone)"), $("#small:not(.gone) ~ #take")].map((e) => e?.getBoundingClientRect()).filter((r) => r?.width).concat(window.pageButton?.() ?? []).map((r) => { return [r.left - 6, r.top - 4, r.right + 6, r.bottom + 4] })
  function tick(t) {
    if (lost || open >= 0) { running = false; return } // behind the reading place nothing is drawn
    if (document.hidden || (coming.asleep && !coming.warm)) { running = false; return }
    const t0 = performance.now(); if (last) { log.gap.push(t - last); if (log.gap.length > 4000) log.gap.splice(0, 2000) } const dt = last ? clamp((t - last) / 1000, 0.001, 0.05) : 1 / 60; if (last) { if (!sharp) slow += (Math.min(60, t - last) - slow) * 0.12; if (!sharp && ++count % 12 === 0) fast = clamp(fast * (slow > 30 ? 0.75 : slow > 19 ? 0.88 : slow < 17.2 ? 1.05 : 1), FINE[0], FINE[2]) } last = t; dirty = false
    cam.held = down; const inn = coming.step(dt); if (coming.ended) { coming.ended = false; names.hold(false); way.settle(); light(); state() }
    let moves = coming.playing; if (cam.step(dt, false)) moves = true; if (coming.playing) close_.fill(false); else if (!cam.flying) closer(); if (graph.place(cam, dt, calm() || coming.still)) moves = true;
    const said = names.draw(cam, dt, { hot: hover, chosen: topic, first: hover >= 0 ? T[hover] : point, alone: false, found, area: bounds(), keep: keep(), close: false, slice: false }, calm()); if (said.moves) moves = true; const now = SHOW === "brain" || (inn && inn.words < 0.01) ? [] : inn ? said.words.map((r) => [r[0], r[1], r[2], r[3], r[4] * inn.words]) : said.words; graph.draw(cam, now)
    const inside = cam.inside, here = topic >= 0 ? topic : inside > 0.4 ? islands.findIndex((q) => Math.hypot(...q.c.map((v, k) => v - cam.now.c[k])) < q.R + 4) : -1, s = islands[here] // near an island the tissue opens by itself
    const goal = [...(s ? s.c : cam.now.c), s ? clamp(s.R + 5, 16, 24) : clamp(cam.now.r * 0.3, 12, 22)], ease = calm() || inside < 0.02 ? 1 : 1 - Math.exp(-dt * 5); goal.forEach((v, k) => { const d = v - lens[k]; if (Math.abs(d) < 0.02) lens[k] = v; else { lens[k] += d * ease; moves = true } }); const focus = { point: lens.slice(0, 3), radius: lens[3], strength: 0.9 * inside }
    { const goal = !slim.matches && !inn ? (found ? 1 : clamp(inside * 1.6, 0, 1)) : 0, d = goal - corner; if (found || goal > 0 || corner < 0.02) graph.corner[0] = found && !slim.matches ? $("#browse").getBoundingClientRect().right : edge("--side") + 190 /* while somebody searches the list is wider */; graph.corner[1] = h + 60 /* from near no box and no line lies under the list */; if (Math.abs(d) < 0.01) corner = goal; else { corner += d * (calm() ? 1 : 1 - Math.exp(-dt * 9)); moves = true } graph.corner[2] = corner; }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, gc.width, gc.height); const fine = sharp && !moves && !dirty, more = brain.draw({ slice: inn?.slice ?? null, dark: inn?.dark ?? 0, flat: inn?.front && fit?.front ? { map: fit.map, still: fit.front.t, sheet: SHEET, place: [0, 0, 1, 1], behind: inn.behind, warp: inn.warp, match: inn.warp } : inn && fit?.lit ? { map: fit.map, still: fit.still, place: fit.place, behind: inn.behind, warp: inn.warp, match: inn.warp } : null, rush: cam.flying || Math.abs(cam.goal.r / cam.now.r - 1) > 0.02, dpr: gc.width / w, graphKey: fine ? "still" : null, view: cam.view, proj: cam.proj, eye: cam.eye, graphColour: SHOW === "brain" ? null : graph.colour, graphDepth: SHOW === "brain" ? null : graph.depth, look: SHOW === "graph" ? { density: 0, grey: 0, rim: 0, face: 0 } : inn ? { slice: inn.tone, face: inn.face, ...nearer(coming.homing ? inside : 0) } : nearer(inside), focus, quality: fine ? 1 : clamp(0.4 + (0.3 * ((cam.flying ? Math.min(fast, 1300) : fast) - FINE[0])) / (FINE[2] - FINE[0]), 0.4, 0.6) }) // 0.6: while it moves nobody sees more, and see-through tissue costs more to draw than the hard surface before
    if (SHOW !== "brain") graph.over()
    log.work.push(performance.now() - t0); if (log.work.length > 4000) log.work.splice(0, 2000)
    if (mouse && !down && !coming.playing) { const i = find(...mouse); cursor(i); if (hover >= 0 && i !== hover && !keys) { meet(i, ...mouse); moves = true } } // the view has moved on under a resting pointer
    // one last sharp picture after everything stands still, then nothing is drawn until something happens
    clearTimeout(tick.fine); if (coming.asleep) { running = false; return coming.warmed() }
    if (moves || dirty) { sharp = false; requestAnimationFrame(tick) } else if (sharp && more) requestAnimationFrame(tick)
    else if (!sharp) { running = false; tick.fine = setTimeout(() => { sharp = true; if (!running && !document.hidden) { running = true; last = 0; requestAnimationFrame(tick) } }, 30) } else { running = false; sharp = false }
  }
  $("#topics").addEventListener("click", (e) => { if (!e.detail) return; /* the keyboard means the name itself */ const box = on(e.clientX, e.clientY), i = box >= 0 ? box : names.at(e.clientX, e.clientY); if (i >= 0 && (i < graph.real || box >= 0)) { e.stopPropagation(); graph.hub[i] === i ? goTopic(T[i]) : goNote(i) } }, true) // the room round a topic name never takes the click of a note title
  gc.addEventListener("webglcontextlost", (e) => { e.preventDefault(); lost = true; failed("lost") })
  /** one step out, for the page around the frame; false: there is none */
  window.stepBack = () => { if (open >= 0) close(); else if (!back.hidden) out(); else return false; return true }; window.waySettled = way.done
  addEventListener("resize", size); document.addEventListener("visibilitychange", () => { if (!document.hidden) wake() }); reduce.addEventListener("change", wake); coming.back = () => { const read = open >= 0, inside = !back.hidden || read; cam.slide(0, 0); cam.goal.r = cam.home; list.clear(); out(true); return { read, inside } }; fitIn = () => coming.warmAgain(); size(); await Promise.race([coming.ready, brain.all.then(() => coming.ready)]); brain.all.catch(() => { lost = true; failed("load") }); brain.onExact = () => wake(); brain.busy = () => coming.playing || cam.flying || hands.size > 0; window.brain3d = { pages: true, coming, get fast() { return fast }, cam, graph, names, islands, goTopic, goNote, out, close, way, list, data, brain, get running() { return running } }; document.title = "The brain in 3D: ready"
}
/** a quiet message instead of the brain; the list stays. why: "browser" (no WebGL), "load" (something did not arrive), "lost" (the graphics card dropped the page) */
function failed(why) {
  wrong = { browser: "This browser cannot show the brain in 3D. The notes are all here.", load: "The brain could not be loaded.", lost: "The brain stopped drawing." }[why]; $("#says").textContent = t(wrong); $("#again").hidden = why === "browser"; $("#fail").hidden = false; document.body.classList.remove("coming", "leaving"); document.body.classList.add("failed")
  const no = () => { window.brainFailed = why; $("#panel").hidden = true; window.onFail?.(why) }; if (window.brain3d) return no(); reading().catch(no)
}
$("#again").addEventListener("click", () => (window.again ? window.again() : location.reload()))
if (gl) start().catch((e) => { console.error(e); if (!document.body.classList.contains("failed")) failed("load") }); else failed("browser")
