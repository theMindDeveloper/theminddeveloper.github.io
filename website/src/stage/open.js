// "Open the head": the brain in 3D, a page of its own in a frame, lies under the picture of the head and shares one camera with it.
// The head only follows: the frame tells at every step where its brain is, and the picture is moved, turned and made larger by the same amount.
import { t } from "./words.js"
const WHOLE = () => (document.documentElement.lang === "de" ? "/de" : "") + "/brain/?held" // asked when it is fetched: the visitor may have changed the language
/** Where the scan lies on the drawn brain, measured on the 2480 px wide picture: the middle of the scan, px for one mm, tilt */
const DRAWN = { wide: 2480, x: 1204, y: 765.6, k: 10.0045, roll: 0.2151 }
/** The head that holds the scan itself (assets/src/stage/one-brain.py): the same, and at which depth of the brain (mm) the slice lies; the slice's pixel at 0, 0 mm and its size */
const ONE = { wide: 2480, x: 1139.7, y: 742.2, k: 9.7398, roll: 0.2530, last: -4.567 }, PLACE = [897.04, 629.67, 1760, 1280]
/** the one easing of the whole way: a very soft start and a very soft end */
const soft = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * t * (t * (t * 6 - 15) + 10) }
const LEAVES = 850 /* ms: on "Minds and machines" the network turns back into tissue and the neck goes, in cells */, STALLS = 20000, PATIENT = 300, STAYS = 500 /* ms: a shorter wait is not mentioned; what has been said stays readable */, RESTS = 400, UNUSED = 20000 // ms without any progress until we say that it failed; ms the pointer rests on the head or the button until the brain is fetched; ms until a brain nobody opened is thrown away
export function openHead(head = document.querySelector("[data-head]")) {
  const one = /head-one-brain/.test(head.querySelector("img").src), FIT = one ? ONE : DRAWN
  const root = document.documentElement, calm = matchMedia("(prefers-reduced-motion: reduce)"), box = document.createElement("dialog"), shut = document.createElement("button"), openers = () => [...document.querySelectorAll("[data-open-head]")]
  /** the second door: at rest on "Minds and machines" the brain begins with the front cut that stands there (its screen gives front, see minds.js). Anywhere else the way begins in the head of the first screen */
  let door = null, minds = null, drawn = 0; const find = async () => (minds ??= await import("../stage/screens/minds.js").then((m) => m.front ?? {}, () => ({}))); let swept = 0, turn = 0; const sweep = (to) => new Promise((ok) => { const my = ++turn, from = swept, ms = LEAVES * Math.abs(to - from) + 1, s = performance.now(), f = (n) => { if (my !== turn) return; const x = Math.min(1, Math.max(0, n - s) / ms); door?.go((swept = from + (to - from) * x)); if (x < 1) requestAnimationFrame(f); else ok() }; requestAnimationFrame(f) }) // a new one takes over where the last one is
  let frame = null, loaded = false, taken = false, state = "shut", at = null, back = false, asked = 0, again = false, opener = null // taken: the frame knows the head picture. state: shut, waits (for the brain), open, leaving
  box.className = "head"; box.setAttribute("aria-label", t("My brain in 3D, with notes")); shut.className = "close"; shut.textContent = t("Leave my mind"); box.append(shut); document.body.append(box)
  const says = Object.assign(document.createElement("p"), { className: "head-says" }); says.setAttribute("role", "status"); openers()[0]?.parentElement.after(says)

  // ---------- the frame ----------
  const bring = () => { if (frame) return; find(); loaded = taken = false; frame = Object.assign(document.createElement("iframe"), { src: WHOLE(), title: t("My brain in 3D, with notes"), className: "whole", tabIndex: 0 }); const mine = frame; frame.addEventListener("load", () => { if (frame !== mine) return; loaded = true; show(mine) }); box.inert = true; box.prepend(frame) }
  /** the frame gets the head picture: it bends its scan onto the drawn brain, and gives back what covers all of the head but this brain */
  async function show(mine) { try { const img = head.querySelector("img"); await img.decode(); const more = one ? { fit: ONE, place: PLACE, still: document.querySelector("img.side"), mask: Object.assign(new Image(), { src: "/assets/stage-ed049273/head-one-mask.webp" }) } : undefined; if (more) await Promise.all([more.still.decode(), more.mask.decode()]); if (frame !== mine) return; const c = inner()?.takeHead?.(img, more); if (c) { const x = dark.getContext("2d"); x.clearRect(0, 0, dark.width, dark.height); x.drawImage(c, 0, 0) } } catch {} if (frame === mine) taken = true }
  const drop = () => { frame?.remove(); frame = null }
  let tidy = 0; const unused = () => { clearTimeout(tidy); const mine = frame; tidy = setTimeout(() => { if (frame && frame === mine && state === "shut") { drop(); loaded = false } }, UNUSED) } // a brain nobody looks at gives its memory back
  const inner = () => { try { return frame.contentWindow.document && frame.contentWindow } catch { return null } }
  const dark = head.appendChild(Object.assign(document.createElement("canvas"), { className: "dark", width: 310, height: 295 }))
  const clean = () => { root.classList.remove("head-opens", "words-back"); head.style.transform = head.style.transformOrigin = dark.style.opacity = ""; if (frame) frame.style.opacity = state === "shut" ? 0 : 1 }
  /** where the brain of the head lies on the screen when nothing moves */
  function place() { if (door) return door.at() ?? at; const was = head.style.transform; head.style.transform = ""; const r = head.getBoundingClientRect(), f = r.width / FIT.wide; head.style.transform = was; at = { x: r.left + FIT.x * f, y: r.top + FIT.y * f, k: FIT.k * f, roll: FIT.roll }; head.style.transformOrigin = `${at.x - r.left}px ${at.y - r.top}px`; return at }
  /** one step of the common camera */
  function follow({ t, x, y, k, roll, over }) {
    if (!at) return; if (over) return clean() // the brain stands, the page rests under it
    if (door) { if (++drawn > 1) frame.style.opacity = 1; return } // the frame shows the very picture that stands on the page: nothing has to dissolve
    head.style.transform = `translate(${x - at.x}px,${y - at.y}px) rotate(${at.roll - roll}rad) scale(${Math.min(k / at.k, 3)})` // larger than 3 it only lies unseen under the brain, and would take the graphics card's memory
    dark.style.opacity = soft(0.05, 1.15, t).toFixed(3) // first everything around the brain goes dark
    root.classList.toggle("words-back", back && t < 0.6) // the head stays a picture of its own until it lies still
    // Then the drawn brain dissolves into the scan that lies exactly on it. Only the opacity moves, from nothing: Safari puts a mask on a frame too late, and for a moment the whole scan stood there
    frame.style.opacity = soft(0.9, 2, t).toFixed(3)
  }

  // ---------- the browser's own way back: an open head is one step in its history, the notes in the frame are the next ----------
  let step = false, ours = 0 // step: the head has its entry. ours: we asked the browser to go back, the answer is not a wish of the visitor
  if (history.state?.head) history.replaceState({ ...history.state, head: false }, "")
  const enter = () => { if (step) return; history.scrollRestoration = "manual" /* the page stays on its screen: the window may change its size meanwhile, the old scroll place would be wrong */; history.pushState({ ...history.state, head: true }, ""); history.scrollRestoration = "auto" /* only the step one returns to; loading the page anew here keeps its place */; step = true }
  async function leaveStep() { const w = inner(); if (step) { await w?.waySettled?.(); if (step) { ours = setTimeout(back_, 1000); history.back(); return } } if (again) open(); else arrive() }
  let goal = null // a note stands on the page as well: "See it on the page" closes the brain and goes to that screen
  const arrive = () => { if (!goal) return; const n = [...document.querySelectorAll("main > section")].findIndex((s) => s.id === goal); goal = null; if (n >= 0) window.stage?.to ? window.stage.to(n) : document.querySelectorAll("main > section")[n].scrollIntoView() }
  const back_ = () => { clearTimeout(ours); ours = 0; step = !!history.state?.head; if (again) open(); else if (state === "shut") setTimeout(() => { refocus(); arrive() }) } // a step back to an address with # takes the focus away once more
  addEventListener("popstate", (e) => { if (!e.state?.head) setTimeout(() => { if (!step) history.scrollRestoration = "auto" }, 200); if (ours) return back_(); step = !!e.state?.head
    if (!step) { again = false; if (state === "waits") stopWaiting(); else close() } else if (state === "shut") open(); else if (state === "leaving") again = true })

  // ---------- waiting for the brain ----------
  const words = (text) => openers().forEach((e) => { if (text === null) { e.removeAttribute("aria-busy"); if (e.dataset.words) e.textContent = e.dataset.words; delete e.dataset.words; e.style.minWidth = ""; return } if (!e.dataset.words) { e.dataset.words = e.textContent; e.style.minWidth = e.getBoundingClientRect().width + "px"; e.setAttribute("aria-busy", "true") } if (e.textContent !== text) e.textContent = text })
  function stopWaiting() { clearInterval(asked); asked = 0; words(null); says.textContent = ""; state = "shut" }
  function failed(why) { stopWaiting(); drop(); says.textContent = why === "browser" ? t("This browser cannot show the brain in 3D.") : t("The brain could not be loaded. Please try again."); again = false; leaveStep() }
  function wait() {
    state = "waits"; const begun = performance.now(); let was = -1, since = begun, said = 0
    const look = () => { const w = inner(), v = w?.brainLoading ?? 0, now = performance.now(); if (v !== was) { was = v; since = now } if (!said && now - begun > PATIENT && !(w?.brainReady && taken)) { said = now; says.textContent = t("Collecting my thoughts"); says.classList.add("quiet") } if (said) words(v > 0 ? t("Loading {n}%", { n: Math.min(99, Math.round(v * 100)) }) : t("Loading"))
      if (w?.brainReady && taken) { if (!said || now - said > STAYS) { stopWaiting(); begin(w) } } else if (w?.brainFailed || (loaded && !w?.brainStarted) || now - since > STALLS) { says.classList.remove("quiet"); failed(w?.brainFailed) } }
    asked = setInterval(look, 30); look()
  }

  // ---------- open and close ----------
  const at_once = () => calm.matches
  function open() {
    if (ours || state === "leaving") { again = true; return } if (state !== "shut") return; again = false; says.textContent = ""
    if (inner()?.brainFailed) drop(); bring(); enter(); const w = inner(); if (w?.brainReady && taken) begin(w); else wait()
  }
  function begin(w) {
    const stays = !!minds?.at?.(); door = !calm.matches && stays ? minds : null; if (!stays && (scrollY > 2 || window.stage?.now > 0.001)) { opener = openers()[0]; window.stage?.to ? window.stage.to(0) : scrollTo({ top: 0, behavior: "instant" }) } // the stage itself goes back, or it would show another screen than the page after closing
    const bar = innerWidth - root.clientWidth; root.style.overflow = "hidden"; if (bar) root.style.paddingRight = bar + "px"
    state = "open"; box.inert = false; box.classList.remove("leaving", "reading"); frame.style.opacity = at_once() ? 1 : 0; box.showModal(); frame.classList.add("here"); listen(w); frame.focus()
    if (calm.matches) { at = null; w.startIn(); return }
    back = false; w.onWay = follow; frame.style.opacity = 0; root.classList.add("head-opens"); if (door) { drawn = 0; w.takeFront(door.image()); root.classList.add("from-minds"); const my = door; sweep(1).then(() => { if (door === my && state === "open") { at = place(); w.startIn(at, "front") } }); return } w.startIn(place())
  }
  let mended = false // the graphics card has already been lost once: the second time the visitor decides
  function listen(w) {
    if (w.heard) return; w.heard = true; w.pageButton = () => (state === "open" ? shut.getBoundingClientRect() : [])
    w.onPlace = (hash) => door_.onPlace?.(hash); w.onPage = (name) => { goal = name; close() }
    w.onNote = (on) => { box.classList.toggle("reading", on); if (state === "open" && !calm.matches) shut.animate([{ opacity: 0 }, { opacity: 0, offset: 0.4 }, { opacity: 1 }], 500) } // while one reads, it stands over the brain and the note has its own button
    w.onFail = (why) => { at = null; clean(); if (why !== "lost" || mended) return; mended = true; const seen = () => (document.hidden ? document.addEventListener("visibilitychange", seen, { once: true }) : setTimeout(() => state === "open" && w === inner() && w.again(), 600)); seen() }; w.again = () => { again = true; close() }
    w.addEventListener("keydown", (e) => { const d = w.document; if (e.key === "Escape" && d.querySelector("#note")?.hidden !== false && (w.brainFailed || d.body.classList.contains("coming") || d.querySelector("#whole")?.hidden !== false)) { e.preventDefault(); e.stopPropagation(); close() } }, true)
  }
  function close() {
    if (state !== "open") return; state = "leaving"; const w = inner(); if (door && !drawn) return gone() // the brain has not begun yet
    if (!calm.matches && !w?.brainFailed && w?.backOut?.(place(), gone, door && "front")) { back = true; root.classList.add("head-opens"); box.classList.add("back"); return } // the same way back, from wherever one is
    clean(); if (calm.matches) return gone(); box.classList.add("leaving"); setTimeout(gone, 400)
  }
  function gone() {
    if (door) { sweep(0).then(() => (door = null)); setTimeout(() => { root.classList.replace("from-minds", "to-minds"); setTimeout(() => root.classList.remove("to-minds"), 450) }, LEAVES * 0.5) }
    const w = inner(), b = w?.document.querySelector("#whole"); clean(); at = null; frame.classList.remove("here"); box.classList.remove("leaving", "back", "reading"); frame && (frame.style.opacity = 0); box.close(); box.inert = true; root.style.overflow = root.style.paddingRight = ""
    if (b && !b.hidden) b.click(); w?.holdIn?.(); state = "shut"; unused(); refocus(); leaveStep()
  }
  function refocus() { const to = opener ?? openers()[0], on = document.activeElement; if (!on || on.contains(to) /* Safari focuses what lies around a clicked link, not the link */ || box.contains(on) || openers().includes(on) /* the one that was clicked, far from where one stands now */) to?.focus({ preventScroll: true, focusVisible: false }) }
  shut.addEventListener("click", close); box.addEventListener("cancel", (e) => { e.preventDefault(); if (!inner()?.stepBack?.()) close() })
  box.addEventListener("keydown", (e) => { if (e.key === "Escape") { e.preventDefault(); if (!inner()?.stepBack?.()) close() } })
  document.addEventListener("click", (e) => { const a = e.target.closest?.("[data-open-head],[data-head]"); if (a && !e.metaKey && !e.ctrlKey && !e.shiftKey) { e.preventDefault(); opener = a.matches("[data-head]") ? openers()[0] : a; open() } })

  // ---------- fetched only when the way in is likely: the pointer comes near a button that one sees or lies on the head, or a finger or the focus touches one of them. Never by itself: it is 4 MB, and most of what the stage needs comes at the same time ----------
  for (const t of ["focusin", "touchstart"]) document.addEventListener(t, (e) => e.target.closest?.(t === "touchstart" ? "[data-open-head]" : "[data-open-head],[data-head]") && bring(), { passive: true })
  // the frame costs the page 0.2 s in one piece: so it is made only when the pointer has stayed and nothing moves, never on the way to the next screen. Whoever clicks gets it at once
  // and only if it rests on the head or on the button itself: the whole brain takes several hundred MB, and a pointer that only passes, or moves the slider of "Minds and machines", must never pay for it. Nobody opened it: after UNUSED ms it is thrown away again
  let rests = 0; const calmly = () => { rests = 0; if (window.stage?.still === false) return void (rests = setTimeout(calmly, 200)); if (frame) return; bring(); unused() }, not = () => { clearTimeout(rests); rests = 0 }, near = (e) => {
    not(); if (frame || state !== "shut" || e.pointerType !== "mouse" || e.buttons) return; if (e.target.closest?.("[data-head],[data-open-head]")) rests = setTimeout(calmly, RESTS)
  }
  addEventListener("pointermove", near, { passive: true }); addEventListener("wheel", not, { passive: true })
  const door_ = { open, close, onPlace: null /* (hash): what one reads now, for the address; see language.js */, get state() { return state } }; return door_
}
