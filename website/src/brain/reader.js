// The reading place: a note gets the whole window. The look is that of the brain (black, one column of text), what it can hold is that of the journal and of Obsidian.
// It is given finished, safe HTML by the note tool (studio/assets/src/brain-notes/notes.mjs); the forms it knows are written in docs/5-adding-notes.md. All words of its own are set as text.
import { plain } from "./search.js"
import { t as say } from "./words.js"
const make = (tag, props = {}, ...inside) => { const e = Object.assign(document.createElement(tag), props); e.append(...inside); return e }
const icon = (name) => { const s = document.createElementNS("http://www.w3.org/2000/svg", "svg"), u = document.createElementNS("http://www.w3.org/2000/svg", "use"); s.setAttribute("class", "icon"); s.setAttribute("aria-hidden", "true"); u.setAttribute("href", "#i-" + name); s.append(u); return s }
const hidden = (text) => make("span", { className: "sr", lang: document.documentElement.lang, textContent: " " + text }) // it stands inside an English text
/** an address of this website opens in the language one reads in: the journal knows ?de */
export const inOwn = (link) => (document.documentElement.lang === "de" && link.startsWith("/#") ? "/de" + link : document.documentElement.lang === "de" && link.startsWith("/largelanguagemind/") ? link.replace(/^([^?#]*)(\?[^#]*)?/, (_, a, b) => a + (b ? b + "&de" : "?de")) : link)

/** notes: data.notes. order: numbers of the notes, topic by topic, as the index shows them. onNote(i or "index", at) */
export function createReader({ el, notes, ids, onNote, calm }) {
  const text = el.querySelector(".text"), side = el.querySelector(".side"), spy = { list: [], now: -1 }

  // ---------- the text ----------
  const files = new Map() // address -> what stands in it; a text is fetched once
  function load(n) {
    if (n.html !== undefined && !n.file) return Promise.resolve({ html: n.html, back: [] })
    if (!n.file) return Promise.resolve({ html: "", back: [] })
    if (!files.has(n.file)) { const p = fetch(n.file).then((r) => { if (!r.ok) throw Error(n.file + " " + r.status); return r.json() }); files.set(n.file, p); p.catch(() => files.delete(n.file)); if (files.size > 40) files.delete(files.keys().next().value) }
    return files.get(n.file)
  }
  /** what a visitor meets first may lie in the network's way: the text of a note somebody points at comes early */
  const ahead = (n) => { if (n?.file && !navigator.connection?.saveData) load(n).catch(() => {}) }

  function put(html) {
    text.innerHTML = html
    for (const e of text.querySelectorAll("[id]")) e.id = "t-" + e.id // no heading may be called like a part of the page
    // links: a note opens here, a place in this text is scrolled to, everything else opens in a new tab
    for (const a of text.querySelectorAll("a[href]")) {
      const list = /^#note-(topic\/.+|index)$/.exec(a.getAttribute("href"))?.[1]; if (list) { a.setAttribute("href", "#brain/" + list); a.addEventListener("click", (e) => { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); onNote(list) }); continue } // the page of a category, or the index
      const href = a.getAttribute("href"), to = /^#note-([^/]+)(?:\/(.+))?$/.exec(href), i = to && ids.get(decodeURIComponent(to[1]))
      if (to && i === undefined) { a.replaceWith(...a.childNodes); continue } // a note that is not public: only its words
      if (to) { a.addEventListener("click", (e) => { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); onNote(i, to[2]) }); a.setAttribute("href", "#brain/" + to[1] + (to[2] ? "/" + to[2] : "")); a.addEventListener("pointerenter", () => ahead(notes[i]), { once: true }); continue }
      if (href.startsWith("#")) { a.setAttribute("href", "#t-" + href.slice(1)); a.addEventListener("click", (e) => { e.preventDefault(); const goal = text.querySelector("#" + CSS.escape("t-" + href.slice(1))); if (goal) reach(goal, true) }); continue }
      if (/^(https?:|\/)/.test(href) || a.matches(".file") || href.startsWith("/brain/pinned/")) { a.href = inOwn(href); a.target = "_blank"; a.rel = "noopener"; if (a.matches(".file")) a.prepend(icon("external")); a.append(hidden(say("(opens in a new tab)"))) }
    }
    // pictures: they keep their place before they arrive, and open large
    for (const img of text.querySelectorAll("img")) {
      let f = img.closest("figure"); if (!f) { const p = img.parentElement; f = make("figure"); if (p.matches("p") && p.children.length === 1 && !p.textContent.trim()) { p.replaceWith(f); f.append(img) } else { f = null; img.classList.add("inline") } } if (!f) continue
      const w = +img.getAttribute("width") || 0, h = +img.getAttribute("height") || 0; if (w && h) img.style.setProperty("--ratio", w / h); if (!f.matches(".row") && w >= 960 && w / h > 1.15 && !img.closest(".embed, .callout, li, blockquote")) f.classList.add("wide")
      const b = make("button", { type: "button", className: "see" }); b.setAttribute("aria-label", say("Open the picture") + (img.alt ? ": " + img.alt : "")); if (w && h) b.style.setProperty("--ratio", w / h); if (w) b.style.setProperty("--most", w + "px"); const whole = img.parentElement.localName === "picture" ? img.parentElement : img; whole.replaceWith(b); b.append(whole); img.decoding = "async"; if (whole !== img) { const fit = () => { const s = [...whole.querySelectorAll("source")].find((s) => matchMedia(s.media || "all").matches) ?? img, W = +s.getAttribute("width"), H = +s.getAttribute("height"); if (W && H) { b.style.setProperty("--ratio", W / H); b.style.setProperty("--most", (matchMedia("(max-width:639px)").matches ? 640 : w) + "px") } }; fit(); img.addEventListener("load", fit) /* another file for a narrow window has another shape */ } b.addEventListener("click", () => large(b))
    }
    for (const box of text.querySelectorAll("pre, .table, .formula")) { box.tabIndex = 0; if (box.matches(".table")) { box.setAttribute("role", "region"); box.setAttribute("aria-label", say("Table")); if ((box.querySelector("tr")?.children.length ?? 0) > 3) box.classList.add("wide") } } // can be scrolled sideways by keyboard too
    for (const box of text.querySelectorAll("li input[type=checkbox]")) { box.closest("li").classList.add("task"); box.disabled = true; box.setAttribute("aria-label", say(box.checked ? "Done" : "Open")) }
    for (const p of text.querySelectorAll("pre[data-lang]")) if (p.dataset.lang) p.setAttribute("aria-label", p.dataset.lang)
    for (const e of text.querySelectorAll(".embed[data-note]")) { const i = ids.get(e.dataset.note); if (i === undefined) continue; const b = make("button", { type: "button", className: "from", textContent: notes[i].title }); b.addEventListener("click", () => onNote(i)); e.prepend(b) }
    if (text.querySelector(".katex-html") && !document.querySelector("#formulas")) document.head.append(make("link", { id: "formulas", rel: "stylesheet", href: "/brain/formulas-754ecc9b/formulas.css" }))
    // every heading has an address of its own
    for (const h of text.querySelectorAll(":scope > :is(h2, h3)")) { h.id ||= "t-" + h.textContent.trim().toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "-"); h.tabIndex = -1 }
  }

  // ---------- where one is in the text ----------
  const top = (e) => e.getBoundingClientRect().top - el.getBoundingClientRect().top + el.scrollTop, line = () => parseFloat(getComputedStyle(el).scrollPaddingTop) || 0
  /** goes to a place of the text. moved: somebody asked for it, so it may be seen moving, and the focus goes along */
  function reach(goal, moved = false) { el.scrollTo({ top: Math.max(0, top(goal) - line()), behavior: moved && !calm() ? "smooth" : "instant" }); if (moved) { if (!goal.matches("a, button")) goal.tabIndex = -1; goal.focus({ preventScroll: true, focusVisible: false }) } }
  /** stations: [{ goal, link }]. The one whose part one reads is lit, those before it are filled */
  function watch(stations) { spy.list = stations; spy.now = -2; look() }
  function look() {
    if (!spy.list.length) return; const at = el.scrollTop + line() + 40, end = el.scrollTop + el.clientHeight >= el.scrollHeight - 4; let now = -1; spy.list.forEach((s, i) => { if (top(s.goal) <= at) now = i }); if (end && el.scrollTop > 0) now = spy.list.length - 1
    if (now === spy.now) return; spy.now = now; let first = now; while (first > 0 && spy.list[first].deep) first--
    spy.list.forEach((s, i) => { const li = s.link.parentElement; li.classList.toggle("past", i < now); li.classList.toggle("now", i === now || i === first); i === now ? s.link.setAttribute("aria-current", "true") : s.link.removeAttribute("aria-current") })
    const b = side.querySelector(".fold b"); if (b) b.textContent = now >= 0 ? spy.list[now].link.textContent : ""; const a = spy.list[now]?.link; if (a && side.scrollHeight > side.clientHeight + 1) { const r = a.getBoundingClientRect(), s = side.getBoundingClientRect(); if (r.top < s.top + 20 || r.bottom > s.bottom - 20) side.scrollTop += r.top - s.top - s.height / 2 }
  }
  let waits = 0; el.addEventListener("scroll", () => { if (waits) return; waits = requestAnimationFrame(() => { waits = 0; look() }) }, { passive: true })

  // ---------- a picture, large ----------
  const box = document.querySelector("#picture"), shown = box.querySelector("img"), caption = box.querySelector("p"), stage = box.querySelector(".stage"); let all = [], k = 0, from = null
  const near = (d) => all.length > 1 && show((k + d + all.length) % all.length)
  function show(i) { k = i; const b = all[i], img = b.querySelector("img"), f = b.closest("figure"), c = f?.querySelector("figcaption"); stage.classList.remove("full"); shown.src = img.currentSrc || img.src; shown.alt = img.alt; shown.style.width = ""; const W = img.naturalWidth || +img.getAttribute("width"), H = img.naturalHeight || +img.getAttribute("height"); if (/\.svg($|\?)/.test(shown.src) && H) shown.style.width = `min(100%, calc((100svh - 170px) * ${(W / H).toFixed(4)}))` /* a drawing is sharp at every size: as large as the window */; caption.textContent = c?.textContent ?? ""; caption.hidden = !c; for (const e of box.querySelectorAll(".turn")) e.hidden = all.length < 2 }
  function large(b) { from = b; all = [...text.querySelectorAll(".see")]; show(all.indexOf(b)); box.showModal(); box.focus({ preventScroll: true }); if (!calm()) box.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200, easing: "ease-out" }) }
  const shut = () => { if (!box.open) return; box.close(); const b = all[k] ?? from; if (b?.isConnected) { b.scrollIntoView({ block: "nearest" }); b.focus({ preventScroll: true, focusVisible: false }) } shown.removeAttribute("src") }
  box.addEventListener("cancel", (e) => { e.preventDefault(); shut() }); box.querySelector(".shut").addEventListener("click", shut); box.querySelector(".before").addEventListener("click", () => near(-1)); box.querySelector(".after").addEventListener("click", () => near(1))
  box.addEventListener("keydown", (e) => { e.stopPropagation(); if (e.key === "Escape") { e.preventDefault(); shut() } else if (e.key === "ArrowLeft") near(-1); else if (e.key === "ArrowRight") near(1) }) // the brain and the page around it hear nothing of it
  // a click on the picture shows its real size, if there is more to see; a click beside it closes
  stage.addEventListener("click", (e) => { if (e.target !== shown) return shut(); const r = shown.getBoundingClientRect(); if (stage.classList.contains("full")) return stage.classList.remove("full"); if (shown.style.width || shown.naturalWidth <= r.width * 1.15) return shut(); const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height; stage.classList.add("full"); stage.scrollTo(x * shown.naturalWidth - stage.clientWidth / 2, y * shown.naturalHeight - stage.clientHeight / 2) })

  /** the first block of the text, after the heading `at`, in which all the words stand, else the first with one of them */
  function find(words, at) { const low = (e) => plain(e.textContent), head = at && text.querySelector("#" + CSS.escape("t-" + at)), all = [...text.querySelectorAll("p, li, td, figcaption, h2, h3, h4, pre, dd")].filter((e) => !head || e === head || head.compareDocumentPosition(e) & 4); return all.find((e) => words.every((w) => low(e).includes(w))) ?? all.find((e) => words.some((w) => low(e).includes(w))) }

  return { find, load, ahead, put, reach, watch, look, shut, text, place: (id) => text.querySelector("#" + CSS.escape("t-" + id)) ?? el.querySelector("#" + CSS.escape("t-" + id)) }
}
