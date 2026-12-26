// Minds and machines. One brain from the front: on the left tissue, on the right a deep network in the shape of that half (net.js). Between them there is no line: the scan comes apart into its tiles, and they are the first layers.
// The visitor moves the border with the mouse, a finger or the arrow keys; untouched it drifts a little. All words stand in index.html.
import { clamp, soft } from "../stage.js"
import { network } from "./net.js"
import { column } from "./neck.js"
import { low as sideways } from "../low.js"
const AT = new URL(".", import.meta.url).href, W = 1218, H = 1043, { round, sin, min, max } = Math, mix = (a, b, t) => a + (b - a) * t
const LENGTH = 1.7, SWEEP = 4.4, PAUSE = 5.6, SOON = 1.2 // seconds until the border has come in; how far it drifts; seconds of the one wide sweep at the first visit, which shows that the border can be moved; seconds from one signal to the next, and at least, while the visitor moves

const brain = { c: 8, columns: 0, rows: 0, value: () => 0, leaves: [] } // its tiles, in whole pixels of the window. leaves[i]: when tile i goes, as a share of the way to Projects
/** For Infrastructure, which draws the spine while the camera follows it upwards: where its upper end lies at last, in units of the stage, and how large one pixel of the brain is. climbed() of that screen is the camera: where that end is now and how large the brain; so it sits on the cord all the way */
export const stem = { desk: [759, 782, 0.608], phone: [195, 370, 0.287] }, JOIN = [632 / W, 965 / H] // JOIN: the same place in the picture of the brain: the middle of the lower end of the stem; the end of the cord lies behind it

/** For the way into the 3D brain (journey/open.js), which begins on this very picture. at(): where it lies in the window: its middle, px for one mm, tilt (null: this screen is not at rest). go(v): 0 as always, 1 only the whole front cut: first the network turns back into tissue, then the neck goes, in cells. image(): the picture. The numbers are measured against the scan (FRONT in neurons/brain-notes/coming-in.js) */
export const front = { at: () => null, go() {}, image: () => null }

export default {
  brain: null, // drawn here: the stage's own front of cells cannot be moved by the visitor
  length: LENGTH,
  async load({ layer, words, calm }) {
    let climbed = (near, phone, end) => ({ at: [end[0], end[1] - 900 * (1 - near)], size: 1 }); const before = import("./infrastructure.js").then((m) => { climbed = m.climbed; return m })
    layer.innerHTML = `<style>
      [data-layer=minds] canvas { position: absolute; } .words[data-screen=minds] .border { position: absolute; z-index: -1; pointer-events: auto; cursor: ew-resize; touch-action: pan-y; -webkit-user-select: none; user-select: none; -webkit-tap-highlight-color: transparent; } .words[data-screen=minds] .border:focus-visible { outline: 0; } .words[data-screen=minds] .border::before { content: ""; position: absolute; left: 0; right: 0; bottom: 11px; height: 2px; background: #333; } .words[data-screen=minds] .border::after { content: ""; position: absolute; left: var(--at); bottom: 0; width: 36px; height: 24px; margin-left: -18px; border-radius: 4px; background: #efefef url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 36 24'%3E%3Cpath d='M15 6v12l-7-6zM21 6v12l7-6z'/%3E%3C/svg%3E"); box-shadow: 0 0 0 4px #000; } .words[data-screen=minds] .border:focus-visible::before { background: #efefef; } .words[data-screen=minds] .border:focus-visible::after { outline: 2px solid #efefef; outline-offset: 4px; }
      .words[data-screen=minds] { pointer-events: none !important; } .words[data-screen=minds] :is(p, h2) { pointer-events: auto; } .words[data-screen=minds] > * { opacity: var(--in, 1); } .words[data-screen=minds] .ref { display: flex; flex-wrap: wrap; gap: .3em 1.5em; font-size: max(14px, 15 * var(--u)); } .words[data-screen=minds] .ref a { margin: 0; white-space: nowrap; }
      .words[data-screen=minds] .sides p { position: absolute; color: #a8a8a8; font-size: max(14px, 17 * var(--u)); line-height: 1.5; pointer-events: none; } .words[data-screen=minds] .sides :is(b, span) { display: block; } .words[data-screen=minds] .sides b { margin-bottom: .3em; color: #efefef; font: 330 calc(32 * var(--u))/1.2 var(--wide); letter-spacing: -.045em; }
      @media (min-aspect-ratio: 1/1) and (min-width: 481px) {
        .words[data-screen=minds] { left: calc(var(--left) + 40 * var(--u)); top: calc(var(--top) + (120 - .3 * var(--up)) * var(--u)); width: calc(1360 * var(--u)); display: grid; grid-template: auto auto auto 1fr / 1fr max(276px, 322 * var(--u)); align-items: start; } .words[data-screen=minds] h2 { grid-area: 2 / 1 / 4; width: calc(440 * var(--u)); }
        .words[data-screen=minds] .text { grid-area: 1 / 2 / 3; margin: 0; font-size: max(15px, 17 * var(--u)); } .words[data-screen=minds] .ref { grid-area: 3 / 2; margin: calc(12 * var(--u)) 0 0; gap: 0 1.5em; } .words[data-screen=minds] .ref.mine { grid-area: 4 / 1; justify-self: start; margin-top: 0; }
        .words[data-screen=minds] .sides p { top: calc(330 * var(--u)); left: 0; } .words[data-screen=minds] .sides p + p { left: calc(1154 * var(--u)); }
      }
      @media (max-aspect-ratio: 1/1), (max-width: 480px) {
        .words[data-screen=minds] { display: flex; flex-direction: column; align-items: start; top: auto; bottom: calc(100% - calc(100 * var(--one)) + 26 * var(--u)); } .words[data-screen=minds] .sides { order: -1; align-self: stretch; display: flex; justify-content: space-between; margin-bottom: calc(22 * var(--u)); } .words[data-screen=minds] .sides p { position: static; line-height: 1.4; } .words[data-screen=minds] .sides p + p { text-align: right; } .words[data-screen=minds] .sides b { font-size: calc(24 * var(--u)); }
      }
    </style><canvas aria-hidden="true"></canvas><canvas class="neck" aria-hidden="true"></canvas>`
    const canvas = layer.querySelector("canvas"), under = layer.querySelector(".neck"), touch = words.querySelector(".border"), sides = words?.querySelectorAll(".sides b") ?? [], pictures = {}, outline = fetch(AT + "minds-outline.json").then((r) => r.json()), picture = async (n) => { if (!pictures[n]) { const i = new Image(); i.src = AT + n + ".webp"; await i.decode(); pictures[n] = i } return pictures[n] }
    touch.hidden = false; const tissue = document.createElement("canvas"); let F = null, sized = 0, now = null, web = null, box = null, name = "", foot = 0, HAND = 0, rest = null, fine = null // foot: upright, where the neck ends, above the label of the text
    // rest: brain and neck as they stand here, pixel for pixel. fine: the same with more pixels, only on a small phone and only on the way from Infrastructure, where the brain comes in as wide as the window
    const make = (canvas, under) => ({ canvas, C: canvas.getContext("2d"), under, U: under.getContext("2d"), web: null, neck: null, one: 1, drawn: "", hung: "" }), first = make(canvas, under); let second = null, kept = false, scan = null // scan: its picture, to draw the tissue again
    let to = 0.5, at = 0.5, idle = 1, clock = 0, over = false, run = 0, then = 0, since = 0, high = null, last = null, waves = false, hold = 0 // where the border is wanted and where it is, 0 all tissue, 1 all network; how much it drifts; seconds since the last signal; at which height the pointer is, and was at the last signal; whether a signal is on its way

    function size(f) {
      F = f; const D = f.dpr, whole = (v) => round(v * D); name = f.phone ? "minds-brain-phone" : "minds-brain"
      let w, x, y; if (f.phone) { const o = layer.parentElement.getBoundingClientRect().top, top = max(66, 70 * f.u), low = (words?.getBoundingClientRect().top ?? f.h) - o - 42 * f.u; w = min(350 * f.u, (low - top) * W / H); x = f.w / 2 - w / 2; y = top + max(0, low - top - w * H / W) * 0.5 } else { const [a, b, e] = sideways.on ? [660, 415, 186] : [640, 422, 128]; w = a * f.u; x = f.left + b * f.u; y = f.top + e * f.u }
      if (!(w > 60)) return // a phone being turned: for a moment the window already lies and everything else still stands. The next measuring follows at once
      const turn = ++sized; foot = f.phone ? words.querySelector(".step").getBoundingClientRect().top - layer.parentElement.getBoundingClientRect().top - 10 * f.u : 0
      const c = 1, step = max(4, round((f.phone ? 5 : 8) * f.u * D)), wide = Math.ceil(w * D / step) * step, rows = round(wide * H / W), high = round(wide * H / W), X = whole(x + w / 2) - round(wide / 2), Y = whole(y)
      box = { x: X / D, y: Y / D, w: wide / D, h: high / D, D }; Object.assign(stem[f.phone ? "phone" : "desk"], [(box.x + box.w * JOIN[0] - f.left) / f.u, (box.y + box.h * JOIN[1] - f.top) / f.u, box.w / W / f.u])
      canvas.width = wide; canvas.height = rows * c; canvas.style.cssText = `left:${box.x}px;top:${box.y}px;width:${box.w}px;height:${rows * c / D}px;transform-origin:${box.w * JOIN[0]}px ${box.h * JOIN[1]}px`; const a = layer.parentElement.getBoundingClientRect(), b = words.getBoundingClientRect(); touch.style.cssText = `left:${box.x + a.left - b.left}px;top:${box.y + a.top - b.top}px;width:${box.w}px;height:${box.h + (f.phone ? 32 : 40)}px`
      const mine = name; Promise.all([picture(mine), outline, before, before.then((m) => m.necks(f.phone))]).then(([im, line, { SPINE, HAND: hand }, [upper, back]]) => {
        if (mine !== name || turn !== sized) return; tissue.width = wide; tissue.height = high; scan = im; tissue.getContext("2d").drawImage(im, 0, 0, wide, high); HAND = hand
        const fill = (set, m, like) => { // m: how many times finer than the window
          const own = m > 1 ? Object.assign(document.createElement("canvas"), { width: wide * m, height: high * m }) : tissue; if (m > 1) { const T = own.getContext("2d"); T.imageSmoothingQuality = "high"; T.drawImage(im, 0, 0, own.width, own.height); set.canvas.width = own.width; set.canvas.height = own.height; set.canvas.style.cssText = canvas.style.cssText }
          const one = D * m, w = network({ outline: line, wide: wide * m, high: high * m, tissue: own, one, stem: false, tile: like && like.web.tile * m }), n = column({ web: w, tissue: own, wide: wide * m, cell: like ? like.neck.cell * m : round(max(3.5, (f.phone ? 8 : 12) * f.u) * D), neck: upper, back, spine: SPINE, like: like?.neck })
          set.under.width = n.width; set.under.height = n.height; set.under.style.cssText = `left:${box.x + n.x / one}px;top:${box.y + n.y / one}px;width:${n.width / one}px;height:${n.height / one}px;transform-origin:${box.w * JOIN[0] - n.x / one}px ${box.h * JOIN[1] - n.y / one}px`; return Object.assign(set, { web: w, neck: n, one, own, sizes: [set.canvas, set.under, own].map((c) => [c, c.width, c.height]), drawn: "", hung: "" })
        }
        const near = f.phone ? min(4, round(SPINE.near * f.u / box.w), Math.floor(im.naturalWidth / wide)) : 1; rest = fill(first, 1); web = rest.web
        if (near > 1) { second ??= make(layer.insertBefore(Object.assign(document.createElement("canvas"), { ariaHidden: "true" }), under), layer.appendChild(Object.assign(document.createElement("canvas"), { ariaHidden: "true" }))); fine = fill(second, near, rest) } else { fine = null; if (second) { for (const c of [second.canvas, second.under]) c.width = c.height = 0; second.sizes = null } }
        if (!kept) papers(false)
        const { tile: c, columns, rows } = web; Object.assign(brain, { c, columns, rows, value: web.light, leaves: Array.from({ length: columns * rows }, (_, i) => web.leaves(i % columns, (i / columns) | 0)) }); if (now) show(now)
      })
    }
    /** the border at p; gone: how much of the way to Projects is done: first the tissue goes, tile by tile, then the network, layer by layer, and the names are written behind them */
    /** false: all papers of this screen give their memory away; true: they are there again, before the screen is seen */
    function papers(on) {
      for (const s of [first, second]) if (s?.sizes) { for (const [c, w, h] of s.sizes) { c.width = on ? w : 0; c.height = on ? h : 0 } s.drawn = s.hung = ""; if (on) { const T = s.own.getContext("2d"); if (s !== first) T.imageSmoothingQuality = "high"; T.drawImage(scan, 0, 0, s.own.width, s.own.height) } s.neck.keep(on) /* its stem comes from the tissue */ }
    }
    function draw(set, p, gone) { if (!set) return; const key = `${p.toFixed(5)} ${gone.toFixed(4)} ${hold > 0}`; if (key === set.drawn && !waves) return; set.drawn = waves ? "" : key; set.web.draw(set.C, { p, gone, one: set.one }); if (hold && !p && set === first) { const { stem: [a, b], stairs, foot: z, tile: g } = web, x = a * g, y = (z - max(...stairs) - 1) * g, w = (b - a + 1) * g, h = tissue.height - y; set.C.drawImage(tissue, x, y, w, h, x, y, w, h) } /* under the neck that goes: the stem of the cut */ }
    /** the neck: whole down to the edge of the window; upright it ends above the text and above the first bone (a small one already under the stem: the button of the slider would hide the rest), in cells, and draws back to there while the text comes */
    function hang(set, p, gone, eye, near) {
      if (!set) return; const { neck, one } = set; let low, melt = 0
      if (F.phone) { const bone = box.y + (neck.y + neck.bone) / one - 2 * F.u, tight = F.w <= 360 || F.h <= 640 || bone < box.y + box.h + 20 + 70 * F.u, last = tight ? box.y + box.h + 5 : min(foot, bone), end = eye ? mix(F.h + 56 * F.u, last, soft(HAND + 0.03, 0.87, near)) : last, J = box.y + box.h * JOIN[1], s = eye?.size ?? 1, t = eye ? (eye.at[1] - stem.phone[1]) * F.u : 0; low = min(neck.height, ((end - t - J) / s + J - box.y) * one - neck.y); melt = (tight ? 14 : 36 * F.u) * one / s } else if (!eye) low = min(neck.height, (F.h - box.y) * one - neck.y + neck.cell) // nothing below the window is drawn
      if (hold) { melt = 90 * F.u * one; low = mix(min(low ?? neck.height, (F.h - box.y) * one - neck.y) + melt, 0, soft(0.4, 1, hold)) }
      const key = `${p.toFixed(5)} ${gone.toFixed(4)} ${low?.toFixed(1)}`; if (key === set.hung) return; set.hung = key; neck.draw(set.U, { p, gone, low, melt, one })
    }
    function show(m) {
      now = m; if (!kept) return; const { near, time, other } = m, on = other === "projects", from = other === "infrastructure", T = soft(0, 1, time / LENGTH) * (from ? soft(0.8, 0.99, near) : 1) // it comes whole, and only then half of it comes apart
      const p = (1 - soft(0, 0.55, hold)) * mix(0, clamp(at + (calm() || clock >= SWEEP ? 0 : idle * 0.17 * sin(clock / SWEEP * 6.2832) * soft(0, 0.5, clock)) * clamp(min(at, 1 - at) * 8)), T), gone = on ? 1 - near : 0
      const end = stem[F.phone ? "phone" : "desk"], eye = from && climbed(near, F.phone, end); const move = eye ? `translate3d(${(eye.at[0] - end[0]) * F.u}px, ${(eye.at[1] - end[1]) * F.u}px, 0) scale(${eye.size})` : "", set = eye && fine ? fine : rest; for (const o of [first, second]) if (o) for (const c of [o.canvas, o.under]) { c.style.transform = move; c.style.visibility = o === set || (!set && o === first) ? "" : "hidden" } words?.style.setProperty("--in", from ? soft(0.84, 0.97, near) : on ? soft(0.86, 0.97, near) : 1);
      draw(set, p, gone); hang(set, p, gone, eye, near); touch.style.pointerEvents = other ? "none" : ""; sides.forEach((e, i) => (e.style.opacity = 0.45 + 0.55 * soft(0, 0.4, i ? p : 1 - p)))
      touch.style.setProperty("--at", `${(0.06 + 0.88 * (1 - p)) * 100}%`); const v = String(round((1 - at) * 100)); const said = touch.dataset.value.replace("{a}", v).replace("{b}", 100 - v); if (touch.getAttribute("aria-valuetext") !== said) { touch.setAttribute("aria-valuenow", v); touch.setAttribute("aria-valuetext", said) } if (!other) go()
    }
    // the visitor's own movement and the drift: only while this screen is at rest and seen
    front.at = () => { if (!now || now.other || !web || !box || layer.style.visibility === "hidden") return null; const r = canvas.getBoundingClientRect(), f = r.width / W; return { x: r.left + W / 2 * f, y: r.top + H / 2 * f, k: 10.009 * f, roll: -0.1363 } }; front.image = () => pictures[name]; front.go = (v) => { hold = v; if (now) show(now) }
    const rests = () => hold < 1 && now && !now.other && layer.style.visibility !== "hidden", go = (woken) => {
      if (run) return; if (at === to && !woken && (calm() || (clock >= SWEEP && !waves))) { if (!calm()) nap ||= setTimeout(() => { nap = 0; if (rests()) { since = PAUSE + 1; go(true) } }, PAUSE * 1000); return } // nothing moves: nothing is drawn, until the next signal
      then = performance.now(); run = requestAnimationFrame(tick)
    }; let nap = 0
    function tick(t) {
      run = 0; if (!rests()) return; const dt = min(0.05, max(0, (t - then) / 1000)); then = t; if (now.time >= LENGTH) clock += dt; idle = clamp(idle + (over ? -dt : dt) / 1.5); at = calm() || Math.abs(to - at) < 0.0005 ? to : at + (to - at) * (1 - Math.exp(-dt / 0.11)); // a signal: from time to time through the whole network, and from where the visitor moves the border
      const moves = over && (Math.abs(to - at) > 0.012 || (high !== null && Math.abs(high - (last ?? 9)) > 0.05)); since += dt; if (!calm() && clock > 0.2 && (since > PAUSE || (moves && since > SOON))) { web?.send(at, moves && high !== null ? high : undefined); since = 0; last = high } waves = !!web?.tick(dt); show(now)
    }
    const aim = (e) => { to = clamp(((e.clientX - touch.getBoundingClientRect().left) / box.w - 0.06) / 0.88); to = 1 - to; high = (e.clientY - touch.getBoundingClientRect().top) / box.h; go() } // where the finger is, there is the border: right of it the network
    let start = null // a finger moves the border only sideways; up and down it moves the page
    touch.addEventListener("pointerdown", (e) => (start = e.pointerType === "mouse" ? null : [e.clientX, e.clientY]))
    touch.addEventListener("pointermove", (e) => { if (start) { const dx = Math.abs(e.clientX - start[0]); if (dx < 8 || dx < 1.5 * Math.abs(e.clientY - start[1])) return; start = null } over = true; aim(e) }); touch.addEventListener("click", aim); for (const n of ["pointerleave", "pointercancel", "pointerup"]) touch.addEventListener(n, (e) => { if (n !== "pointerup" || e.pointerType !== "mouse") over = false })
    touch.addEventListener("focus", () => (over = true)); touch.addEventListener("blur", () => (over = false))
    touch.addEventListener("keydown", (e) => { const d = { ArrowLeft: 0.06, ArrowRight: -0.06, Home: 2, End: -2 }[e.key]; if (!d || e.ctrlKey || e.metaKey || e.altKey) return; e.preventDefault(); high = null; since = max(since, SOON); to = clamp(to + d); go() }) // left and right move the border itself, so to the left there is more network
    return { size, show, slow: true, keep(on) { kept = on; papers(on) } }
  },
}
