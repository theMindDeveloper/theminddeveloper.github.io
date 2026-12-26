// THE ONE STAGE. How a screen is added (each screen is one file, screens/<name>.js; nobody else writes in it):
//  1. index.html has a <section id="name"> (order of the page) and the words in <div class="words" data-screen="name">. ALL TEXT LIVES THERE, never in a screen's file. The stage fades words in and out.
//  2. screens/<name>.js:  export default { brain, length, load }   (all three may be left out)
//     brain   { view: "side" | "behind" | "above" | "front", x, y, k, at, phone: { x, y, k, at } } or null (no brain on this screen; it fades out). THE STAGE DRAWS THE BRAIN and turns it from the view of the
//             last screen to yours; you never load a brain picture. x, y: middle of the brain in units of the stage (400, 464; phone 195, 190). k: units per scan pixel (.442; phone .217), larger = closer.
//             at: which pixel of the sharp picture (assets/stage/<view>.webp) lies at x, y; without it the middle of the brain. A close crop is the same view with a larger k and its own "at". The brain then turns while it is small, and only after that the camera goes close, on the sharp picture.
//             light: false if no fold shall be lit. fade: ["right", 480, 640] lets the brain fade into black between these two x (or ["bottom", y, y]), in units of the stage.
//             cells: { from: [x, y], to: [x, y], size } turns tissue into square cells, read from the scan: none at "from", all at "to" and beyond it, one by one in between. size: units of the stage (8; phone 5).
//             The front runs in by itself in the last part of the way and the first 0.5 s. For pictures of your own the same cells: cells.js.
//     length  seconds your own scene takes after the brain has arrived (0 to 2). The lit fold comes in the first 0.3 s of it, by itself.
//     load({ layer, words, phone, calm })  called once, may be async. layer: your own empty element over the stage, position it with calc(var(--left) + X * var(--u)) and calc(var(--top) + Y * var(--u)),
//             X, Y in units of 1440 x 900 (phone: 390 x 844). Give back { show, size }. Your styles: add a <style> to the layer, every rule beginning with [data-layer=name].
//     size({ w, h, u, left, top, phone, dpr })  on every change of the window: size of the stage in px, one unit in px, corner of the 1440 x 900 field in px.
//     show({ near, time, other, otherTime, coming })  on every frame in which something changes. Draw exactly this moment and nothing else: no own clock, no CSS transition, no memory. Then backwards works by itself.
//             near    0 to 1, how far the stage is at your screen. 1: the brain has arrived.      time: 0 to length, seconds since then. Coming back from a later screen it begins at length: all is there.
//             other   name of the neighbour at the other end of this movement, null at rest; otherTime: its time (it may have been left before it was finished).    coming: true on the way to you.
//  3. WHAT TWO SCREENS HAVE IN COMMON IS DRAWN BY THE LATER ONE during the whole movement (near 0 to 1), beginning exactly as the earlier one ends; the earlier one lets go of it at the first frame
//     (other is the later one). See concept.js and analysis.js: the sketch. What is only yours: opacity soft(.5, .95, near), so that it is gone while the brain turns. At near 0 the layer is hidden.
//  4. Jumps over several screens and reduced motion: the stage fades whole layers. You are then called with near 1 and other null, with time 0 (jump) or length (reduced motion). Nothing to do.
//  5. A phone held sideways (up to 480 px high): low.js gives every screen its own unit and says which part of its picture has to be seen; size() then gets that field, --u, --left, --top of the layer follow it. Words: last block of stage.css.
//  6. After the last screen the page scrolls on freely: whatever stands behind </main> in index.html (the footer) follows in the flow, in its natural height. No section, no data-screen for it.
//  Try it: http://localhost:4431/stage/?all#name    In the console: stage.at("name", time) shows a moment, stage.between("a", "b", 0.4) a moment of a movement.
import { fit } from "./fit.js"
import { steady } from "./height.js"
import { picture } from "./brain.js"
import { rest as atRest, REST } from "./rest.js"
import { low } from "./low.js"
import { lost } from "./lost.js"
const FAR = 0.06, QUIET = 140, SAME = 420, NOTCH = 240, HELD = 1600, ONE = 900, INTO = 7.6, TURN = 7, PLAIN = 0.34 // share of a screen that asks for the next one; ms of rest; ms within which a late pulse still belongs to the gesture; ms between two notches of a mouse wheel that are one turn; ms such a turn lasts at most; how fast it goes into the head (about 0.95 s) and turns (1 s); seconds of a plain change, which goes through black
const WAIT = 3000 // ms the way into a screen waits at most for its picture, on a slow line
const LIGHT = 0.3, SHARP = 0.15 // seconds: the fold lights up; the sharp picture comes over the turning one
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), soft = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t) }

export async function stage() {
  steady()
  const root = document.documentElement, $ = (s) => document.querySelector(s), box = $(".stage"), head = $("[data-head]"), img = head.querySelector("img"), say = $(".say"), tips = document.querySelectorAll(".tip, .tip-line"), side = $(".side")
  if (!new URLSearchParams(location.search).has("all")) for (const s of document.querySelectorAll("section[data-wait]")) { $(`.words[data-screen="${s.id}"]`)?.remove(); s.remove() }
  let weak = false; /* no graphics chip: the still pictures, as for those who want less motion */ let canvas = $(".scan"); const less = matchMedia("(prefers-reduced-motion: reduce)"), calm = { get matches() { return less.matches || weak }, addEventListener: (...a) => less.addEventListener(...a) }, upright = matchMedia("(max-aspect-ratio: 1/1), (max-width: 480px)"), sections = [...document.querySelectorAll("main > section")], last = sections.length - 1
  // what is known of every screen. time: seconds of its own scene; seen: how much of its words is seen; sharp: how far the sharp picture lies over the volume
  const S = sections.map((s, i) => ({ name: s.id, i, words: $(`.words[data-screen="${s.id}"]`), own: null, brain: null, field: null, length: 0, time: 0, seen: i ? 0 : 1, sharp: 1, scene: null, layer: null, there: !i })), named = (n) => S.findIndex((s) => s.name === n)
  const field = {}; let pic = null, front = null, want = 0, far = 0, lo = 0, hi = Math.min(1, last), p = 0, e1 = 0, e2 = 0, // the way from screen lo to screen hi, p of it is done; e1, e2 run ahead of it and make its start soft
    run = 0, then = 0, touch = false, timer = 0, turnOf = 0, jump = false // jump: End, Home or a link asked for a screen far away. Whoever scrolls, however fast, sees every screen on the way, one after the other
  const H = () => sections[0].offsetHeight || innerHeight, plain = () => calm.matches || hi - lo > 1 || (low.on && low.link(S[lo], S[hi]) === null), here = () => (p <= 0 ? lo : p >= 1 ? hi : -1), long = (s) => Math.max(s.length, s.brain ? LIGHT : 0)

  // ---------- what one sees ----------
  const VIEWS = { side: [1760, 1280, 915, 632, 0], behind: [1217, 1175, 608, 584, 0], above: [1270, 1666, 634, 833, 90] }, flats = {} // size, middle and turn of the pictures, in pixels of the large ones
  /** without a graphics card the brain does not turn: each view stands there as a plain picture, and one fades into the other through black. System design keeps the whole brain, for its close view would lie under the words */
  function flatly(there, first, flat, dip) {
    if (pic) { for (const e of Object.values(flats)) e.style.visibility = ""; return }
    const s = S[p < 0.5 ? lo : hi], n = p < 0.5 ? 1 - p : p, o = S[p < 0.5 ? hi : lo], v = there && s.brain && (s.brain.view === "side" ? S[1] : s), f = v && v.field, name = v ? v.brain.view : "", V = VIEWS[name], B = v && ((f.phone && v.brain.phone) || v.brain), k = v && B.k * f.u
    if (V && !flats[name]) flats[name] = name === "side" ? side : Object.assign(new Image(), { className: "side", alt: "", src: `/assets/stage-ed049273/${name}${innerWidth <= 480 ? "-phone" : ""}.webp` }); if (V && !flats[name].isConnected) side.closest("picture").after(flats[name])
    for (const [m, e] of Object.entries(flats)) { e.style.visibility = m === name ? "visible" : ""; if (m === name) Object.assign(e.style, { opacity: first ? (flat ? dip(p) : p) : p === 0 || p === 1 || o.brain?.view === name ? 1 : dip(n), left: f.left + B.x * f.u - V[2] * k + "px", top: f.top + B.y * f.u - V[3] * k + "px", width: V[0] * k + "px", height: V[1] * k + "px", transform: V[4] ? `rotate(${V[4]}deg)` : "" }) }
  }
  // ---------- the large papers ----------
  /** Some screens draw on papers as large as the window. Only the two screens of the way keep theirs. One that needs time to draw them (slow) gets them back before, while nothing moves; all others give their memory away */
  const keep = (s, on) => { if (s.scene?.keep && !!s.kept !== on) { s.kept = on; s.scene.keep(on) } }, onWay = (s) => s.i === lo || s.i === hi, close = (s) => onWay(s) || (s.scene?.slow && Math.abs(s.i - want) === 1); let tidying = 0
  const tidy = () => { clearTimeout(tidying); tidying = setTimeout(() => { if (run) return; for (const s of S) if (!close(s)) keep(s, false); const next = S.find((s) => close(s) && s.scene?.keep && !s.kept); if (next) { keep(next, true); tidy() } }, 120) }
  function show() {
    const a = S[lo], b = S[hi], flat = plain(), near = (s) => (s.i === lo ? 1 - p : s.i === hi ? p : 0), dip = (n) => clamp(2 * n - 1), lit = // dip: a plain change shows only one of the two at any time, so there are never two brains
      (s) => (s.brain?.light === false ? 0 : 1) * soft(0, LIGHT, s.time) * (flat ? 1 : lo === 0 ? soft(0.7, 0.96, near(s)) : soft(0.88, 0.985, near(s))) // it belongs to the plane at rest, so it is out before the plane has turned away
    const first = lo === 0, into = first && hi === 1 && !flat, there = !first || p > 0; root.classList.toggle("moving", there || S[0].seen < 1)
    // how far its front of cells has run in; before a turn it goes out first, for the cut then passes through brighter tissue and the cells would flash
    const cells = (s) => (flat ? 1 : (into ? soft(0.3, 0.95, near(s)) : soft(0.84, 0.995, near(s))) * (0.35 + 0.65 * soft(0, 0.5, s.time))), from = (v) => (front && first ? Math.max(REST + (0.8 - REST) * soft(0.25, 0.95, p), v) : v) // it has begun on the first screen already
    // the brain
    if (pic && there) {
      if (into && p < 1) { pic.into(p, lit(b), b.brain, from(cells(b))); canvas.style.opacity = clamp(p / 0.015) } else {
        if (flat) { const s = p < 0.5 ? a : b, v = s.brain && { ...s.brain, sharp: s.sharp, run: cells(s) }; if (v) pic.cut(v, v, 0, lit(s), 0); canvas.style.opacity = v ? dip(near(s)) : 0 } else {
        const x = first ? (b.brain && { ...b.brain, sharp: b.sharp, run: from(cells(b)) }) : a.brain && { ...a.brain, sharp: a.sharp, run: cells(a) }, y = b.brain && { ...b.brain, sharp: b.sharp, run: from(cells(b)) }
        if (x && y) pic.cut(x, y, first ? 1 : p, lit(first ? b : a), lit(b)); else if (x || y) { const v = low.on ? { ...(x || y), sharp: 1 } : x || y; pic.cut(v, v, 0, lit(x ? a : b), 0) }
        canvas.style.opacity = first ? (y ? p : 0) : x && y ? 1 : x ? 1 - soft(0, 0.55, p) : y ? soft(0.45, 1, p) : 0 }
      }
    }
    canvas.style.visibility = pic && there ? "visible" : "hidden"
    flatly(there, first, flat, dip) // no graphics card: every view as a plain picture
    const plainHead = !into || !pic; img.style.visibility = !first || p > (plainHead ? 0.999 : 0.02) ? "hidden" : ""; img.style.opacity = first && plainHead && p > 0 ? (flat ? dip(1 - p) : 1 - p) : ""; front?.show(p, first, img.style.opacity)
    // the words of the first screen and of all others
    const s0 = near(S[0]) > 0 ? S[0].seen : 0, off = !first || p > 0.5; head.style.pointerEvents = say.style.pointerEvents = off ? "none" : ""; say.style.opacity = s0 < 1 ? soft(0, 1, s0) : ""; for (const t of tips) { t.style.opacity = s0 < 1 ? soft(0, 1, s0) : ""; t.style.visibility = off ? "hidden" : "" }
    for (const s of S) if (s.words) { const seen = near(s) > 0 ? s.seen : 0; /* only the two screens in play may show words */ s.words.style.opacity = soft(0, 1, seen); s.words.style.pointerEvents = near(s) > 0.5 ? "auto" : ""; s.words.style.clipPath = seen ? "" : "inset(50%)" } // words nobody sees are cut away, or they would catch the clicks meant for what lies under them; they can still be read aloud and reached with Tab
    // the scenes. On a phone held sideways every screen has a unit of its own; on the way both layers go together from the one to the other, so what they share fits at both ends
    const from_ = low.on && !flat && p > 0 && p < 1 ? low.link(a, b) : null, t = soft(0, 1, p), G = from_ && { u: from_.u * (b.field.u / from_.u) ** t, left: from_.left + (b.field.left - from_.left) * t, top: from_.top + (b.field.top - from_.top) * t }, onto = (f) => { const k = G.u / f.u; return `translate(${G.left - f.left * k}px,${G.top - f.top * k}px) scale(${k})` }
    keep(a, true); keep(b, true); for (const s of S) if (s.scene) { const n = near(s), on = n > 0; s.layer.style.visibility = on ? "visible" : "hidden"; if (!on) continue; s.layer.style.transform = G ? onto(s === a ? from_ : b.field) : ""; s.layer.style.opacity = flat ? dip(n) : 1; s.scene.show?.(flat ? { near: 1, time: s.time, other: null, otherTime: 0, coming: s.i === want } : { near: n, time: s.time, other: n < 1 ? S[s.i === lo ? hi : lo].name : null, otherTime: n < 1 ? S[s.i === lo ? hi : lo].time : 0, coming: s.i === want }) }
  }
  /** the stage has arrived at a screen: what lies before it is finished, what comes after it has not begun */
  function settle(n) { for (const s of S) if (s.i !== n) { s.time = s.i > n ? 0 : long(s); s.sharp = plain() || lo === 0 ? 1 : 0 } /* as step() sets it, or the stage never comes to rest on the first two screens */ }
  function leg(from, to) { lo = Math.min(from, to); hi = Math.max(from, to); for (const s of [S[to], S[from], S[to + Math.sign(to - from)]]) if (s) come(s); for (const s of S) if (!onWay(s) && s.i !== to + Math.sign(to - from)) keep(s, false); p = e1 = e2 = from === lo ? 0 : 1; if (hi - lo > 1 || calm.matches) { S[to].time = calm.matches ? long(S[to]) : 0; S[to].sharp = 1 } }
  let held = false // a moment is held still, for looking (at, between)
  let since = 0 // when this waiting began
  function step(now) {
    const dt = clamp((now - then) / 1000, 0, 0.034) || 0.016, /* never less than nothing: "now" is when the frame began, and on a slow computer that can be before "then". Time would run backwards and the words of every screen come in at once */ at = here(); then = now; let goal, d = clamp(performance.now() - hit < HELD ? (way ? 0 : sum * side_ / H()) : scrollY / H() - want, -FAR, FAR) * 0.4 /* a wheel or trackpad: only what this push has done so far counts, and nothing any more once it has its screen; the page itself may still roll for seconds */, hurry = 1
    if (at >= 0) { settle(at); if (want !== at) leg(at, jump || calm.matches || past > 1 ? want : at + Math.sign(want - at)); else if (d > 0 && at < last && lo !== at) leg(at, at + 1); else if (d < 0 && at > 0 && hi !== at) leg(at, at - 1) } // at rest: a new way may begin
    if (at === want) since = 0; else if (at >= 0 && !S[at === lo ? hi : lo].there) { since ||= now; if (now - since < WAIT) { run = requestAnimationFrame(step); return } } // its picture is still on the line: one stays where there is something to see
    if (want === lo) goal = Math.max(0, d); else if (want === hi) goal = 1 + Math.min(0, d); else { goal = want > hi ? 1 : want < lo ? 0 : Math.round(p); hurry = Math.min(3.2, 1.5 + 0.5 * Math.max(want - hi, lo - want, 1)) } // somewhere else is wanted: first quickly to the next screen on the way, from there straight on
    if (plain()) { goal = want === lo ? 0 : want === hi ? 1 : goal; p = clamp(p + clamp(goal - p, -dt / PLAIN, dt / PLAIN)); e1 = e2 = p } // the first turn of the wheel already moves the stage a little, except here
    else { const r = (lo === 0 ? INTO : TURN) * hurry; for (let i = 0; i < 4; i++) { const k = 1 - Math.exp(-r * dt / 4); e1 += (goal - e1) * k; e2 += (e1 - e2) * k; p += (e2 - p) * k } const near = hurry > 1 ? 0.012 : 0.0012; if (Math.abs(goal - p) < near && Math.abs(goal - e2) < near) p = e1 = e2 = goal; p = clamp(p) }
    let busy = p !== goal || here() < 0 && goal === Math.round(goal) || (here() >= 0 && want !== here())
    for (const s of S) {
      const n = s.i === lo ? 1 - p : s.i === hi ? p : 0, mine = s.i === want, t = s.time, w = s.seen, h = s.sharp
      if (mine && n > (s.brain ? 0.96 : 0.9)) s.time = !s.there ? t : Math.min(long(s), t + dt); else if (!mine && n > 0 && want > s.i && t > 0) s.time = Math.min(long(s), t + 4 * dt) // whoever goes on early still sees it finished
      s.seen = n <= 0 ? 0 : clamp(w + (mine && s.there && n > 0.62 ? dt / 0.25 : -dt / 0.15)); s.sharp = plain() || lo === 0 ? 1 : clamp(h + (mine && n > 0.993 ? dt : -dt) / SHARP); if (s.time !== t || s.seen !== w || s.sharp !== h) busy = true
    }
    show(); run = busy ? requestAnimationFrame(step) : 0; if (!run) tidy()
  }
  const go = () => { if (!run) { then = performance.now(); run = requestAnimationFrame(step) } }

  // After the last screen the page scrolls on like every other: the stage sticks only as long as <main> lasts, then it goes up with the page and whatever follows </main> comes from below. Nothing snaps there
  Object.assign(box.style, { position: "sticky", inset: "0 0 auto" }); sections[0].style.marginTop = "-100svh"; let past = 0 // px that the page has gone beyond the last screen
  // ---------- scrolling only says which screen is wanted ----------
  function read() {
    const was = want, y = clamp(scrollY / H(), 0, last), near = Math.round(y); if (Math.abs(y - near) < 0.004) { want = near; far = y }
    else if (y - far > FAR) { want = Math.ceil(y); far = y } else if (far - y > FAR) { want = Math.floor(y); far = y } else if (want > far ? y > far : y < far) far = y
    if (want !== was) jump = false
    go()
  }
  const to = (n) => { stop(); n = clamp(n, 0, last); if (n !== want) jump = Math.abs(n - want) > 1; want = n; scrollTo({ top: want * H(), behavior: "instant" }); far = want; go() }
  const rest = () => { clearTimeout(timer); const mine = ++turnOf; timer = setTimeout(() => requestAnimationFrame(() => setTimeout(() => mine === turnOf && lie())), QUIET) }, lie = () => { sum = 0; if (!touch && past <= 1 && !$("dialog[open]") && Math.abs(scrollY - want * H()) > 1) { if (performance.now() - hit > HELD) way = Math.sign(want - start); to(want) } } // nothing one sees moves with it: the page only comes to lie whole. One frame later, or a busy computer would hand over the rest of the same gesture afterwards and skip a screen
  // One push, however hard and long, asks for exactly one screen; the next push for the next one, at once, also while the stage still moves. A wheel or trackpad tells by its strength what belongs together: pulses that fall are the end of the same gesture, however late a busy computer hands them over; when they rise again, a new one begins.
  // Notches of a mouse wheel are all about equally strong, so a weak pulse is never one, and nothing that has come in a thick row (thick: pulses closer than 60 ms), which is a trackpad: a pause in it is only a busy computer, as long as the next pulse is no stronger (a new swipe begins weak and rises, which up sees). Within NOTCH ms they are one turn of the wheel, later a new one. Everything else that scrolls (scroll bar, keys of the browser) goes by the time, SAME ms
  let hit = -1e6, was = 0, side_ = 0, peak = 0, up = 0, fresh = false, sum = 0, thick = 0 // of the wheel: moment, strength and direction of the last pulse; the strongest of this gesture; pulses in a row that rise again; a new gesture has begun; how far it has come
  // The browser itself never scrolls the page between two screens: the push is taken from it, and the page moves in one step. Safari scrolls apart from the drawing; while a busy stage draws, everything fixed (the header) was set twice, from two places of the page, and trembled. The way down to the foot and back is walked here too
  let foot = 0, stride = 0; const stop = () => { cancelAnimationFrame(stride); stride = 0 }, walk = () => { const d = foot - scrollY; stride = 0; scrollTo({ top: Math.abs(d) < 1.5 ? foot : scrollY + Math.sign(d) * Math.max(1, Math.abs(d) * 0.35), behavior: "instant" }); if (Math.abs(d) >= 1.5) stride = requestAnimationFrame(walk) }
  addEventListener("wheel", (e) => {
    if (!e.deltaY || e.ctrlKey || Math.abs(e.deltaX) > 2 * Math.abs(e.deltaY)) return; /* sideways is the browser's own way back */ const t = e.timeStamp, gap = t - hit, a = Math.abs(e.deltaY) * (e.deltaMode ? 16 : 1), d = Math.sign(e.deltaY), per = a > was && gap > 24 && gap < 140 ? Math.max(was, a * 17 / gap) : a // several pulses handed over as one count as one
    const even = Math.abs(a - was) < 1; if (gap < 140 && was < peak / 2 && per > was * 1.35 + 3) up += per > was * 3 + 12 ? 2 : 1; else up = 0; if (gap < 60) thick++
    if (gap > (thick && a <= was * 1.2 + 2 ? HELD : SAME) || d !== side_ || up > 1 || (gap > NOTCH && !thick && peak > 3 && a > peak * 0.6 && a < peak * 1.7) || (even && a > peak * 0.8 && t - from > ONE && !thick)) { fresh = true; peak = up = was = 0; from = t }
    if (!up) was = gap < 140 ? Math.max(per, 0.85 * was) : a; peak = Math.max(peak, per); hit = t; side_ = d // was falls slowly: when the fingers lift, a trackpad sends one or two weak pulses in between
    if (touch || $("dialog[open]")) return; if (fresh) { fresh = false; start = want; way = 0; sum = thick = 0; begun = performance.now() } sum += a
    const ours = e.cancelable; if (ours) e.preventDefault()
    if (past > 1 || (d > 0 && start === last)) { way = d; if (ours) { foot = clamp((stride ? foot : scrollY) + d * a, last * H(), root.scrollHeight - innerHeight); stride ||= requestAnimationFrame(walk) } } else if (!way && sum > Math.min(40, FAR * H())) { way = d; const n = clamp(start + d, 0, last); if (n !== want) { want = n; jump = false; if (ours) { stop(); far = n; scrollTo({ top: n * H(), behavior: "instant" }) } } go() } // asked here and not by the place of the page: Safari may have scrolled before it tells of the wheel
  }, { passive: false, capture: true }); let from = 0
  document.addEventListener("close", () => rest(), true) // a window over the page (the brain, the menu) has closed: the page comes to lie whole again
  let pulse = 0, begun = 0, start = 0, way = 0 // the last pulse; when and where the gesture began; the direction in which it has already moved the stage on, 0: not yet
  const beyond = () => { const was = past; past = Math.max(0, scrollY - last * H()); if (was > 1 && past <= 1 && !touch) { way = -1; start = last; begun = pulse = performance.now() } } // whoever comes back from there arrives at the last screen first
  const late = () => {
    const y = scrollY / H(), t = performance.now(), d = y - want; if (past > 1) return false
    if (!touch && t - hit < SAME) { // the wheel moves the page, and has asked for its screen itself
      pulse = t; if (Math.abs(d) < 0.004) return false; far = y; go(); return true
    }
    if (Math.abs(d) < 0.004) return false; if (t - pulse > SAME || t - begun > ONE) { start = want; way = 0; begun = t } pulse = t; if (touch || !way || Math.sign(d) !== way || Math.abs(d) > 0.6) { if (way && Math.sign(d) !== way) way = 0; return false } far = y; go(); return true }
  let bent = -1e6; addEventListener("resize", () => { bent = performance.now() }) // when the window changes, some browsers move the page a little by themselves: that asks for no other screen
  addEventListener("scroll", () => { if ($("dialog[open]")) return; if (past <= 1 && performance.now() - bent < 80) return rest(); { const t = performance.now(); if (!touch && way > 0 && start < last && t - hit < HELD && scrollY > last * H()) scrollTo({ top: last * H(), behavior: "instant" }) /* a push from an earlier screen ends at the last one; only the next push goes on to the foot of the page */ } beyond(); if (!late()) read(); rest() }, { passive: true })
  // Fingers. As with the wheel, the browser never scrolls between two screens: its own scrolling runs on after the finger has left and works against ours, and it makes the bars of a phone slide, which changes the window in the middle of a movement.
  // So a swipe is taken from it and asks for exactly one screen. Beyond the last screen the page follows the finger and runs out, moved by us as well. Left to the browser: two fingers, sideways, pulling down on the first screen (loading the page anew), and windows over the page
  root.dataset.stage = ""; let swipe = null, coast = 0; const PULL = 26, foot_ = () => Math.max(last * H(), root.scrollHeight - innerHeight), halt = () => { cancelAnimationFrame(coast); coast = 0 }
  addEventListener("touchstart", (e) => {
    halt(); stop(); if (e.touches.length > 1 || $("dialog[open]") || (visualViewport?.scale ?? 1) > 1.01) { swipe = null; touch = e.touches.length > 0; return }
    const f = e.touches[0]; touch = true; way = 0; start = want; begun = performance.now(); swipe = { x: f.clientX, y: f.clientY, at: Math.max(scrollY, want * H()), ours: false, done: false, free: past > 1, speed: 0, was: f.clientY, when: e.timeStamp }
  }, { passive: true })
  addEventListener("touchmove", (e) => {
    if (!swipe) return; if (e.touches.length > 1) { swipe = null; return } const f = e.touches[0], up = swipe.y - f.clientY, side = Math.abs(swipe.x - f.clientX)
    if (!swipe.ours) { if (!up && !side) return; if (side > Math.abs(up) || !e.cancelable || (up < 0 && start === 0 && scrollY <= 0)) { swipe = null; return } swipe.ours = true }
    if (e.cancelable) e.preventDefault(); const dt = e.timeStamp - swipe.when; if (dt > 0) { swipe.speed = 0.6 * (swipe.was - f.clientY) / dt + 0.4 * swipe.speed; swipe.was = f.clientY; swipe.when = e.timeStamp } // px per ms, upwards positive
    if (swipe.free || (start === last && up > 0 && !swipe.done)) { swipe.free = true; scrollTo({ top: clamp(swipe.at + up, last * H(), foot_()), behavior: "instant" }) } else if (!swipe.done && Math.abs(up) > PULL) turn(Math.sign(up))
  }, { passive: false })
  const turn = (d) => { swipe.done = true; const n = clamp(start + d, 0, last); if (n === want) return; want = far = n; jump = false; scrollTo({ top: n * H(), behavior: "instant" }); go() }
  for (const kind of ["touchend", "touchcancel"]) addEventListener(kind, (e) => {
    touch = e.touches.length > 0; if (swipe?.ours && kind === "touchend") {
      const v = e.timeStamp - swipe.when > 80 ? 0 : swipe.speed
      if (swipe.free) { let speed = v, then = performance.now(); const run = (t) => { const dt = Math.min(40, Math.max(0, t - then)), y = clamp(scrollY + speed * dt, last * H(), foot_()); then = t; speed *= Math.exp(-dt / 325); scrollTo({ top: y, behavior: "instant" }); coast = Math.abs(speed) > 0.03 && y > last * H() && y < foot_() ? requestAnimationFrame(run) : 0 }; if (Math.abs(v) > 0.05) coast = requestAnimationFrame(run) }
      else if (!swipe.done && Math.abs(v) > 0.25) turn(Math.sign(v)) // a short quick flick
    }
    if (!touch) swipe = null; rest()
  }, { passive: true })
  addEventListener("keydown", (e) => {
    const d = { ArrowDown: 1, PageDown: 1, " ": e.shiftKey ? -1 : 1, ArrowUp: -1, PageUp: -1, End: 99, Home: -99 }[e.key]
    if (!d || e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || $("dialog[open]") || e.target.closest?.("input, textarea, [contenteditable]") || (e.key === " " && e.target.closest?.("button, [role=button]")) ) return
    if ((d > 0 && want === last && here() === last) || (past > 1 && d !== -99)) { if (e.key.startsWith("Arrow")) { e.preventDefault(); scrollTo({ top: Math.max(last * H(), scrollY + d * 80), behavior: "instant" }) } return } // in the free part the keys belong to the browser; only the arrows are ours, Safari does nothing with them here
    e.preventDefault(); if (!e.repeat) to(want + d)
  })
  box.addEventListener("focusin", (e) => { const n = named(e.target.closest("[data-screen], [data-layer]")?.dataset.screen ?? e.target.closest("[data-layer]")?.dataset.layer); if (n >= 0 && n !== want && e.target.matches(":focus-visible")) to(n) }) // Tab goes on to the next screen
  document.addEventListener("click", (e) => { const l = e.target.closest?.('a[href^="#"]'); if (!l || l.hasAttribute("data-open-head") || e.defaultPrevented) return; const n = l.hash.length < 2 ? 0 : named(l.hash.slice(1)); if (n >= 0) { e.preventDefault(); to(n) } })

  // ---------- sizes ----------
  /** the unit of one screen: that of the stage, or its own on a phone held sideways. Its layer and its words hear of it as --u, --left, --top and --pu, --pl, --pt (counted from the corner of the words) */
  function place(s) {
    s.field = low.on ? low.field(s.name, s.words, field) : field; s.brain = low.on ? low.brain(s.name, s.own, s.field, field) : s.own; const own = s.field !== field, f = s.field, set = (e, n, v) => (own ? e?.style.setProperty(n, v + "px") : e?.style.removeProperty(n))
    set(s.layer, "--u", f.u); set(s.layer, "--left", f.left); set(s.layer, "--top", f.top); set(s.words, "--pu", f.u); set(s.words, "--pl", f.left - (own ? s.words.offsetLeft : 0)); set(s.words, "--pt", f.top - (own ? s.words.offsetTop : 0))
  }
  const words = () => fit(box, upright.matches && innerWidth <= 480)
  function measure() {
    words()
    const w = box.clientWidth, h = box.clientHeight, was = head.style.transform, q = (head.style.transform = "", head.getBoundingClientRect()), o = box.getBoundingClientRect(), on = (v) => Math.round(v * devicePixelRatio) / devicePixelRatio, x0 = on(q.left - o.left), y0 = on(q.top - o.top), wide = on(q.right - o.left) - x0, high = on(q.top + q.width * 1180 / 1240 - o.top) - y0, // the browser lays a picture on whole pixels, so the drawing does too
      phone = upright.matches, rail = parseFloat(getComputedStyle(root).getPropertyValue("--rail")) || 0, u = phone ? Math.min(w / 390, h / 844) : Math.min((w - rail) / 1440, h / 900); head.style.transform = was
    Object.assign(field, { w, h, u, left: (w - rail) / 2 - (phone ? 195 : 720) * u, top: h / 2 - (phone ? 422 : 450) * u, phone, dpr: Math.min(devicePixelRatio || 1, 3) })
    for (const s of S.slice(1)) place(s); const b1 = S[1]?.brain, c = b1 && { ...b1, ...(phone && !low.on ? b1.phone : {}) }, mid = [(w - rail) / 2, h / 2]
    pic?.measure(w, h, { left: x0, top: y0, width: wide, height: high, low: phone }, c ? { k: c.k * u, x: field.left + c.x * u, y: field.top + c.y * u, one: u, phone, mid } : { k: (phone ? 0.217 : 0.442) * u, x: (w - rail) / 2 + (phone ? 0 : -320) * u, y: h / 2 + (phone ? -232 : 14) * u, one: u, phone, mid }); for (const s of S) s.scene?.size?.(s.field ?? field); if (S[1]?.brain?.cells) front?.size({ left: x0, top: y0, width: wide, u, phone, dpr: field.dpr }, S[1].brain)
  }
  let whole = ""; const again = (e) => { const now = [box.clientWidth, box.clientHeight, devicePixelRatio, upright.matches, low.on].join(); if (e?.type === "resize" && now === whole) return; whole = now; /* the bars of a phone come and go: the stage keeps its size, so nothing is made anew and the finger is not disturbed */ const on = past; measure(); const top = want * H() + on; if (Math.abs(scrollY - top) > 1) scrollTo({ top, behavior: "instant" }); far = want; show() }; addEventListener("resize", again); for (const q of [upright, low.query]) q.addEventListener("change", again); /* Safari: at "resize" the media queries still answer as before the phone was turned */ calm.addEventListener("change", () => { show(); go() }); measure(); document.fonts.ready.then(() => { measure(); show() }); new MutationObserver(() => requestAnimationFrame(() => { measure(); show() })).observe(root, { attributeFilter: ["lang"] }) // other words, other lengths
  for (const s of S.slice(1)) { s.layer = Object.assign(document.createElement("div"), { className: "layer" }); s.layer.dataset.layer = s.name; s.layer.dataset.mayOverflow = ""; box.append(s.layer) } // all at once and in the order of the page: a later screen always lies over an earlier one
  // The brain waits for no screen. The scripts of the screens are small and come at once, for they say which view each one wants; their pictures come one after the other, the nearest screen first
  const drawing = picture(canvas, img, side).catch((e) => { weak = !!e.weak; console.warn("The stage", e) }), code = (s) => s.code ??= import(`./screens/${s.name}.js`).then(({ default: m }) => { s.own = m.brain ?? null; place(s); s.length = m.length ?? 0; return m }), pause = (ms) => new Promise((r) => setTimeout(r, ms))
  /** the pictures of one screen, once; at once if the stage is on its way there. Whoever is quicker sees the brain arrive, and the words and seconds of the screen begin when it is there (there). A screen that nobody waits for is set up while nothing moves */
  const come = (s) => s.come ??= (async () => {
    if (s.there) return
    try { const m = await code(s); for (let i = 0; i < 20 && run && s.i !== lo && s.i !== hi && !document.hidden; i++) await pause(60); const scene = (await m.load?.({ layer: s.layer, words: s.words, phone: () => upright.matches, calm: () => calm.matches })) ?? {}; s.scene = scene; words() /* the screen has brought its own style */; scene.size?.(s.field) } catch (e) { console.warn("Screen", s.name, e) }
    s.there = true; show(); go()
  })()
  await Promise.all(S.slice(1).map((s) => code(s).catch(() => {}))); measure()
  pic = (await drawing) ?? null; if (pic) { measure(); pic.into(0, 0) }
  try { front = await atRest(head, side, () => calm.matches); measure() } catch (e) { console.warn("The cells", e) }
  // until the card is back, the plain picture stands in
  const kept = () => canvas.addEventListener("webglcontextlost", () => { pic = null; show(); lost(async () => { const fresh = canvas.cloneNode(); canvas.replaceWith(fresh); canvas = fresh; pic = await picture(canvas, img, side); kept(); measure(); pic.into(0, 0); show(); bring() }) }, { once: true }); kept(); if (location.hash.length > 1 && named(location.hash.slice(1)) > 0) scrollTo({ top: named(location.hash.slice(1)) * H(), behavior: "instant" })
  const first = clamp(Math.round(scrollY / H()), 0, last); if (first) await come(S[first]) // whoever comes back into the middle of the page
  want = far = clamp(Math.round(scrollY / H()), 0, last); if (want) { leg(want - 1, want); p = e1 = e2 = 1; settle(want); S[want].seen = S[want].sharp = 1; S[0].seen = 0 } show(); go()
  // first the sharp picture of the screen one is on, then those of its neighbours, then the volume. The two next screens come before all of that, the other ones beside it
  const bring = () => pic?.bring([...new Set([...S].sort((a, b) => Math.abs(a.i - want) - Math.abs(b.i - want)).map((s) => s.own?.view).filter(Boolean))], () => { if (pic.views.fine) root.dataset.volume = "fine"; show(); go() }, () => !run || held, () => want > 0 || performance.now() > 6000).then(() => { root.dataset.volume ??= ""; show() }, (e) => console.warn("The volume", e)); const far_ = (s) => (s.i > want ? s.i - want : want - s.i + 1.5), by = () => S.filter((s) => !s.come && !s.there).sort((a, b) => far_(a) - far_(b)), all = (async () => { for (let i = 0; i < 2 && by()[0]; i++) await come(by()[0]); /* the next two in the order of the page, one after the other: on a slow line the nearest one is there soonest */ if (want) bring(); else (globalThis.requestIdleCallback ?? ((f) => setTimeout(f, 300)))(bring, { timeout: 1500 }); for (let s; (s = by()[0]); ) await come(s); await Promise.all(S.map(come)) })()
  const hold = () => { cancelAnimationFrame(run); run = 1; held = true }
  return {
    /** settles when the pictures of every screen are there */
    all,
    /** where one is: 0 the first screen, 1 the second ...; at rest a whole number, also after a jump */
    get now() { return lo + p * (hi - lo) }, /** nothing moves */ get still() { return !run }, to, screens: S.map((s) => s.name),
    /** for looking only: a fixed moment. at("concept", 1.2): seconds after arriving. between("concept", "analysis", .4) */
    at(n, time = 99) { hold(); const i = typeof n === "string" ? named(n) : n; leg(i ? i - 1 : 0, i || 1); p = i ? 1 : 0; settle(i); for (const s of S) { s.seen = +(s.i === i); s.sharp = +(s.i === i) } S[i].time = Math.min(time, long(S[i])); show() },
    between(a, b, x, sharp = 0) { hold(); const i = named(a), j = named(b); leg(i, j); settle(i); p = i < j ? x : 1 - x; S[i].time = long(S[i]); for (const s of S) { s.seen = s.i === i && x < 0.1 ? 1 : s.i === j && x > 0.85 ? 1 : 0; s.sharp = sharp } show() },
    go() { run = 0; go() },
    /** the words have changed (language.js): what is placed by them finds its place again, nothing else moves */
    spoken() { if (low.on) measure(); else for (const s of S) if (["analysis", "design", "infrastructure", "minds", "contact"].includes(s.name)) s.scene?.size?.(s.field); show(); go() }, // the screens that measure their words
  }
}
