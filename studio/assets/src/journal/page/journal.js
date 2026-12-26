// The pages of the journal: menu, picture sources, German frame, filter of the entries, contents of an entry
const root = document.documentElement, all = (s, e = document) => [...e.querySelectorAll(s)], one = (s) => document.querySelector(s)
// ---------- EN DE: only the frame changes; the texts of the journal are English. The words change where they stand, no page is loaded; ?de and ?en stay real links ----------
const words = all("[data-de]").map((e) => [e, e.textContent, e.getAttribute("lang")]), labels = all("[data-de-label]").map((e) => [e, e.getAttribute("aria-label")]), ways = all("a[href]").filter((a) => !/^(#|\?|\w+:)/.test(a.getAttribute("href"))).map((a) => [a, ...a.getAttribute("href").split("#")])
const drawn = all("[data-in]") // what stands there in one language only
let german = false, turning = 0
const inGerman = (path) => path + "?de"
function speak(de) {
  german = de; for (const f of drawn) f.hidden = (f.dataset.in === "de") !== de
  for (const [e, text, lang] of words) { e.textContent = de ? e.dataset.de : text; de ? (e.lang = "de") : lang === null ? e.removeAttribute("lang") : (e.lang = lang) }
  for (const [e, text] of labels) { e.setAttribute("aria-label", de ? e.dataset.deLabel : text); if (e.matches("button:not(:has([data-de]))")) de ? (e.lang = "de") : e.removeAttribute("lang") } // a label is all such a button says
  for (const [a, path, hash] of ways) a.setAttribute("href", (de ? inGerman(path) : path) + (hash === undefined ? "" : "#" + hash))
  for (const a of all(".lang a")) a.hreflang === (de ? "de" : "en") ? a.setAttribute("aria-current", "true") : a.removeAttribute("aria-current")
}
const told = [] // who else has to know that the language is another one
if (new URLSearchParams(location.search).has("de")) speak(true)
document.addEventListener("click", async (e) => {
  const a = e.target.closest?.(".lang a"); if (!a || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return; e.preventDefault(); e.stopPropagation() // the menu stays open
  const de = a.hreflang === "de", my = ++turning; history.replaceState(history.state, "", location.pathname + (de ? "?de" : "") + location.hash); if (de === german) return
  const seen = matchMedia("(prefers-reduced-motion: reduce)").matches ? [] : words.map(([e]) => e).filter((e) => { const r = e.getBoundingClientRect(); return r.width && r.bottom > 0 && r.top < innerHeight })
  const gone = seen.map((e) => e.animate([{ opacity: 0 }], { duration: 80, easing: "ease-in", fill: "forwards" })); await Promise.allSettled(gone.map((g) => g.finished))
  if (my === turning) { speak(de); for (const tell of told) tell(); for (const e of seen) e.animate([{ opacity: 0, offset: 0 }], { duration: 110, easing: "ease-out" }) } for (const g of gone) g.cancel() // the last choice counts
}, true)
// ---------- menu and picture sources ----------
const menu = one(".ways-all"), sheet = one("dialog.sheet")
one(".top .menu").addEventListener("click", () => menu.showModal()); menu.addEventListener("click", (e) => { if (e.target.closest("a, button")) menu.close() })
one("[data-sources]").addEventListener("click", () => sheet.showModal()); sheet.addEventListener("click", (e) => { if (e.target === sheet || e.target.closest("button")) sheet.close() })
// ---------- first page ----------
const box = one(".opening"); if (box) import("./hero.js").then((m) => m.opening(box))
const net = one(".net"); if (net) import("./network-section.js").then((m) => m.network(net, { german: () => german, inGerman, onLanguage: (tell) => told.push(tell) }))
const find = one(".find"); if (find) import("./find.js").then((m) => m.search(find, { german: () => german, inGerman, onLanguage: (tell) => told.push(tell) }))
const keys = all(".show button"); if (keys.length) {
  const show = (key) => { for (const b of keys) b.setAttribute("aria-pressed", String(b.dataset.key === key)); let n = 0; for (const li of all(".entries > ul > li")) { li.hidden = !!key && !li.dataset.lenses.split(" ").includes(key); n += !li.hidden; for (const p of all(".summary", li)) p.hidden = (p.dataset.for ?? "") !== key } one(".entries .none").hidden = n > 0 }
  for (const b of keys) b.addEventListener("click", () => show(b.dataset.key)); for (const a of all("[data-show]")) a.addEventListener("click", () => show(a.dataset.show))
}
// ---------- an entry: the contents show where one is ----------
const list = one(".contents"); if (list) {
  const links = all("a", list), heads = links.map((a) => document.getElementById(a.hash.slice(1))), open = one(".contents .open"), label = one(".contents .open b"); let asked = 0, was = -1
  const here = () => {
    asked = 0; let n = 0; heads.forEach((h, i) => { if (h.getBoundingClientRect().top < Math.min(260, innerHeight * 0.33)) n = i }); if (n === was) return; was = n
    const li = links[n].parentElement, top = li.parentElement.closest("li") ?? li; let past = true; for (const e of list.querySelectorAll("li")) { if (e === li) past = false; e.className = e === li ? (li === top ? "now here" : "now") : e === top ? "now" : past ? "past" : "" }
    links.forEach((a, i) => (i === n ? a.setAttribute("aria-current", "true") : a.removeAttribute("aria-current"))); label.textContent = top.querySelector("a").textContent
  }
  addEventListener("scroll", () => (asked ||= requestAnimationFrame(here)), { passive: true }); addEventListener("resize", here); here()
  open.addEventListener("click", () => open.setAttribute("aria-expanded", String(list.classList.toggle("is-open")))); list.addEventListener("click", (e) => { if (e.target.closest("a")) { list.classList.remove("is-open"); open.setAttribute("aria-expanded", "false") } })
}

// ---------- pictures are for looking at: no dragging, no saving with the right button or a long press (the same as stage/pictures.js) ----------
{ const look = document.createElement("style"); look.textContent = "img, canvas, video { -webkit-user-drag: none; -webkit-touch-callout: none; -webkit-user-select: none; user-select: none; }"; document.head.append(look); for (const kind of ["contextmenu", "dragstart"]) addEventListener(kind, (e) => { if (e.target instanceof Element && e.target.matches("img, canvas, video")) e.preventDefault() }) }
