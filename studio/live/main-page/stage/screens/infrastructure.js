// Infrastructure. The spine carries the rack: vertebra by vertebra its tissue turns into square cells, read from the scan, and the cells close into machines, one per vertebra, at the same heights.
// Before it (Product): the frame flattens into one machine, its button comes along and falls apart into the lights of this machine's display, and the cells of its picture come loose and become the front between spine and rack. After it (Minds): first the rack goes back into the spine, then the camera climbs along the cord and comes closer, until the cord ends in the stem of the brain.
// The spine is seen from the front, like that brain: its left half stays tissue, its right half turns.
import { soft, clamp } from "../stage.js"
import { low as sideways } from "../low.js"
import { t } from "../words.js"
import { arrow, picked, PICTURE } from "./plain-screen.js"
const ARROW = new Path2D(arrow(0, 0, 20, "").match(/ d="([^"]+)/)[1]) // the one arrow of the page, 20 wide around 12, 12
import { plain } from "./product.js"
import { fronts, ROWS, HOME } from "./rack-draw.js"
// all in units of the stage. pitch: height of each row with the gap below it; cord: the middle of the spine; turn: between these two tissue becomes cells; still: from here on only the calm grey; in_: where the contents begin
const PLACE = {
  desk: { cell: 12, top: 132, gap: 12, pitch: [84, 96, 96, 96, 96, 108, 108], cord: 728, turn: [752, 836], still: 860, in_: 896, right: 1400, fade: 48 },
  phone: { cell: 8, top: 76, gap: 8, pitch: [56, 56, 56, 56, 56, 64, 64], cord: 92, turn: [112, 146], still: 162, in_: 176, right: 370, fade: 24 } }
// THE PICTURES OF THE SPINE AND THEIR MEASURES. All in pixels of the picture "body", counted from its upper left corner; the phone files show the same, only smaller. New pictures: change only this.
export const SPINE = {
  body: { desk: "spine-real-back", phone: "spine-real-back-phone", size: [1240, 3643], from: 0 }, // from: above this line the neck goes on
  more: [], // [from, to]: lines of the same picture to go on with below the body, if it is too short
  neck: { desk: "spine-real-neck", phone: "spine-real-neck-phone", size: [1240, 1292], lap: 60 }, // lies above the body, its left edge on that of the body, and laps over it by so many lines; transparent where nothing is, for its upper end lies over the brain
  over: null, // or { desk, phone, size, at }: a transparent piece above neck and brain that carries the cord into the stem; at: its upper left corner in the neck
  openings: [988, 1191, 1388, 1593, 1806, 2029, 2244, 2522], // the discs T5/6 to T12/L1; one machine lies between two of them. The cord ends at 2885, well below the last machine
  cord: 620, half: 320, // the middle of the cord; from there: where all is black
  bone: { from: 960, step: 40, inner: [64, 64, 62, 61, 61, 60, 59, 57, 58, 57, 56, 57, 57, 58, 57, 57, 59, 59, 60, 60, 56, 64, 60, 62, 63, 68, 68, 64, 65, 66, 67, 66, 67, 67, 69, 72, 71, 68, 68, 72, 69], outer: [132, 132, 135, 130, 132, 130, 131, 128, 127, 128, 130, 126, 130, 134, 129, 134, 136, 143, 143, 147, 149, 155, 152, 154, 151, 164, 172, 172, 171, 171, 182, 190, 195, 199, 189, 179, 185, 194, 198, 199, 197] }, // right of the cord, every so many lines beside the machines: from the middle to the inner and to the outer edge of bone or disc (places.json, "edges")
  join: [639, -5], // in the neck: the point that lies on JOIN of the brain (minds.js)
  brain: 1, // how large the brain is against the spine: 1, the true proportion
  near: 350, // on phones: how wide the brain comes in, in units; the stage is 390 wide
  words: t("A real human spine from anatomical sections, seen from the front and cut along the middle of the spinal cord. Its vertebrae turn into the machines of a rack: a switch, a firewall, three servers, storage and four small computers"), // for screen readers; the German sentence stands in studio/words/de.json under this one
}
const got = {}, picture = (one) => (got[one] ??= (async () => { const i = new Image(); i.src = new URL(`./${one}.webp`, import.meta.url); await i.decode(); return i })())
/** the pictures of neck and back, for the screen after this one too, which draws the neck under its brain */
export const necks = (phone) => Promise.all([SPINE.neck, SPINE.body].map((p) => picture(p[phone ? "phone" : "desk"])))
/** From this share of the way to Minds on that screen draws the spine, so it stays with the brain. Up to there this one; nothing dissolves in between */
export const HAND = 0.62
const DISCS = SPINE.openings, CORD = SPINE.cord, HALF = SPINE.half
const PANEL = 25, INK = "#efefef", LENGTH = 1.3, mix = (a, b, t) => a + (b - a) * t, grey = (v) => { const g = Math.round(v); return `rgb(${g} ${g} ${g})` }
const chance = (x, y) => { let n = Math.imul(Math.imul(x + 4096, 1597334677) ^ Math.imul(y + 4096, 3812015801), 1597334677); n ^= n >>> 15; return (Math.imul(n, 2246822519) >>> 8) / 16777216 }

/** The way to Minds. Spine and brain are one body and one camera looks at it: it climbs along the cord, past the neck, and moves back a little, so that the brain comes in large and settles. No fading, no jump.
 *  minds.js exports  stem = { desk: [x, y, k], phone: [x, y, k] }: where the join lies at rest, in units of the stage, and how large one pixel of the brain's picture is; there it draws its brain, opaque. This screen lies over it meanwhile: the upper end of the cord runs out into the stem.
 *  climbed(near, phone, stem) is the camera, near 0 to 1:  at: where the join is now, in units;  zoom: how large the spine is, 1 at rest;  size: how large the brain is, 1 at rest there. */
const scaleOf = (P) => P.pitch.reduce((a, b) => a + b) / (DISCS.at(-1) - DISCS[0])
const topOf = (phone) => { const P = PLACE[phone ? "phone" : "desk"], k = scaleOf(P); return [P.cord + (SPINE.join[0] - CORD) * k, P.top - P.gap / 2 - (DISCS[0] - SPINE.body.from + SPINE.neck.size[1] - (SPINE.neck.lap ?? 0) - SPINE.join[1]) * k] }
export const climbed = (near, phone, end) => {
  const a = topOf(phone), z = end[2] / (SPINE.brain * scaleOf(PLACE[phone ? "phone" : "desk"]))
  if (!phone) { const t = soft(0.03, 0.96, near), zoom = z ** soft(0.03, 0.62, near); return { at: [mix(a[0], end[0], t), mix(a[1], end[1], t)], zoom, size: zoom / z } }
  // upright the brain rests small, over its text. So it first comes in as wide as the window, and then moves back into its place; its upper edge stays where it is meanwhile
  const big = Math.max(1, SPINE.near / (end[2] * 1218)), high = 965 * end[2], back = soft(0.64, 0.95, near), size = (1 / z) ** (1 - soft(0.03, 0.5, near)) * big ** (soft(0.03, 0.5, near) - back)
  return { at: [mix(a[0], end[0], soft(0.03, 0.6, near)), mix(a[1], end[1] + high * (big - 1), soft(0.03, 0.74, near)) - high * (big - big ** (1 - back))], zoom: size * z, size }
}

export default {
  brain: null,
  length: LENGTH,
  async load({ layer, phone, calm }) {
    layer.innerHTML = `<style>
      [data-layer=infrastructure] { z-index: 1; } [data-layer=infrastructure] > svg { position: absolute; }
      .stage .words[data-screen=infrastructure] .ref + .ref { margin-block: 0; }
      @media (min-aspect-ratio: 1/1) and (min-width: 481px) { .words[data-screen=infrastructure] { left: calc(var(--left) + 40 * var(--u)); width: calc(448 * var(--u)); } }
      @media (max-aspect-ratio: 1/1), (max-width: 480px) { .words[data-screen=infrastructure] { top: auto; bottom: calc(24 * var(--u)); } .words[data-screen=infrastructure] .ref { font-size: max(14px, 14 * var(--u)); margin-block: calc(10 * var(--u)) 0; } }
    </style><canvas class="paper" role="img" aria-label="${SPINE.words}"></canvas><svg aria-hidden="true" class="text"></svg>`
    const canvas = layer.querySelector("canvas"), C = canvas.getContext("2d"), text = layer.querySelector(".text"), [scan, neck, over] = await Promise.all([SPINE.body, SPINE.neck, SPINE.over].map((p) => p && picture(p[phone() ? "phone" : "desk"])))
    let f, P, S, X, Y, Q, c, rows, from, block, lights = [], cells = [], outer = [], flights = [], spine, rack, last = null, life = 0, run = 0, then = 0, minds = null, key = "", words = null, kept = false, dress = null // dress: draws spine and rack again
    import("./minds.js").then((m) => (minds = typeof m.stem === "function" ? m.stem : m.stem ? (phone) => m.stem[phone ? "phone" : "desk"] : null), () => {})

    function size(field) {
      const same = [field.w, field.h, field.u, field.left, field.top, field.dpr, field.phone, field.phone && document.querySelector(".words[data-screen=infrastructure]")?.offsetTop].join(); if (same === key) return; key = same // the stage measures more than once while it loads; upright the words can also stand elsewhere after a change of language
      f = field; P = { ...PLACE[f.phone ? "phone" : "desk"] }; P.x = P.cord - HALF * scaleOf(P); S = f.u * f.dpr; const long = sideways.on ? 1.25 : 1; /* on a phone held sideways the stage moves this layer up on the way to Minds; without the longer canvas the spine would end above the edge of the window */ const paper = () => { canvas.width = Math.round(f.w * f.dpr); canvas.height = Math.round(f.h * long * f.dpr) }; canvas.style.height = `${100 * long}%`; X = (v) => Math.round(f.left * f.dpr + v * S); Y = (v) => Math.round(f.top * f.dpr + v * S); c = P.cell; Q = c * S
      let y = P.top; rows = P.pitch.map((p) => { const r = [y, y + p - P.gap]; y += p; return r }); const sum = P.pitch.reduce((a, b) => a + b), k = scaleOf(P), y0 = P.top - P.gap / 2
      // the scan, its discs brought to the gaps between the machines: [height in the scan, height on the stage]
      const { from: first, size: [, HIGH] } = SPINE.body, lay = [[first, y0 - (DISCS[0] - first) * k], ...DISCS.map((d, i) => [d, y0 + P.pitch.slice(0, i).reduce((a, b) => a + b, 0)]), [HIGH, y0 + sum + (HIGH - DISCS.at(-1)) * k]], top = lay[0][1] - (SPINE.neck.size[1] - (SPINE.neck.lap ?? 0)) * k, up = top + Math.min(0, SPINE.over?.at[1] ?? 0) * k, foot = lay.at(-1)[1], low = foot + SPINE.more.reduce((a, [y, y1]) => a + (y1 - y) * k, 0), wide = 2 * HALF * k
      const draw = (g, z) => { const part = (im, size, a, b, y, y1) => { const q = im.naturalWidth / size[0]; g.drawImage(im, (CORD - HALF) * q, a * q, 2 * HALF * q, (b - a) * q, 0, (y - up) * z, wide * z, (y1 - y) * z) }; if (over) { const { at: [x, y], size: [w, h] } = SPINE.over; g.drawImage(over, (x - CORD + HALF) * k * z, (top + y * k - up) * z, w * k * z, h * k * z) } for (let i = 1; i < lay.length; i++) part(scan, SPINE.body.size, lay[i - 1][0], lay[i][0], lay[i - 1][1], lay[i][1] + 0.6 / z); let y = foot; for (const [a, b] of SPINE.more) part(scan, SPINE.body.size, a, b, y, (y += (b - a) * k) + 0.6 / z); part(neck, SPINE.neck.size, 0, SPINE.neck.size[1], top, top + SPINE.neck.size[1] * k) }
      // once small, to read it: one value per unit
      const W = Math.ceil(wide), H = Math.ceil(low - up), small = Object.assign(document.createElement("canvas"), { width: W, height: H }), g = small.getContext("2d", { willReadFrequently: true }); draw(g, 1); const d = g.getImageData(0, 0, W, H).data; small.width = small.height = 0; const sums = new Float32Array((W + 1) * (H + 1))
      for (let j = 0; j < H; j++) for (let i = 0, r = 0; i < W; i++) { r += d[(j * W + i) * 4] / 255; sums[(j + 1) * (W + 1) + i + 1] = sums[j * (W + 1) + i + 1] + r }
      const mean = (x, y, a) => { const l = clamp(Math.round(x - P.x - a), 0, W - 1), r = clamp(Math.round(x - P.x + a), l + 1, W), t = clamp(Math.round(y - up - a), 0, H - 1), b = clamp(Math.round(y - up + a), t + 1, H), n = W + 1; return (sums[b * n + r] - sums[t * n + r] - sums[b * n + l] + sums[t * n + l]) / (r - l) / (b - t) }
      const lineOf = (y) => { let i = 1; while (i < lay.length - 1 && lay[i][1] < y) i++; const a = lay[i - 1], b = lay[i]; return mix(a[0], b[0], (y - a[1]) / (b[1] - a[1])) }, edgeOf = (list, y) => { const n = clamp((lineOf(y) - SPINE.bone.from) / SPINE.bone.step, 0, list.length - 1), i = Math.min(Math.floor(n), list.length - 2); return P.cord + mix(list[i], list[i + 1], n - i) * k } // where the bones of the right half begin and end at a height of the stage
      // once large, as tissue; the camera never comes closer than at rest
      const z = Math.min(scan.naturalWidth / SPINE.body.size[0] / k, S); if (spine) spine.width = spine.height = 0; spine = Object.assign(document.createElement("canvas"), { width: 0, height: 0 }); Object.assign(spine, { up, low, wide, z })

      // upright the text stands below the rack: down to there the spine goes on at rest, and its last rows go out in cells
      words = document.querySelector(".words[data-screen=infrastructure]"); const room = f.phone && words ? (words.offsetTop - f.top) / f.u - 10 : 0; P.rest = Math.max(room, rows.at(-1)[1] + P.gap / 2); P.melt = clamp(P.rest - rows.at(-1)[1] - P.gap, 0, 56)

      // the machines, drawn once
      if (rack) rack.width = rack.height = 0; rack = Object.assign(document.createElement("canvas"), { width: 0, height: 0 }); const R = rack.getContext("2d"), all = [], rect = (...a) => all.push(a), bar = (x, y, w, h, colour, r = 0) => { const a = X(x) - X(P.still), b = Y(y) - Y(P.top), e = Math.max(1, X(x + w) - X(x)), z = Math.max(1, Y(y + h) - Y(y)); R.fillStyle = colour; R.beginPath(); R.roundRect(a, b, e, z, Array.isArray(r) ? r.map((v) => v * S) : r * S); R.fill() }
      const radius = f.phone ? 4 : 6; for (const [t, b] of rows) rect(P.still, t, P.right - P.still, b - t, grey(PANEL), [0, radius, radius, 0]); ({ lights, block } = fronts({ rect, box: { x: P.in_, right: P.right, rows }, phone: f.phone }))
      dress = () => { paper(); spine.width = Math.ceil(wide * z); spine.height = Math.ceil((low - up) * z); const G = spine.getContext("2d"); G.imageSmoothingQuality = "high"; draw(G, z); rack.width = X(P.right) - X(P.still); rack.height = Y(rows.at(-1)[1]) - Y(P.top); for (const a of all) bar(...a) }; if (kept) dress()

      // the cells: every place of the grid over the spine and up to the calm grey
      cells = []; const x0 = P.still - Math.ceil((P.still - P.x) / c) * c, j0 = Math.floor((up - P.top) / c), j1 = Math.ceil((low - P.top) / c)
      // every line of cells has its own beginning and end, without holes, so none of them stands alone. A cell has the grey of what it lies on: bone light, disc dark. Between, above and below the machines the tissue stays as it is, with its own edge
      for (let j = j0; j < j1; j++) { const y = P.top + j * c, my = y + c / 2, row = rows.findIndex(([t, b]) => my > t && my < b), l = edgeOf(SPINE.bone.inner, my), r = edgeOf(SPINE.bone.outer, my), n = Math.max(0.5 * c, r - l - 1.4 * c), line = chance(11, j), line2 = chance(23, j), shut0 = r + 0.6 * c
        for (let x = x0, i = Math.round((x0 - P.still) / c); x < P.still; x += c, i++) {
          const mx = x + c / 2; let rx = mx; if (row >= 0 && mx > r - 0.7 * c) { const o = (mx - (r - 0.7 * c)) % (2 * n); rx = r - 0.7 * c - (o < n ? o : 2 * n - o) } // before the vertebra the cells go on reading it, folded back
          const raw = mean(rx, my, 0.6 * c) * 1.25
          cells.push({ x, y, mx, my, row, raw, tone: clamp(12 + raw * 200, 84, 186), v: row >= 0 || raw > 0.22 ? 1 : 0, line, line2, column: chance(i, 77), a: chance(i, j), b: chance(i + 57, j), e: chance(i + 211, j), to: row < 0 || mx < l + 0.6 * c ? 0 : soft(r - 2.2 * c, r + 0.3 * c, mx), shut: clamp((mx - shut0) / (P.still - 0.4 * c - shut0)), over: soft(shut0, P.still, mx) })
        }
      }

      // the muscles on the right, where the machines stand at rest: they come back while the camera leaves
      outer = []; for (let j = j0; j < j1; j++) for (let x = P.still, i = 0; x < P.x + wide; x += c, i++) outer.push({ x, y: P.top + j * c, a: 0.6 * chance(i + 401, j) + 0.4 * clamp((x - P.still) / (P.x + wide - P.still)) })

      // the plain screen, as Product leaves it: its frame, its button and the cells of its picture
      const p = plain(f), K = p.k; from = { p, tone: parseInt(/fill="#(..)/.exec(p.pane)?.[1] ?? "19", 16), edge: /stroke="#(..)/.exec(p.pane)?.[1], frame: [p.x, p.y, p.w * K, p.h * K, p.r * K], button: [p.x + p.b.x * K, p.y + p.b.y * K, p.b.w * K, p.b.h * K, p.b.r * K] }
      const pic = f.phone ? { x: 148.4, y: 24, w: 177.6, n: 32 } : { x: 338, y: 38, w: 336, n: 40 }, e = (pic.w / pic.n) * K, sources = [...PICTURE[pic.n]].map((s, i) => ({ s: +s, x: p.x + pic.x * K + ((i % pic.n) + 0.5) * e, y: p.y + pic.y * K + (Math.floor(i / pic.n) + 0.5) * e })).filter((s) => s.s), goals = cells.filter((z) => z.line < z.to)
      const tidy = (l, y, h) => l.sort((a, b) => Math.floor(a[y] / h) - Math.floor(b[y] / h) || (a.mx ?? a.x) - (b.mx ?? b.x)); tidy(sources, "y", 3 * e); tidy(goals, "my", 3 * c); flights = []; const n = Math.max(sources.length, goals.length); let was = -1
      for (let i = 0; i < n; i++) { const s = sources[Math.floor((i * sources.length) / n)], z = goals[Math.floor((i * goals.length) / n)], again = z === was; was = z; flights.push({ s, z, e, start: 0.02 + 0.2 * (1 - (s.x - p.x) / (p.w * K)) + 0.12 * chance(i, 9), double: again }) }
      const V = K * f.u; text.setAttribute("viewBox", `0 0 ${p.w} ${p.h}`); text.style.cssText = `left:${f.left + p.x * f.u}px;top:${f.top + p.y * f.u}px;width:${p.w * V}px;height:${p.h * V}px`; text.innerHTML = p.text + picked(p.b.x, p.b.y, p.b.w, p.b.h, p.knob)
      if (last) show(last)
    }

    // one cell with its sign: nothing, dot, hollow, hollow with a core, full. x, y: its corner in pixels of the canvas, q: its size
    function sign(x, y, q, v, light = 0, full = 180) {
      if (v < 0.1) return; const w = Math.round(q * 0.74), o = Math.round((q - w) / 2), line = Math.max(1, Math.round(q * 0.12)), core = Math.max(1, Math.round(q * 0.22)), mid = Math.round((q - core) / 2), tone = (g) => (C.fillStyle = grey(mix(g, 239, light)))
      if (v < 0.22) { tone(105); C.fillRect(x + mid, y + mid, core, core) } else if (v < 0.56) { const g = v < 0.4 ? 105 : 150; tone(g); C.fillRect(x + o, y + o, w, w); C.fillStyle = "#000"; C.fillRect(x + o + line, y + o + line, w - 2 * line, w - 2 * line); if (v >= 0.4) { tone(g); C.fillRect(x + mid, y + mid, core, core) } } else { tone(full); C.fillRect(x + o, y + o, w, w) }
    }
    const field = ([x, y, w, h, r], colour) => { C.fillStyle = colour; C.beginPath(); C.roundRect(X(x), Y(y), X(x + w) - X(x), Y(y + h) - Y(y), r * S); C.fill() }

    // m: tissue 0..1 (from the front to the back), front 0..1 (how far tissue has turned), grow: how far each machine has come out, top and low: where the spine ends, eye: the camera, { at, zoom } as climbed() gives it, null at rest, open: how much of the muscles on the right is back, wave: a pulse per row (place in units), lamp: strength of a light
    function paint({ none, tissue, front, grow, top, low, melt = 0, eye = null, open = 0, wave, lamp, frame, button, split = 1, fly }) {
      C.setTransform(1, 0, 0, 1, 0, 0); C.clearRect(0, 0, canvas.width, canvas.height); if (none) return; const zoom = eye?.zoom ?? 1, J = topOf(f.phone), E = eye?.at ?? J, px = (v) => Math.round(f.left * f.dpr + (E[0] + (v - J[0]) * zoom) * S), py = (v) => Math.round(f.top * f.dpr + (E[1] + (v - J[1]) * zoom) * S), z = P.fade, end = rows.at(-1)[1] + P.gap / 2
      const a0 = Math.max((eye ? spine.up : top) - z, spine.up), a1 = Math.min(low + z, spine.low), all = open >= 1, piece = (x0, y0, x1, y1) => { const q = spine.z, a = px(x0), b = py(y0); C.drawImage(spine, (x0 - P.x) * q, (y0 - spine.up) * q, (x1 - x0) * q, (y1 - y0) * q, a, b, px(x1) - a, py(y1) - b) }
      if (tissue > 0 && a1 > a0) { C.imageSmoothingQuality = "high"; piece(P.x, a0, all ? P.x + spine.wide : P.still, a1) }
      if (tissue > 0) for (const k of outer) { const o = Math.max((top - k.y) / z, (k.y - low) / z), there = (k.a < open || k.y + c < P.top - P.gap || k.y > end) && !(o > 0 && k.a < o * 1.15) && !(melt && k.y + c > low - melt * (0.3 + 0.7 * k.a)) && k.y > a0 && k.y + c < a1; if (there === all) continue; if (all) C.clearRect(px(k.x), py(k.y), px(k.x + c) - px(k.x), py(k.y + c) - py(k.y)); else piece(k.x, k.y, Math.min(k.x + c, P.x + spine.wide), k.y + c) }
      const width = P.right - P.turn[0], soft_ = width * 0.14, reach = grow.map((g) => P.turn[0] + g * (width + 2.3 * soft_)), q = Math.ceil(Q), landed = fly
      for (const k of cells) {
        if (k.my < a0 - c || k.my > a1 + c) continue; const y = py(k.y), y2 = py(k.y + c); if (y2 < 0 || y > canvas.height) continue; const x = px(k.x), x2 = px(k.x + c), w = x2 - x, h = y2 - y
        const out = Math.max((top - k.my) / z, (k.my - low) / z), gone = out > 0.1 + 0.3 * k.column || 1 - tissue > 0 && (k.mx - P.x) / (P.turn[0] - P.x) < (1 - tissue) * 1.3 - 0.3 * k.line; /* line by line and column by column, so that no single hole stands in the bone */ let is = mix(k.line, k.a, Math.min(1, 3 * (1 - front))) < k.to - (1 - front) * (k.to < 0.02 ? 9 : 1.6)
        if (melt && k.my > low - melt) { const e = (k.my - low + melt) / melt; if (k.my > low || k.b < 1.5 * e - 0.55) { C.clearRect(x, y, w, h); continue } is ||= k.a < 1.7 * e }
        if (gone) { C.clearRect(x, y, w, h); continue } if (!is) continue
        C.clearRect(x, y, w, h); if (landed && !landed.has(k)) continue
        const far = k.row < 0 ? 0 : reach[k.row]; let light = 0, v = k.v; if (wave && k.row >= 0 && wave[k.row] !== null) { light = clamp(1 - Math.abs(k.mx - wave[k.row]) / (3.2 * c)); if (k.b < 0.25) light *= 0.3 }
        const closed = k.row >= 0 && k.line2 < k.shut && k.mx + (0.8 + k.b) * soft_ < far
        if (closed) { C.fillStyle = grey(mix(k.raw * 107, PANEL, k.over)); C.fillRect(x, y, w, h); if (light > 0.35 && k.e < 0.6) sign(x, y, w, 0.3, light * 0.8); continue }
        sign(x, y, w, v + light * 0.3, light, k.tone)
      }
      // the machines run out of the front, column by column, single cells ahead
      rows.forEach(([t, b], r) => { const far = reach[r]; if (r === HOME && frame) return; const full = Math.floor((far - 1.0 * soft_ - P.still) / c), all = Math.round((P.right - P.still) / c); if (far <= P.still) return; const sx = (i) => X(P.still + i * c) - X(P.still), sy = (y) => Y(y) - Y(P.top), n = clamp(full, 0, all)
        if (n) C.drawImage(rack, 0, sy(t), sx(n), sy(b) - sy(t), px(P.still), py(t), px(P.still + n * c) - px(P.still), py(b) - py(t)); if (n >= all) return
        for (let i = n; i < all && P.still + i * c < far; i++) for (let j = 0; t + j * c < b - 0.1; j++) { if (P.still + (i + 0.5) * c + chance(i + 90, j + 20 * r) * soft_ > far) continue; const y0 = t + j * c, y1 = Math.min(b, y0 + c); C.drawImage(rack, sx(i), sy(y0), sx(i + 1) - sx(i), sy(y1) - sy(y0), px(P.still + i * c), py(y0), px(P.still + (i + 1) * c) - px(P.still + i * c), py(y1) - py(y0)) } })
      if (frame) { const [t, b] = rows[HOME], i = frame.done; field(frame.at, grey(frame.tone)); if (frame.edge > 0) { C.globalAlpha = frame.edge; C.strokeStyle = grey(parseInt(from.edge, 16)); C.lineWidth = f.dpr; C.stroke(); C.globalAlpha = 1 } if (i > 0) { C.globalAlpha = i; const y = Y(t) - Y(P.top); C.drawImage(rack, 0, y, rack.width, Y(b) - Y(t), X(P.still), Y(t), rack.width, Y(b) - Y(t)); C.globalAlpha = 1 } }
      if (lamp) for (let i = 0; i < lights.length; i++) { const l = lights[i], g = grow[l.row]; if (l.x + l.w + soft_ > reach[l.row] || (l.row === HOME && frame && frame.done < 1) || (l.tile && split < 1)) continue; C.fillStyle = grey(mix(74, 239, lamp(l, i))); C.fillRect(px(l.x), py(l.y), px(l.x + l.w) - px(l.x), py(l.y + l.w) - py(l.y)) }
      drawFly(fly)
      if (button && split < 1) { if (!frame && block.x + soft_ > reach[HOME]) return; const [x, y, w, h, r] = button; C.fillStyle = INK; if (!split) { C.beginPath(); C.roundRect(px(x), py(y), X(x + w) - X(x), Y(y + h) - Y(y), r * S); C.fill() } else for (const l of lights) if (l.tile) { const [a, b, d, e] = l.tile.map((v, i) => mix(v, [l.x, l.y, l.w, l.w][i], split)), x0 = px(a), y0 = py(b); C.fillRect(x0, y0, px(a + d) - x0, py(b + e) - y0) }
        if (split > 0.3) return; C.globalAlpha = 1 - split / 0.3; const m = [px(x) + (w * S) / 2, py(y) + (h * S) / 2], a = h * 0.025 * S; C.save(); C.translate(m[0], m[1]); C.scale(a, a); C.translate(-12, -12); C.fillStyle = "#0a0a0a"; C.fill(ARROW); C.restore(); C.globalAlpha = 1 }
    }
    // the picture of the plain screen, as plain-screen.js draws it: dot, hollow, hollow with a core, full
    function dot(x, y, q, k) { const at = (r, g) => { C.fillStyle = grey(g); C.fillRect(x - r * q, y - r * q, 2 * r * q, 2 * r * q) }; if (k === 1) return at(0.09, 106); if (k === 4) return at(0.37, 196); const line = 0.1 * q, r = 0.32 * q; C.strokeStyle = grey(k === 2 ? 110 : 178); C.lineWidth = line; C.strokeRect(x - r, y - r, 2 * r, 2 * r); if (k === 3) at(0.1, 142) }
    function drawFly(fly) { if (!fly) return; for (const { k, t } of fly.list) { const { s, z, e } = k, q = mix(e, c, t) * S, x = f.left * f.dpr + mix(s.x, z.mx, t) * S, y = f.top * f.dpr + mix(s.y, z.my, t) * S; if (t < 0.5) dot(x, y, q, s.s); else sign(Math.round(x - q / 2), Math.round(y - q / 2), q, z.v, 0, z.tone) } }

    // which light changes: every NEXT seconds one goes over for a while, slowly. Worked out from the seconds the screen has been at rest, so that every moment can be drawn
    const NEXT = 0.9, STAY = 2.6, PULSE = 7
    const turned = (i) => { let v = 0; const n = Math.floor(life / NEXT); for (let k = Math.max(1, n - 3); k <= n; k++) if (Math.floor(chance(k, 71) * lights.length) === i) { const t = life - k * NEXT; v = Math.max(v, soft(0, 0.35, t) * (1 - soft(STAY - 0.35, STAY, t))) } return v }
    const pulse = () => { const n = Math.floor(life / PULSE), t = life - n * PULSE - 3; if (t < 0 || t > 1.2) return null; const r = Math.floor(chance(n, 33) * ROWS.length); return { r, x: mix(P.turn[0] - 4 * c, P.still + 4 * c, t / 0.8), t } }

    function show(m) {
      last = m; if (!kept) return; const { near, time, other } = m, first = other === "product", away = other && !first, w = first ? near : 1, o = away ? 1 - near : 0, n = ROWS.length, end = rows.at(-1)[1] + P.gap / 2, far = (i) => Math.abs(i - HOME)
      const hold = first ? soft(0.75, 1, near) : 1, wake = (i) => soft(0.12 + 0.13 * far(i), 0.32 + 0.13 * far(i), time) * hold, beat = pulse()
      const wave = away ? null : rows.map((_, i) => { if (beat?.r === i) return beat.x; const t = (time - 0.13 * far(i)) / 0.5; return !first && t > 0 && t < 1 ? mix(P.turn[0] - 4 * c, P.still + 4 * c, t) : null })
      const lamp = (l, i) => { let v = l.on ? 1 : 0; const t = turned(i); v = mix(v, 1 - v, t); if (beat?.r === l.row) v = Math.max(v, clamp(1 - Math.abs(beat.t - 0.75 - (l.x - P.in_) / 2200) / 0.16)); return l.tile ? v : v * wake(l.row) }
      if (!away) layer.style.zIndex = "" // only on the way to Minds it lies over its neighbour
      // the spine is whole at rest too: from under the header down past the lower edge of the window (upright down to the text below the rack, where it goes out in cells). So nothing of it has to appear when the camera leaves
      const whole = { top: spine.up - 2 * P.fade, low: f.phone ? P.rest : spine.low }
      const s = { tissue: 1, front: 1, grow: rows.map(() => 1), top: whole.top, low: whole.low, melt: P.melt, wave, lamp, button: [block.x, block.y, block.w, block.h, 0], split: soft(0.1, 0.5, time) * (first ? soft(0.7, 1, near) : 1) }
      text.style.opacity = first ? 1 - soft(0, 0.16, w) : 0; text.style.visibility = first && w < 0.16 ? "" : "hidden"
      if (first) {
        const flat = soft(0.1, 0.66, w), [t, b] = rows[HOME], go = [P.still, t, P.right - P.still, b - t, f.phone ? 4 : 6]; s.tissue = soft(0.34, 0.92, w); s.top = mix(P.top, Math.max(whole.top, -P.fade - f.top / f.u), soft(0.4, 0.96, w)); s.low = mix(end, Math.min(whole.low, (f.h - f.top) / f.u + P.fade), soft(0.4, 0.96, w)); if (w >= 0.96) { s.top = whole.top; s.low = whole.low } s.grow = rows.map((_, i) => (i === HOME ? soft(0.55, 0.85, w) : soft(0.42 + 0.05 * far(i), 0.8 + 0.05 * far(i), w)))
        if (w < 0.9) s.frame = { at: from.frame.map((v, i) => mix(v, go[i], flat)), tone: mix(from.tone, PANEL, flat), edge: from.edge ? 1 - soft(0, 0.3, w) : 0, done: soft(0.66, 0.88, w) }
        s.melt = P.melt * soft(0.4, 0.96, w); s.button = from.button.map((v, i) => mix(v, s.button[i], flat)); const landed = new Set(), list = []; for (const k of flights) { const t = soft(k.start, k.start + 0.42, w); if (t >= 1) landed.add(k.z); else if (!(k.double && t > 0.9)) list.push({ k, t }) } if (list.length) { landed.list = list; s.fly = landed }
      } else if (away) {
        const phone = f.phone, stop = minds?.(phone); layer.style.zIndex = stop ? 3 : ""; const early = stop ? 1 : 0.75; s.open = stop ? soft(0.12, 0.38, o) : 0; s.wave = null; s.grow = rows.map((_, i) => 1 - soft(0.02 * far(i), (0.24 + 0.02 * far(i)) * early, o)); s.front = 1 - soft(0.12 * early, 0.36 * early, o)
        if (stop) { // the spine stays whole; in Minds it is the neck of the brain
          s.eye = climbed(o, phone, stop); const J = topOf(phone), edge = Math.min(spine.low, J[1] + ((canvas.height / f.dpr - f.top) / f.u - s.eye.at[1]) / s.eye.zoom + 2 * P.fade), text_ = phone ? soft(0, 0.6, +(words?.style.opacity || 0)) : 0 // edge: just below the window. Upright the rest of the spine follows when the text is gone, and is back before it stands there again
          s.low = mix(whole.low, Math.max(whole.low, edge), phone ? soft(0.02, 0.22, o) * (1 - text_) : 1); s.none = o > HAND + 1e-6
        } else s.low = mix(end, P.top - 2 * P.fade, soft(0.1, 0.42, o)) // Minds does not know the way yet: the spine goes out before the brain comes
      }
      paint(s); if (!other && near === 1 && time >= LENGTH && !calm()) wake_(); else stop_()
    }
    // the only clock of this screen: it runs while the screen is at rest and seen
    const wake_ = () => { if (!run) { then = performance.now(); run = requestAnimationFrame(beatOn) } }, stop_ = () => { cancelAnimationFrame(run); run = 0 }
    function beatOn(now) { run = 0; if (layer.style.visibility === "hidden" || calm()) return; const dt = Math.min(0.05, (now - then) / 1000); then = now; const was = life, moves = (v) => { const n = Math.floor(v / NEXT), t = v - n * NEXT, u = v - (n - 2) * NEXT; const l = v - Math.floor(v / PULSE) * PULSE - 3; return t < 0.36 || (u > STAY - 0.36 && u < STAY + 0.02) || (l > 0 && l < 1.25) }; life += dt; if (moves(was) || moves(life)) show(last); else wake_() }
    return { size, show, slow: true, keep(on) { kept = on; if (on) dress?.(); else for (const c of [canvas, spine, rack]) if (c) c.width = c.height = 0 } }
  },
}
