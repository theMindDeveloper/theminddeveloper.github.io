// Two things every working step uses. PEN: the drawings by hand (sketch.json), stroke after stroke. CELLS THAT TRAVEL: they come loose from the brain, fly, and settle as the first points of the next thing. At rest nothing links the two.
const clamp = (v) => Math.min(1, Math.max(0, v)), soft = (v) => { v = clamp(v); return v * v * (3 - 2 * v) }
let all = null
/** a drawing paper over the stage, in units of the stage: { C, size, clear, keep }. It has its pixels only while the stage keeps the screen (keep, stage.js); whoever draws on it draws everything in every show() */
export function paper(layer) {
  const canvas = Object.assign(document.createElement("canvas"), { className: "paper", ariaHidden: "true" }), C = canvas.getContext("2d"); layer.append(canvas); let base = [1, 0, 0], full = false, W = 0, H = 0, kept = false; const cut = () => { canvas.width = kept ? W : 0; canvas.height = kept ? H : 0; full = false }
  return { C, canvas, size({ w, h, u, left, top, dpr }) { W = Math.round(w * dpr); H = Math.round(h * dpr); cut(); base = [u * dpr, left * dpr, top * dpr] }, keep(on) { kept = on; cut() },
    clear() { C.setTransform(1, 0, 0, 1, 0, 0); if (full) C.clearRect(0, 0, canvas.width, canvas.height); full = true; const [k, x, y] = base; C.setTransform(k, 0, 0, k, x, y); C.globalAlpha = 1; return C } }
}
/** the strokes of sketch.json, each point with its moment 0..1 within its group: slower at both ends of a stroke and in the corners, long strokes quicker */
export async function strokes() {
  all ??= fetch(new URL("./sketch.json", import.meta.url)).then((r) => r.json()).then((D) => Object.fromEntries(Object.entries(D).map(([name, lines]) => {
    const time = lines.map((l) => Math.sqrt(l.reduce((n, p, i) => (i ? n + Math.hypot(p[0] - l[i - 1][0], p[1] - l[i - 1][1]) : 0), 0) + 4)), sum = time.reduce((a, b) => a + b, 0); let at = 0
    return [name, lines.map((l, i) => { const from = at / sum, to = (at += time[i]) / sum, n = l.length - 1; return l.map(([x, y, w], j) => { const f = j / n; return [x, y, w, from + (to - from) * (0.94 * f + 0.06 * (f * f * (3 - 2 * f)))] }) })]
  })))
  return all
}
/** draws a group of strokes up to the moment t (0..1). x, y: where its corner lies, k: how large, wide: how much thicker the pen */
export function pen(C, lines, { x = 0, y = 0, k = 1, wide = 1, t = 1, alpha = 1, grey = 239 } = {}) {
  if (alpha <= 0 || t <= 0) return; C.globalAlpha = clamp(alpha); C.fillStyle = `rgb(${grey} ${grey} ${grey})`
  for (let l of lines) {
    if (l[0][3] >= t) continue; let n = l.length
    if (l[n - 1][3] > t) { let a = 0, b = n - 1; while (b - a > 1) { const m = (a + b) >> 1; l[m][3] <= t ? (a = m) : (b = m) } const f = (t - l[a][3]) / (l[b][3] - l[a][3] || 1), p = l[a], q = l[b]; l = [...l.slice(0, b), p.map((v, i) => v + (q[i] - v) * f)]; n = l.length } if (n < 2) continue
    const right = []; C.beginPath(); for (let i = 0; i < n; i++) { const p = l[i], a = l[Math.max(0, i - 1)], b = l[Math.min(n - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1, w = p[2] * wide / 2, X = x + p[0] * k, Y = y + p[1] * k; C.lineTo(X - dy / d * w, Y + dx / d * w); right.push(X + dy / d * w, Y - dx / d * w) }
    for (let i = right.length - 2; i >= 0; i -= 2) C.lineTo(right[i], right[i + 1]); C.closePath(); C.fill()
  }
  C.globalAlpha = 1
}
const chance = (i, s) => { let v = Math.imul(i + 11 * s + 3, 2654435761); v = Math.imul(v ^ (v >>> 15), 2246822507); return ((v ^ (v >>> 13)) >>> 0) / 4294967296 }
/** a flight of cells. from: [x, y] of places on the brain (used again and again); to: [x, y, size] where they settle; size: of a cell on the brain; cell: the grid. t 0..1: the whole flight; every cell needs about 60 % of it.
    Give back draw(C, t, { alpha, stay }): stay 0..1 how much of a settled cell is still there; landed(i, t): 0..1 for one of them */
export function flight(from, to, { size = 6, high = 0.12, seed = 1, kinds } = {}) {
  const list = to.map(([x, y, s = size], i) => { const a = from[Math.floor(chance(i, seed) * from.length)], start = 0.4 * chance(i, seed + 7), d = Math.hypot(x - a[0], y - a[1]), up = (chance(i, seed + 13) - 0.62) * d * high * 2; return { a, b: [x, y], s, start, m: [(a[0] + x) / 2, (a[1] + y) / 2 + up] } })
  const come = (c, t) => soft((t - c.start) / 0.6)
  return { landed: (i, t) => (come(list[i], t) >= 1 ? 1 : 0), count: list.length,
    draw(C, t, { alpha = 1, stay = 1, sign = true } = {}) {
      if (t <= 0 || alpha <= 0) return; C.globalAlpha = clamp(alpha); C.fillStyle = "#efefef"
      list.forEach((c, i) => { const f = come(c, t); if (f <= 0) return; const g = 1 - f, x = g * g * c.a[0] + 2 * g * f * c.m[0] + f * f * c.b[0], y = g * g * c.a[1] + 2 * g * f * c.m[1] + f * f * c.b[1], s = (size + (c.s - size) * f) * (f >= 1 ? stay : 1); if (s < 0.3) return
        if (kinds) { const n = kinds[i], line = c.s * 0.156; C.fillStyle = n === "1" ? "#6a6a6a" : n === "2" ? "#6e6e6e" : n === "3" ? "#b2b2b2" : "#c4c4c4"; C.fillRect(x - s / 2, y - s / 2, s, s); if (n === "2" || n === "3") { const q = s - 2 * line; C.fillStyle = "#191919"; C.fillRect(x - q / 2, y - q / 2, q, q); if (n === "3") { C.fillStyle = "#8e8e8e"; C.fillRect(x - s * 0.156, y - s * 0.156, s * 0.31, s * 0.31) } } return } // the five signs, as in the picture they build
        if (sign && f < 1 && i % 3 === 0) { C.fillRect(x - s / 2, y - s / 2, s, s); C.fillStyle = "#000"; C.fillRect(x - s / 2 + s * 0.15, y - s / 2 + s * 0.15, s * 0.7, s * 0.7); C.fillStyle = "#efefef"; if (i % 2) C.fillRect(x - s * 0.13, y - s * 0.13, s * 0.26, s * 0.26) } else C.fillRect(x - s / 2, y - s / 2, s, s) }); C.globalAlpha = 1 } }
}
/** places on a grid within a box, for the cells to start from */
export const places = (x, y, w, h, step) => Array.from({ length: Math.floor(w / step) * Math.floor(h / step) }, (_, i) => [x + (i % Math.floor(w / step) + 0.5) * step, y + (Math.floor(i / Math.floor(w / step)) + 0.5) * step])
