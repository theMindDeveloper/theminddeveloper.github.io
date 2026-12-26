// EN DE. The words change where they stand: the page is not loaded anew, and what one sees keeps its place and its movement.
// Both are real links as well: with ctrl or cmd, without script, or if the other page cannot be fetched, they open the page in that language, at the place where one is (#design).
import { speak, spoken } from "./words.js"
import { other } from "./other.js"
const OUT = 80, IN = 110 // ms: the old words go, the new ones come
const root = document.documentElement, link = (lang) => document.querySelector(`.top .lang a[hreflang=${lang}]`), own = (e) => [...e.childNodes].filter((n) => n.nodeType === 3 && n.data.trim())
/** every element of a page in its order, with its texts and properties. The headline is one piece, for its lines and signs differ */
const read = (body) => [...body.querySelectorAll("*")].filter((e) => !e.closest("script, style, noscript, template") && (e.localName === "h1" || !e.closest("h1"))).map((e) => ({ e, tag: e.localName, texts: e.localName === "h1" ? [e.innerHTML] : own(e).map((n) => n.data), props: Object.fromEntries([...e.attributes].map((a) => [a.name, a.value])) }))
// Taken before any other script has touched the page. So each text keeps its original, and nothing is ever translated back
const FIRST = root.lang, HERE = read(document.body), INFO = "meta[name=description], meta[property^='og:'], link[rel=canonical]", info = (d) => [d.title, ...[...d.querySelectorAll(INFO)].map((e) => e.content ?? e.getAttribute("href"))], HEAD = info(document)

export function language(head) {
  const sections = [...document.querySelectorAll("main > section")], box = document.querySelector("dialog.head"), shut = box.querySelector(".close"), calm = matchMedia("(prefers-reduced-motion: reduce)")
  shut.dataset.room = "Leave my mind\nKopf verlassen" // as wide in both languages (stage.css): EN and DE keep their place
  shut.before(document.querySelector(".top .lang").cloneNode(true)) // the open brain lies over the header
  const beside = () => box.style.setProperty("--close", shut.offsetWidth + "px"); new ResizeObserver(beside).observe(shut) // it stands beside the button, however long its word is
  const frame = () => box.querySelector("iframe"), inside = () => frame()?.contentWindow?.brain3d
  const screen = () => { const n = Math.min(sections.length - 1, Math.round(scrollY / (sections[0].offsetHeight || innerHeight))); return n ? sections[n].id : "" }
  let place = null; head.onPlace = (hash) => { place = hash; if (head.state === "open") address(hash) } // the brain says what one reads: the address can be copied and sent
  const here = () => { if (head.state === "open") { if (place) return place; const b = inside(), i = b?.way.now.path.at(-1) ?? -1; return "brain" + (i >= 0 ? "/" + b.graph.notes[i].id : "") } return screen() }

  // ---------- the two pages side by side ----------
  let pair = null // [element, which text or property, in the first language, in the other one]
  const both = () => (pair ??= other(link(FIRST === "de" ? "en" : "de")).then(({ page, words }) => {
    const there = read(page.body), pieces = []; if (there.length !== HERE.length) throw Error("The two pages differ")
    there.forEach((b, i) => { const a = HERE[i]; if (a.tag !== b.tag || a.texts.length !== b.texts.length) throw Error("The two pages differ at " + a.tag); a.texts.forEach((v, k) => { if (v !== b.texts[k]) pieces.push([a.e, k, v, b.texts[k]]) }); for (const name of Object.keys({ ...a.props, ...b.props })) if (a.props[name] !== b.props[name] && name !== "aria-current") pieces.push([a.e, name, a.props[name], b.props[name]]) })
    return { pieces, words: [spoken(), words], head: [HEAD, info(page)] }
  }).catch((e) => { pair = null; throw e }))
  function put({ pieces, words, head }, lang) {
    const k = lang === FIRST ? 0 : 1, says = box.parentElement.querySelector(".said"), told = says && ["address", "byHand"].find((n) => says.textContent && says.textContent === says.dataset[n])
    root.lang = lang; speak(words[k])
    for (const [e, what, ...text] of pieces) {
      const now = text[k]; if (typeof what === "string") { now === undefined ? e.removeAttribute(what) : e.setAttribute(what, now); continue } if (e.localName === "h1") { e.innerHTML = now; continue }
      if (e.dataset?.words) { const loading = e.textContent; e.style.minWidth = ""; e.textContent = e.dataset.words = now; e.style.minWidth = e.offsetWidth + "px"; e.textContent = loading; continue } // the button that says "Loading" now (open.js)
      const place = own(e)[what]; if (place) place.data = now
    }
    if (told) says.textContent = says.dataset[told]
    for (const e of document.querySelectorAll("[data-value][aria-valuenow]")) { const v = Math.round(e.getAttribute("aria-valuenow")); e.setAttribute("aria-valuetext", e.dataset.value.replace("{a}", v).replace("{b}", 100 - v)) }
    for (const e of document.querySelectorAll(".lang")) e.setAttribute("aria-label", document.querySelector(".top .lang").getAttribute("aria-label")); for (const a of document.querySelectorAll(".lang a")) a.hreflang === lang ? a.setAttribute("aria-current", "true") : a.removeAttribute("aria-current")
    const [title, ...rest] = head[k]; document.title = title; document.querySelectorAll(INFO).forEach((e, i) => e.setAttribute(e.content === undefined ? "href" : "content", rest[i]))
  }
  /** what changes and can be seen */
  const seen = (pieces) => { const all = new Set(pieces.filter(([e, what]) => typeof what === "number" && (() => { const r = e.getBoundingClientRect(); return r.width && r.bottom > 0 && r.top < innerHeight && (e.checkVisibility?.({ opacityProperty: true, visibilityProperty: true }) ?? true) })()).map(([e]) => e)); return [...all].filter((e) => { for (let p = e.parentElement; p; p = p.parentElement) if (all.has(p)) return false; return true }) }

  // ---------- the switch ----------
  let now = FIRST, want = FIRST, busy = false
  function address(hash) { const a = link(now); history.replaceState(history.state, "", a.pathname + a.search + (hash ? "#" + hash : "")) } // a function: the brain may speak before this line
  /** the brain was only just being fetched: it hears of the change as soon as it can */
  function later(book) { const mine = frame(), look = setInterval(async () => { const w = mine.contentWindow; if (!mine.isConnected || !w) return clearInterval(look); if (!w.inLanguage) return; clearInterval(look); while (w.document.documentElement.lang !== now) { const lang = now, tell = await w.inLanguage(lang, book.words[lang === FIRST ? 0 : 1]); if (lang === now) tell() } }, 50) }
  async function turn() {
    if (busy) return; busy = true
    try {
      while (want !== now) {
        const lang = want, book = await both(), w = frame()?.contentWindow, brain = w ? await w.inLanguage?.(lang, book.words[lang === FIRST ? 0 : 1]) : null; if (want !== lang) continue
        const old = calm.matches ? [] : seen(book.pieces), gone = old.map((e) => e.animate([{ opacity: 0 }], { duration: OUT, easing: "ease-in", fill: "forwards" })); await Promise.allSettled(gone.map((a) => a.finished))
        put(book, lang); if (old.length) await Promise.race([new Promise(requestAnimationFrame), new Promise((r) => setTimeout(r, 50))]) /* the stage measures in the next picture, while no word is seen: so a running movement stays smooth */
        window.stage?.spoken?.(); brain?.(); now = lang; address(head.state === "open" ? here() : screen()); if (w && !brain) later(book); for (const e of old) e.animate([{ opacity: 0, offset: 0 }], { duration: IN, easing: "ease-out" }); for (const a of gone) a.cancel()
      }
    } catch (e) { console.warn("The language", e); const a = link(want); a.hash = here(); location.assign(a.href) } finally { busy = false }
  }
  for (const kind of ["pointerover", "focusin", "touchstart"]) document.addEventListener(kind, (e) => { if (e.target.closest?.(".lang")) both().catch(() => {}) }, { passive: true }) // the other page is fetched when somebody comes near
  for (const kind of ["pointerdown", "focusin", "click"]) document.addEventListener(kind, (e) => { const a = e.target.closest?.(".lang a"); if (a) a.hash = here(); const j = e.target.closest?.("a[href^='/largelanguagemind/']"); if (j) j.search = now === "de" ? "?de" : "" }, true) // the journal opens in the language one reads
  document.addEventListener("click", (e) => { const a = e.target.closest?.(".lang a"); if (!a || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return; e.preventDefault(); e.stopPropagation(); want = a.hreflang; turn() }, true)
  addEventListener("popstate", () => { const a = link(now); if (location.pathname + location.search !== a.pathname + a.search) address(location.hash.slice(1)) }) // a step back may lead to an address from before the change

  // Somebody opens an address with the brain in it: #brain, #brain/index, #brain/topic/ml (a category), #brain/heart or #brain/heart/method (a heading)
  const [, note, part] = location.hash.match(/^#brain(?:\/(topic\/[^/]+|[^/]+)(?:\/(.+))?)?$/)?.map((v) => v && decodeURIComponent(v)) ?? [null, null]; if (note === null) return
  history.replaceState(history.state, "", location.pathname + location.search); head.open(); if (!note) return
  const until = Date.now() + 60000, look = setInterval(() => { const b = inside(), i = b && !b.coming.playing && !b.coming.asleep ? (note.startsWith("topic/") ? (b.pages ? note : -1) : note === "index" && b.graph.index !== undefined ? "index" : b.graph.notes.findIndex((n) => n.id === note)) : -2; if (i !== -2 || Date.now() > until) clearInterval(look); if (typeof i === "string" || i >= 0) b.goNote(i, part) }, 100)
}
