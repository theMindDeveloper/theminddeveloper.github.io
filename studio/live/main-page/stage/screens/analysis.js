// Requirements. The camera turns behind the brain and goes closer to the wireframe, to its button. There two things are wrong: a box covers the button, and after a press nothing happens.
// Looking closely: two frames close in the scan itself, and what lies in them is read as square cells. The same two frames then go on and close round the two faults; beside each stands the requirement that one can check.
import { paper, strokes, pen } from "./draw.js"
import { soft, clamp } from "../stage.js"
import { cells } from "../cells.js"
import { low } from "../low.js"
import { under, along, edges } from "../under.js"
import { SKETCH, wireframe } from "./concept.js"
const READ = [0, 0.26], GO = [0.04, 0.42], LONG = 0.5, HERE = [0.7, 0.95] // seconds: the tissue in the frames becomes cells while the frames go on to the sketch, one movement. HERE: share of the way at which the drawings and the cards stand, before the brain has quite arrived
/** the two rows: the close-up [x, y, w, h], k: its scale (240 x 190), and the card beside it. System design begins with the cards */
export const ROWS = {
  desk: { k: 0.9, shot: [[848, 432, 224, 192], [848, 636, 224, 192]], card: [[1084, 432, 316, 192], [1084, 636, 316, 192]] },
  phone: { k: 0.46, shot: [[20, 352, 112, 96], [20, 462, 112, 96]], card: [[140, 352, 230, 96], [140, 462, 230, 96]] } }
/** the same for one window: on a low phone the row reaches from edge to edge of the text, so the cards have more room for their words */
export const rows = (f) => { if (!f.phone) return ROWS.desk; const [a, b] = edges(f), { k, shot, card } = ROWS.phone; return { k, shot: shot.map(([, ...o]) => [a, ...o]), card: card.map(([, y, , h]) => [a + 120, y, b - a - 120, h]) } }
const BUTTON = [[24, 106], [24, 92]] // where the button lies in each close-up; in the wireframe it stands at 31, 318
/** the two places in the scan [x, y, columns, rows] and the size of a cell: the cortex, and the cerebellum, which keeps time */
const FIELD = { desk: { size: 8, at: [[549, 180, 24, 20], [173, 580, 24, 20]] }, phone: { size: 5, at: [[229, 106, 16, 13], [63, 246, 16, 13]] } }
/** the brain on a phone. System design begins with it */
const PHONE = { x: 168, y: 196, k: 0.25 }
export const BRAIN = { view: "behind", x: 421.5, y: 462.8, k: 0.5975, light: false, get phone() { return under(PHONE, 568, 573) } }, MIDDLE = [608, 584], { min, max } = Math, luck = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7 + 9) * 43758.5453; return s - Math.floor(s) } // MIDDLE: the pixel of behind.webp (1217 x 1175) that lies at x, y; the picture for phones shows the same, smaller
export default {
  brain: BRAIN,
  length: LONG,
  async load({ layer, words }) {
    layer.insertAdjacentHTML("beforeend", `<style>
      [data-layer=analysis] i { position: absolute; left: 0; top: 0; background: #191919; border-radius: calc(6 * var(--u)); transform-origin: 0 0; }
      .words[data-screen=analysis] .needs { position: absolute; left: 0; top: 0; margin: 0; padding: 0; list-style: none; font-size: max(16px, 20 * var(--u)); line-height: 1.4; font-weight: 500; }
      .words[data-screen=analysis] .needs li { position: absolute; box-sizing: border-box; padding: calc(24 * var(--u)) calc(56 * var(--u)) 0 calc(24 * var(--u)); text-wrap: pretty; } .words[data-screen=analysis] .needs b { display: block; margin-bottom: calc(12 * var(--u)); color: #a8a8a8; font-size: max(14px, 16 * var(--u)); font-weight: 400; }
      .words[data-screen=analysis] .needs li::after { content: ""; position: absolute; right: calc(24 * var(--u)); top: calc(27 * var(--u)); width: calc(16 * var(--u)); height: calc(16 * var(--u)); box-sizing: border-box; border: calc(1.5 * var(--u)) solid #a8a8a8; }
      @media (max-aspect-ratio: 1/1), (max-width: 480px) { .words[data-screen=analysis] .needs { font-size: max(14px, 15 * var(--u)); line-height: 1.33; letter-spacing: -.03em; } .words[data-screen=analysis] .needs li { padding: calc(12 * var(--u)) 8px 0 calc(10 * var(--u)); text-wrap: balance; } .words[data-screen=analysis] .needs b { margin-bottom: calc(4 * var(--u)); font-size: max(14px, 14 * var(--u)); } .words[data-screen=analysis] .needs li::after { right: calc(14 * var(--u)); top: calc(15 * var(--u)); width: calc(12 * var(--u)); height: calc(12 * var(--u)); } }
    </style><i></i><i></i>`)
    const cards = [...layer.querySelectorAll("i")], needs = [...words.querySelectorAll(".needs li")], page = paper(layer), S = await strokes(), scan = new Image(); scan.src = Math.min(screen.width, screen.height) <= 480 ? "/assets/stage/behind-phone.webp" : "/assets/stage/behind.webp"; await scan.decode(); let F, R, K, was, fields = []
    /** a selection frame: four handles, and the lines that close between them */
    const frame = (C, [x, y, w, h], g, alpha) => { if (g <= 0 || alpha <= 0) return; const t = F.phone ? 1.2 : 1.5, q = K.h; C.globalAlpha = alpha; C.fillStyle = "#efefef"; C.fillRect(x, y - t / 2, w * g, t); C.fillRect(x + w * (1 - g), y + h - t / 2, w * g, t); C.fillRect(x - t / 2, y + h * (1 - g), t, h * g); C.fillRect(x + w - t / 2, y, t, h * g); for (const [a, b] of [[x, y], [x + w, y], [x + w, y + h], [x, y + h]]) C.fillRect(a - q / 2, b - q / 2, q, q); C.globalAlpha = 1 }
    return {
      keep: page.keep,
      size(f) {
        F = f; page.size(f); const d = f.phone ? "phone" : "desk"; R = rows(f); was = SKETCH[d]; K = f.phone ? { h: 6, wide: 0.75 } : { h: 9, wide: 1 }
        // the two places, read once as cells in whole pixels of the window
        const px = f.u * f.dpr, b = f.phone ? BRAIN.phone : BRAIN, grow = f.phone ? b.k / PHONE.k : 1, on = f.phone ? along(PHONE, b) : (p) => p, size = FIELD[d].size * grow, at = FIELD[d].at.map(([x, y, n, m]) => [...on([x, y]), n, m]), c = Math.max(4, Math.round(size * px)), k = b.k * px
        fields = low.on ? [] : at.map(([x, y, n, m]) => {
          const X = Math.round((f.left + x * f.u) * f.dpr), Y = Math.round((f.top + y * f.u) * f.dpr), w = n * c, h = m * c, a = Object.assign(document.createElement("canvas"), { width: w, height: h }), signs = Object.assign(document.createElement("canvas"), { width: w, height: h })
          a.getContext("2d").drawImage(scan, (f.left + b.x * f.u) * f.dpr - MIDDLE[0] * k - X, (f.top + b.y * f.u) * f.dpr - MIDDLE[1] * k - Y, 1217 * k, 1175 * k); const g = cells(a, { width: w, height: h, size: c }), near = (x, y) => { let v = 0, l = 0; for (let j = max(0, y - 2); j <= min(m - 1, y + 2); j++) for (let i = max(0, x - 2); i <= min(n - 1, x + 2); i++) { v += g.value(i, j); l++ } return v / l }; a.width = a.height = 0
          cells(null, { size: c, columns: n, values: Array.from({ length: n * m }, (_, i) => { const x = i % n, y = (i / n) | 0, v = g.value(x, y); return v < 0.06 ? 0 : max(0.09, v + 0.9 * (v - near(x, y))) }) }).draw(signs.getContext("2d")) // looked at closely: every fold a little clearer against its surroundings
          const s = signs.getContext("2d"); s.globalCompositeOperation = "multiply"; s.fillStyle = "#b4b4b4"; s.fillRect(0, 0, w, h) // no brighter than the tissue round them: the frames and the cards lead
          return { X, Y, n, m, c, signs, box: [(X / f.dpr - f.left) / f.u, (Y / f.dpr - f.top) / f.u, w / px, h / px] }
        })
        const q = words.getBoundingClientRect(), o = layer.parentElement.getBoundingClientRect() // the words lie where the cards lie; both hang on the same units
        R.card.forEach(([x, y, w, h], i) => { cards[i].style.width = w * f.u + "px"; cards[i].style.height = h * f.u + "px"; cards[i].dataset.at = `translate(${f.left + x * f.u}px,${f.top + y * f.u}px)`; Object.assign(needs[i].style, { left: f.left + x * f.u - (q.left - o.left) + "px", top: f.top + y * f.u - (q.top - o.top) + "px", width: w * f.u + "px", height: h * f.u + "px" }) })
      },
      show({ near, time: t_, other, otherTime }) {
        const C = page.clear(), before = other === "concept", come = before ? near : 1, later = other && !before, time = before ? t_ * soft(0.6, 0.96, near) : t_ // going back, all of this closes again before the brain has turned
        const here = before ? soft(...HERE, near) : 1; cards.forEach((c, i) => { const g = later ? 0 : here; c.style.transform = c.dataset.at; c.style.opacity = g; c.style.visibility = g ? "" : "hidden"; needs[i].style.opacity = before ? here : 1 }) // on the way to System design the cards belong to that screen
        const alpha = later ? 1 - soft(0.02, 0.3, 1 - near) : 1; if (alpha <= 0) return // the drawings are gone before the cards move
        // the wireframe comes closer and goes; its button stays, and there are two of it now: one for each fault
        const z = was.k * (R.k / was.k) ** soft(0, 1, come), rest = 1 - soft(0.02, 0.26, come); if (before && rest > 0) wireframe(C, S, otherTime, { only: ["frame", "text", "picture"], x: was.x, y: was.y, k: was.k, wide: was.wide, alpha: rest })
        R.shot.forEach(([x, y], i) => {
          const e = soft(0.05 + i * 0.1, 0.8 + i * 0.1, come), to = [x + (BUTTON[i][0] - 31) * R.k + (F.phone ? 0 : 8), y + (BUTTON[i][1] - 318) * R.k + (F.phone ? 4 : 8)], X = was.x + (to[0] - was.x) * e, Y = was.y + (to[1] - was.y) * e
          pen(C, S.button, { x: X, y: Y, k: was.k + (R.k - was.k) * e, wide: was.wide + (K.wide - was.wide) * e, alpha, })
          const ox = x + (F.phone ? 0 : 8), oy = y + (F.phone ? 4 : 8), k = R.k
          if (i === 0) { const c = before ? soft(0.55, 0.98, come) : 1; if (c > 0) { const dx = 46 * (1 - c), dy = -30 * (1 - c); C.globalAlpha = Math.min(1, c * 3) * alpha; C.fillStyle = "#000"; C.fillRect(ox + 70 * k + dx, oy + 34 * k + dy, 146 * k, 112 * k); pen(C, S.cover, { x: ox + dx, y: oy + dy, k, wide: K.wide, alpha: Math.min(1, c * 3) * alpha }) } pen(C, S.hidden, { x: ox, y: oy, k, wide: K.wide, grey: 140, alpha: alpha * here }) }
          else { pen(C, S.pointer, { x: ox + 132 * k, y: oy + 122 * k + 14 * k * (1 - here), k, wide: K.wide, alpha: alpha * here }); pen(C, S.wait, { x: ox, y: oy, k, wide: K.wide, grey: 168, alpha: alpha * here }) }
        })
        // the frames. In the scan they close round a place, there the tissue becomes cells, one by one; then the same frames go on and lie round the faults
        const read = (time - READ[0]) / (READ[1] - READ[0]) * (later ? 1 - soft(0, 0.2, 1 - near) : 1); C.globalAlpha = 1
        fields.forEach(({ X, Y, n, m, c, signs, box }, i) => {
          const v = clamp(read * 1.2 - i * 0.2); C.save(); C.setTransform(1, 0, 0, 1, 0, 0); if (v >= 1) C.drawImage(signs, X, Y); else if (v > 0) for (let y = 0; y < m; y++) for (let x = 0; x < n; x++) if (luck(x + i * 50, y) < v) C.drawImage(signs, x * c, y * c, c, c, X + x * c, Y + y * c, c, c); C.restore()
          frame(C, box, soft(i * 0.04, 0.2 + i * 0.04, time), later ? 1 - soft(0, 0.2, 1 - near) : 1)
        })
        R.shot.forEach((r, i) => { const g = soft(GO[0] + i * 0.06, GO[1] + i * 0.06, time), a = fields[i]?.box; /* first down, then to the side: below the words */ if (g > 0) frame(C, a ? a.map((v, j) => v + (r[j] - v) * (j === 1 ? 1 - (1 - g) ** 2.6 : g)) : r, a ? 1 : g, alpha) })
      },
    }
  },
}
