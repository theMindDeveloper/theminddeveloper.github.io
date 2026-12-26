// Engineering. The three classes of System design go on in their order and become the three increments: a button, then text, then the picture, each on the same scale with one part more.
// The brain stands above them in the same three versions: coarse cells, finer cells, tissue. One movement from left to right brings all of it.
import { soft, clamp } from "../stage.js"
import { cells as read } from "../cells.js"
import { low } from "../low.js"
import { under } from "../under.js"
import { moves, boxes, LANDED } from "./design.js"
import { screen, piece, BUTTON, BUTTON_PHONE, COARSE } from "./plain-screen.js"
/** the last increment: its corner on the stage and its scale (712 x 496, phone 350 x 270). Product begins exactly here */
export const WINDOW = { desk: { x: 968, y: 527, k: 0.6067 }, phone: { x: 195, y: 385, k: 0.5 } }
const ONE = [0, 0.24], TWO = [0.04, 0.27], THREE = [0.23, 0.46], CHECK = 0.38, LONG = 0.5 // seconds: the first part of the brain becomes coarse cells; the second increment grows and its part becomes finer cells; the third grows, above it stays the tissue; the requirements are checked
const SIZE = { desk: [28, 10], phone: [16, 6] }, PIXEL = [634, 833], luck = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7 + 5) * 43758.5453; return s - Math.floor(s) } // the two sizes of a cell; the pixel of above.webp that lies at x, y
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t)
/** the three increments [x, y, w, h], the button in each, and the text in the second */
function plan({ phone, u, dpr }) {
  const px = u * dpr
    , { x, y, k } = phone ? WINDOW.phone : WINDOW.desk, b = phone ? BUTTON_PHONE : BUTTON, m = b.x, all = phone ? [350, 270] : [712, 496], low = phone ? 121 : 196, air = phone ? 26 : 40, gap = phone ? 7 : 8, base = y + all[1] * k, h2 = (low + air + b.h + m) * k, h1 = (b.h + 2 * m) * k
  const [c1, c2] = SIZE[phone ? "phone" : "desk"].map((c) => Math.max(4, Math.round(c * px))), whole = (w, c) => (Math.round((w * k * px) / c) * c) / px, w2 = whole(phone ? b.w + 2 * m : 256 + 2 * m, c2), w1 = whole(b.w + 2 * m, c1) // both are as wide as whole cells of their version
  const two = [x - gap - w2, base - h2, w2, h2], one = [two[0] - gap - w1, base - h1, w1, h1], key = (r, Y) => [r[0] + m * k, r[1] + Y * k, b.w * k, b.h * k]
  return { k, all, b, gap, base, c1, c2, rects: [one, two, [x, y, all[0] * k, all[1] * k]], keys: [key(one, m), key(two, low + air), key([x, y], b.y)] }
}
const BRAIN = { view: "above", x: 934, y: 452, k: 0.56, light: false, get phone() { return under({ x: 195, y: 234, k: 0.2142 }, 618, 619) } } // on a phone it is as wide as the three increments together, so it keeps their margin
const LOW = { x: 187, y: 385, k: 0.22 } // a phone held sideways: the stage has no room for its brain, so the versions stand on the steps by themselves, tissue included
export default {
  brain: BRAIN,
  length: LONG,
  async load({ layer, words }) {
    layer.insertAdjacentHTML("beforeend", `<style>
      [data-layer=engineering] :is(i, svg) { position: absolute; left: 0; top: 0; transform-origin: 0 0; } [data-layer=engineering] i { background: #191919; border-radius: calc(6 * var(--u)); } [data-layer=engineering] svg { overflow: visible; }
      ${boxes.style("engineering")}
      [data-layer=engineering] .versions { position: absolute; } @media (min-aspect-ratio: 1/1) and (min-width: 481px) { .words[data-screen=engineering] { left: calc(var(--left) + 40 * var(--u)); width: calc(500 * var(--u)); } .words[data-screen=engineering] .text { max-width: calc(440 * var(--u)); } }
      .words .met { position: absolute; left: 0; top: calc((684 + var(--up)) * var(--u)); display: flex; gap: calc(32 * var(--u)); margin: 0; padding: 0; list-style: none; font-size: max(14px, 16 * var(--u)); line-height: calc(24 * var(--u)); font-weight: 500; white-space: nowrap; }
      .words .met li { position: relative; padding-left: calc(28 * var(--u)); } .words .met li::before { content: ""; position: absolute; left: 0; top: calc(4 * var(--u)); box-sizing: border-box; width: calc(16 * var(--u)); height: calc(16 * var(--u)); border: calc(1.5 * var(--u)) solid #a8a8a8; }
      .words .met li.open::after { display: none; } /* not measured, so no tick: it goes into the next iteration */
      .words .met li::after { content: ""; position: absolute; left: 0; top: calc(4 * var(--u)); width: calc(16 * var(--u)); height: calc(16 * var(--u)); background: #efefef url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath d='M1.993,13.207 9,20.214 22.007,7.207 20.593,5.793 9,17.386 3.407,11.793Z'/%3E%3C/svg%3E") center / 88% no-repeat; opacity: var(--tick, 1); }
      @media (max-aspect-ratio: 1/1), (max-width: 480px) { .words .met { left: 0; top: calc(-42 * var(--u)); gap: 12px; font-size: 14px; line-height: calc(20 * var(--u)); } .words .met li { padding-left: calc(20 * var(--u)); } .words .met li:is(*, *)::before, .words .met li:is(*, *)::after { top: calc(4 * var(--u)); width: calc(12 * var(--u)); height: calc(12 * var(--u)); } }
          @media (min-aspect-ratio: 1/1) and (min-width: 481px) and (max-height: 480px) { .stage .words[data-screen=engineering] .met { left: calc(var(--pl) + 20 * var(--pu)); top: calc(var(--pt) + 533 * var(--pu)); display: flex; gap: calc(14 * var(--pu)); } }
    </style><canvas class="versions" aria-hidden="true"></canvas><i class="three"></i><svg class="text"></svg><svg class="picture"></svg><svg class="key"></svg><i class="two"></i><svg class="text"></svg><svg class="key"></svg><i class="one"></i><svg class="key"></svg>${boxes.html}`)
    for (const e of layer.querySelectorAll("svg")) e.setAttribute("aria-hidden", "true")
    const [three, two, one_] = layer.querySelectorAll("i"), classes = [...layer.querySelectorAll(".class")], [text3, text2] = layer.querySelectorAll(".text"), [key3, key2, key1] = layer.querySelectorAll(".key"), picture = layer.querySelector(".picture"), met = words.querySelectorAll(".met li"), canvas = layer.querySelector(".versions"), V = canvas.getContext("2d"), scan = new Image(); scan.src = Math.min(globalThis.screen.width, globalThis.screen.height) <= 480 ? "/assets/stage/above-phone.webp" : "/assets/stage/above.webp"; await scan.decode(); let F, D, M, Q, span = 0, tissue, Z = null, seen = "", kept = false, known = {} // known: what was read in the scan, for this size of the window
    const sheet = (w, h) => Object.assign(document.createElement("canvas"), { width: w, height: h })
    /** the brain once in coarse and once in finer cells, in whole pixels of the window; the coarse grid ends where the first increment ends and begins, the finer one where the second begins */
    function versions() {
      if (!kept) return; seen = ""; canvas.width = canvas.height = 1; const { rects: [one, two, three], c1, c2, gap, base } = Q, px = F.u * F.dpr, X = (x) => Math.round((F.left + x * F.u) * F.dpr), Y = (y) => Math.round((F.top + y * F.u) * F.dpr), b = low.on ? LOW : F.phone ? BRAIN.phone : BRAIN, k = b.k * px, bx = (F.left + b.x * F.u) * F.dpr, by = (F.top + b.y * F.u) * F.dpr
      const x1 = X(one[0] + one[2]), x2 = X(two[0]), x3 = X(three[0]), y1 = Y(one[1] - gap), y2 = Y(two[1] - gap), y3 = Y(three[1] - gap), left = x1 - Math.ceil((x1 - Math.max(0, bx - PIXEL[1] * k)) / c1) * c1, top = y1 - Math.ceil((y1 - by + PIXEL[0] * k) / c1) * c1, w = Math.ceil(bx + PIXEL[1] * k) - left, h = Y(base) - top
      const all = known.fine && !low.on ? null : sheet(w, h), g = all?.getContext("2d"); g?.setTransform(0, k, -k, 0, bx + PIXEL[1] * k - left, by - PIXEL[0] * k - top); g?.drawImage(scan, 0, 0, 1270, 1666)
      const signs = (name, c, ox, oy) => { const s = sheet(w - ox, h - oy), t = s.getContext("2d"); t.fillRect(0, 0, s.width, s.height); if (!known[name]) { const a = sheet(w - ox, h - oy); a.getContext("2d").drawImage(all, -ox, -oy); known[name] = read(a, { width: a.width, height: a.height, size: c }); a.width = a.height = 0 } const r = known[name]; r.draw(t); return { s, ox, oy, c, n: r.columns, m: r.rows } }
      const o2 = y2 - top - Math.ceil((y2 - top) / c2) * c2 + c2; Z = { w, h, x1: x1 - left, x2: x2 - left, x3: x3 - left, y3: y3 - top, steps: low.on && [[0, x1 - left, y1 - top], [x2 - left, x3 - Math.round(gap * px) - left, y2 - top], [x3 - left, Math.min(w, X(three[0] + three[2]) - left), y3 - top]], all, coarse: signs("coarse", c1, 0, 0), fine: signs("fine", c2, x2 - left, o2) }; if (all && !low.on) { all.width = all.height = 0; Z.all = null }
      Z.coarse.s.getContext("2d").fillRect(0, y1 - top, w, h); Z.coarse.n = Math.round((x1 - left) / c1); Z.fine.s.getContext("2d").fillRect(0, y2 - top - o2, w, h); Z.fine.n = Math.round((two[2] * px) / c2) // under each part, beside the increments, it is black
      span = (left + w) / F.dpr; canvas.width = w; canvas.height = h; canvas.style.cssText = `left:${left / F.dpr}px;top:${top / F.dpr}px;width:${w / F.dpr}px;height:${h / F.dpr}px`
    }
    /** one, two, three: how far each version has come, 0 to 1; there: how much of it all is there (going back, the tissue returns). Cells are there or not, never a part of one */
    function draw(one, two, three, there) {
      if (!Z) return; const now = [one, two, three, there].map((v) => Math.floor(v * 60)).join(); if (now === seen) return; seen = now; const { w, h, x1, x2, x3, y3, coarse, fine, steps, all } = Z, gap = x2 - x1; V.clearRect(0, 0, w, h); if (steps) for (const [a, b, y] of steps) V.drawImage(all, a, 0, b - a, y, a, 0, b - a, y); if (there <= 0) return
      for (const [{ s, ox, oy, c, n, m }, v] of [[coarse, one], [fine, two]]) if (v * there >= 1) V.drawImage(s, 0, 0, n * c, s.height, ox, oy, n * c, s.height); else if (v > 0) for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) if (luck(i, j) < v * there) V.drawImage(s, i * c, j * c, c, c, ox + i * c, oy + j * c, c, c)
      V.fillStyle = "#000"; if (there >= 1) { V.fillRect(x1, 0, gap, h * two); V.fillRect(x3 - gap, 0, gap, h * three); if (three > 0) V.fillRect(x3, y3, w - x3, h - y3) } // the cuts between the versions
    }
    const put = (e, [x, y, w, h], size = true) => { e.style.transform = `translate(${F.left + x * F.u}px,${F.top + y * F.u}px)`; if (size) { e.style.width = w * F.u + "px"; e.style.height = h * F.u + "px" } }, see = (e, v) => (e.style.visibility = v ? "" : "hidden")
    return {
      slow: true, keep(on) { kept = on; if (on) { if (F) versions(); return } for (const c of [canvas, Z?.all, Z?.coarse.s, Z?.fine.s]) if (c) c.width = c.height = 0; Z = null },
      size(f) {
        F = f; known = {}; const was = kept; kept = true; M = moves(f); D = M.P; Q = plan(f); versions(); if (!was) this.keep(false); /* read now, drawn when it is needed */ const { k, all, b, rects } = Q, s = screen(f.phone, null, COARSE), whole = [0, 0, all[0] * k, all[1] * k]
        for (const e of [text3, text2, picture]) { e.setAttribute("viewBox", `0 0 ${all[0]} ${all[1]}`); put(e, whole) } text3.innerHTML = text2.innerHTML = s.text; picture.innerHTML = s.picture; for (const e of [key1, key2, key3]) { e.setAttribute("viewBox", `0 0 ${b.w} ${b.h}`); e.innerHTML = piece(b) }
        boxes.fill(classes, f, tissue !== f.phone); tissue = f.phone
      },
      show({ near, time, other, otherTime }) {
        const from = other === "design", on = other === "product", { rects, keys } = Q, fade = on ? soft(0.62, 0.92, near) : 1, come = from ? soft(0.3, 0.46, near) : fade
        draw(...[ONE, TWO, THREE].map(([a, b]) => clamp((time - a) / (b - a))), from ? soft(0.86, 0.99, near) : 1); canvas.style.opacity = on ? 1 - soft(0, 0.55, 1 - near) : 1; canvas.style.clipPath = from && low.on ? `inset(0 ${Math.max(0, span - F.left - M.leave(near, time)[1] * F.u + 1)}px 0 0)` : "" // a phone held sideways: uncovered like the brain of the stage on other windows
        const left = (i) => { const o = M.pose(i, LANDED + otherTime); return [o.x, o.y, o.w, o.h] } // whoever goes on early: from wherever the piece is
        // the three class boxes go on to the increments, bright all the way: the rows go, the black ground becomes the panel, and the scan closes upwards like a blind over the button, the text and the picture. Nothing shines through
        const now = rects.map((r, i) => (from ? mix(left(i), r, soft(0.1 + i * 0.03, 0.84 + i * 0.05, near)) : r)), gone = from ? 1 - soft(0.38, 0.86, near) : 0
        ;[one_, two, three].forEach((e, i) => { put(e, now[i]); see(e, i < 2 || !on); e.style.opacity = i < 2 ? fade : 1 }); const at = (i) => [now[i][0] + (keys[i][0] - rects[i][0]), now[i][1] + now[i][3] - (rects[i][1] + rects[i][3] - keys[i][1]), keys[i][2], keys[i][3]]
        ;[key1, key2, key3].forEach((e, i) => { put(e, at(i)); see(e, i < 2 || !on); e.style.opacity = i < 2 || from ? come : 1 }); for (const [e, i] of [[text2, 1], [text3, 2], [picture, 2]]) { put(e, now[i], false); const [, , w, h] = now[i], [, , W, H] = rects[2]; e.style.clipPath = from ? `inset(0 ${(W - w) * F.u}px ${(H - h) * F.u}px 0)` : ""; see(e, i < 2 || !on); e.style.opacity = i < 2 || from ? come : 1 }
        classes.forEach((e, i) => { see(e, gone > 0); if (gone <= 0) return; put(e, now[i]); const s = now[i][2] / D.box[i][2], c = e.querySelector("canvas"); e.style.background = `rgb(0 0 0 / ${1 - soft(0.22, 0.42, near)})`; e.style.borderColor = `rgb(239 239 239 / ${1 - soft(0.55, 0.86, near)})`; c.style.width = now[i][2] * F.u + "px"; c.style.height = Math.min(D.head * s, now[i][3]) * gone * F.u + "px"; for (const o of e.querySelectorAll("b, span, u")) o.style.opacity = 1 - soft(0.1, 0.3, near) })
        met.forEach((e, i) => e.style.setProperty("--tick", soft(CHECK + i * 0.04, CHECK + 0.08 + i * 0.04, time)))
      },
    }
  },
}
