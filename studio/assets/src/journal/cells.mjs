// The two cells of the journal. Both are grown by the owner's own engine (assets/js/neural-engine.js, unchanged);
// here one is developed like a microscope picture of tissue, the other is built from straight lines and square cells.
import fs from 'node:fs'
import vm from 'node:vm'
import { createRequire } from 'node:module'
export const sharp = createRequire(new URL('../../../../website/x.js', import.meta.url))('sharp')

const code = fs.readFileSync(new URL('assets/js/neural-engine.js', import.meta.url), 'utf8')
/** the engine without a page around it. calm: how much of the engine's own waviness stays (1 = as in the journal) */
const engines = new Map()
export function engine(calm = 0.4) {
  if (!engines.has(calm)) { const box = { window: {}, document: {}, Math, console }; vm.runInNewContext(code.replace('(q.wave != null ? q.wave : 1)', `${calm} * (q.wave != null ? q.wave : 1)`), box); engines.set(calm, box.window.LLMEngine) }
  return engines.get(calm)
}
export function rng(seed) { let s = (Math.imul(seed | 0, 2654435761) >>> 0) || 7; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296 } }

/** grows a cell with its body at x, y, turned by `turn` degrees. goal: where its axon ends (on the page) */
export function grow({ x, y, s, seed, type = 'pyramidal', turn = 0, goal, axonLen = 300, apical = 1, calm }) {
  const a = turn * Math.PI / 180, c = Math.cos(a), n = Math.sin(a), out = ([u, v]) => [x + u * c - v * n, y + u * n + v * c], back = ([u, v]) => [(u - x) * c + (v - y) * n, -(u - x) * n + (v - y) * c]
  const N = engine(calm).growNeuron({ x: 0, y: 0, s, seed, type, apical, goal: goal && back(goal), axonLen, axonAng: Math.PI / 2 + 0.2 })
  return { x, y, s, seed, type, R: N.R, soma: N.soma.map(out), segs: N.segs.map((g) => ({ ...g, pts: g.pts.map(out) })), tips: N.tips.map((t) => t.map(out)), maxD: N.maxD, axon: { pts: N.axon.pts.map(out), cd: N.axon.cd, len: N.axon.len } }
}

// ---------- tissue ----------
function blur(src, w, h, sigma) {
  if (sigma < 0.3) return src
  const r = Math.ceil(sigma * 2.6), k = []; let sum = 0; for (let i = -r; i <= r; i++) { const v = Math.exp(-i * i / 2 / sigma / sigma); k.push(v); sum += v } for (let i = 0; i < k.length; i++) k[i] /= sum
  const mid = new Float32Array(w * h), out = new Float32Array(w * h)
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const v = src[y * w + x]; if (v) for (let i = -r; i <= r; i++) { const q = x + i; if (q >= 0 && q < w) mid[y * w + q] += v * k[i + r] } }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const v = mid[y * w + x]; if (v) for (let i = -r; i <= r; i++) { const q = y + i; if (q >= 0 && q < h) out[q * w + x] += v * k[i + r] } }
  return out
}
function noise(seed) {
  const g = new Float32Array(65536), r = rng(seed); for (let i = 0; i < g.length; i++) g[i] = r()
  const at = (x, y) => g[((y & 255) << 8) | (x & 255)]
  const one = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v); return (at(i, j) * (1 - a) + at(i + 1, j) * a) * (1 - b) + (at(i, j + 1) * (1 - a) + at(i + 1, j + 1) * a) * b }
  return (x, y, o = 4) => { let s = 0, m = 0, f = 1, a = 1; for (let i = 0; i < o; i++) { s += a * one(x * f, y * f); m += a; f *= 2.1; a *= 0.55 } return s / m }
}
/** Develops a cell as a microscope sees it: every branch is a tube, bright where one looks through much of it; what lies out of focus is softer and darker.
 *  box: [x, y, width, height] on the page, k: pixels for one unit. Returns brightness 0..1 */
export function tissue(cells, { box, k = 2, spines = 1, skipAxon = false, onlyAxon = false }) {
  const [bx, by, bw, bh] = box, w = Math.round(bw * k), h = Math.round(bh * k), LAYERS = 4, layers = Array.from({ length: LAYERS }, () => new Float32Array(w * h)), out = new Float32Array(w * h)
  for (const N of [].concat(cells)) {
    const r = rng(N.seed + 900), n = noise(N.seed + 5), s = N.s, f = Math.min(s, 1.75)
    const stamp = (L, px, py, rad, b) => {
      const x = (px - bx) * k, y = (py - by) * k; let R = rad * k; if (R < 0.75) { b *= R / 0.75; R = 0.75 } const e = R + 0.8
      for (let j = Math.max(0, Math.ceil(y - e)); j <= Math.min(h - 1, y + e); j++) for (let i = Math.max(0, Math.ceil(x - e)); i <= Math.min(w - 1, x + e); i++) {
        const d = Math.hypot(i - x, j - y); if (d > e) continue; const edge = Math.min(1, e - d + 0.2), t = d / (R + 0.8), v = b * edge * (0.62 + 0.38 * Math.sqrt(1 - t * t)), q = j * w + i; if (v > L[q]) L[q] = v
      }
    }
    N.segs.forEach((g, gi) => {
      if ((g.axon && skipAxon) || (!g.axon && onlyAxon)) return
      let z = (r() - 0.5) * 0.9 * Math.min(1, g.cd[0] / (60 * s)); const dz = (r() - 0.5) * 0.012; let next = r() * 3, was = 0
      for (let i = 1; i < g.pts.length; i++) {
        const [x0, y0] = g.pts[i - 1], [x1, y1] = g.pts[i], l = Math.hypot(x1 - x0, y1 - y0), steps = Math.max(1, Math.ceil(l * k / 0.6)); z += dz * l / s
        const far = Math.min(1, Math.abs(z)), layer = g.axon ? 0 : Math.min(LAYERS - 1, Math.floor(far * LAYERS)), L = layers[layer], away = Math.min(1, g.cd[i] / (190 * s)), base = (g.axon ? 0.78 : 0.95 - 0.34 * away) * (1 - 0.4 * far)
        for (let q = 0; q < steps; q++) { const t = q / steps, X = x0 + (x1 - x0) * t, Y = y0 + (y1 - y0) * t, wd = g.ws[i - 1] + (g.ws[i] - g.ws[i - 1]) * t; stamp(L, X, Y, wd * 0.5 * (0.9 + 0.3 * n(X * 0.12 / s, Y * 0.12 / s, 2)), base) }
        // the fine spines along every dendrite, as in a real one
        was += l; if (!g.axon && spines && g.cd[i] > 16 * s) while (was > next) {
          next += (1.9 + r() * 3.1) * f / spines; const side = r() < 0.5 ? 1 : -1, an = Math.atan2(y1 - y0, x1 - x0) + side * (1.1 + r() * 0.8), len = g.ws[i] * 0.5 + (0.7 + r() * r() * 2.6) * f, ex = x1 + Math.cos(an) * len, ey = y1 + Math.sin(an) * len
          for (let t = 0.3; t < 1; t += 0.12) stamp(L, x1 + (ex - x1) * t, y1 + (ey - y1) * t, 0.14 * f, base * 0.62)
          stamp(L, ex, ey, (0.24 + r() * 0.26) * f, base * (0.7 + r() * 0.3))
        }
      }
    })
    if (onlyAxon) continue
    // the body: soft edge, the nucleus a little darker with its bright core
    const xs = N.soma.map((p) => p[0]), ys = N.soma.map((p) => p[1]), inside = (X, Y) => { let c = false; for (let i = 0, j = N.soma.length - 1; i < N.soma.length; j = i++) { const a = N.soma[i], b = N.soma[j]; if ((a[1] > Y) !== (b[1] > Y) && X < (b[0] - a[0]) * (Y - a[1]) / (b[1] - a[1]) + a[0]) c = !c } return c }, L = layers[0]
    const x0 = Math.max(0, Math.floor((Math.min(...xs) - bx) * k)), x1 = Math.min(w - 1, Math.ceil((Math.max(...xs) - bx) * k)), y0 = Math.max(0, Math.floor((Math.min(...ys) - by) * k)), y1 = Math.min(h - 1, Math.ceil((Math.max(...ys) - by) * k))
    for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) {
      const X = i / k + bx, Y = j / k + by; let c = 0; for (const [u, v] of [[-.25, -.25], [.25, -.25], [-.25, .25], [.25, .25]]) if (inside(X + u / k, Y + v / k)) c += 0.25; if (!c) continue
      const dx = X - N.x, dy = Y - N.y, wob = 1 + 0.22 * (n(Math.atan2(dy, dx) * 1.1 + 9, 3, 2) - 0.5), d = Math.hypot(dx + N.R * .06, dy - N.R * 0.05) / (N.R * 0.47 * wob), core = Math.hypot(dx - N.R * 0.09, dy + N.R * 0.02) / (N.R * 0.15)
      let v = 0.98 - 0.12 * Math.min(1, Math.hypot(dx, dy) / N.R / 1.3); const m = 1 / (1 + Math.exp((d - 1) * 14)); v = v * (1 - m) + 0.34 * m; if (core < 1.4) v = Math.max(v, 0.92 / (1 + Math.exp((core - 0.95) * 12)))
      const q = j * w + i; L[q] = L[q] * (1 - c) + v * c
    }
  }
  const fine = noise(77), grain = rng(31)
  layers.forEach((L, i) => { const b = blur(L, w, h, i * 0.62 * k * 0.75 + 0.35); for (let q = 0; q < out.length; q++) if (b[q] > out[q]) out[q] = b[q] })
  // the grain of a scan, and slow changes of brightness as in tissue
  for (let j = 0, q = 0; j < h; j++) for (let i = 0; i < w; i++, q++) { const g = grain() + grain() - 1; if (out[q] < 0.004) { out[q] = 0; continue } const X = i / k, Y = j / k; out[q] = Math.max(0, Math.min(1, out[q] * (0.72 + 0.44 * fine(X * 0.05, Y * 0.05, 3)) * (0.84 + 0.32 * fine(X * 0.55, Y * 0.55, 2)) + g * 0.085 * Math.sqrt(out[q]))) }
  return { data: out, w, h }
}
export const picture = ({ data, w, h }, top = 226) => { const b = Buffer.alloc(w * h); for (let i = 0; i < b.length; i++) b[i] = Math.round(data[i] * top); return sharp(b, { raw: { width: w, height: h, channels: 1 } }) }

// ---------- squares ----------
/** The same kind of cell as a network: a tree of straight lines with a square at every joint. Returns { nodes: [x, y, size, sign, depth], links: [from, to, strength], body } */
export function squares(N, { step = 27, twigs = true, cell = 8, only = () => true, room = 11, full = 1.32, bounds } = {}) {
  const key = (p) => p[0].toFixed(2) + ',' + p[1].toFixed(2), tree = new Map(), r = rng(N.seed + 40), root = { p: [N.x, N.y], kids: new Map() }
  for (const tip of N.tips) { let at = root; for (const p of tip.slice().reverse().slice(1)) { const k = key(p); if (!at.kids.has(k)) at.kids.set(k, tree.get(k) ?? { p, kids: new Map() }); at = at.kids.get(k); tree.set(k, at) } }
  const nodes = [], links = [], hits = [], d2 = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1])
  const cross = (a, b, c, d) => { const o = (p, q, s) => (q[0] - p[0]) * (s[1] - p[1]) - (q[1] - p[1]) * (s[0] - p[0]); return o(a, b, c) * o(a, b, d) < 0 && o(c, d, a) * o(c, d, b) < 0 }
  const free = (a, b, from) => !hits.some(([c, d, i, j]) => i !== from && j !== from && cross(a, b, c, d)) && !nodes.some((n, i) => i !== from && only(n) && d2(n, b) < room)
  const add = (from, p, size, depth, strength) => { if (bounds && from >= 0 && (p[0] < bounds[0] || p[1] < bounds[1] || p[0] > bounds[2] || p[1] > bounds[3])) return -1; if (from >= 0 && only(p) && !free(nodes[from], p, from)) return -1; nodes.push([p[0], p[1], size, 0, depth]); const i = nodes.length - 1; if (from >= 0) { links.push([from, i, strength]); if (only(p)) hits.push([nodes[from], p, from, i]) } return i }
  // the body: a small field of cells in the outline of the grown body
  const inside = (X, Y) => { let c = false; for (let i = 0, j = N.soma.length - 1; i < N.soma.length; j = i++) { const a = N.soma[i], b = N.soma[j]; if ((a[1] > Y) !== (b[1] > Y) && X < (b[0] - a[0]) * (Y - a[1]) / (b[1] - a[1]) + a[0]) c = !c } return c }
  const body = [], m = Math.ceil(N.R * 3.4 / cell); for (let j = -m; j <= m; j++) for (let i = -m; i <= m; i++) { const X = N.x + i * cell, Y = N.y + j * cell; if (inside(N.x + (X - N.x) / full, N.y + (Y - N.y) / full)) { const d = Math.max(Math.abs(i), Math.abs(j)); body.push([X, Y, cell * 0.8, d === 0 ? 4 : d === 1 ? 2 : 4]) } }
  const ring = N.R * 1.55
  /** walks along the grown branch and sets a square every `step`, at every fork and at the end */
  const walk = (at, from, depth, run) => {
    let last = nodes[from], node = at, l = run
    for (;;) {
      const kids = [...node.kids.values()]
      if (!kids.length) { const i = d2(last, node.p) > 9 ? add(from, node.p, 5.4, depth + 1, 0.6) : from; if (i >= 0 && twigs) { const a = Math.atan2(node.p[1] - last[1], node.p[0] - last[0]); for (const t of [-0.55, 0.5]) add(i, [node.p[0] + Math.cos(a + t * (0.8 + r() * 0.5)) * (13 + r() * 8), node.p[1] + Math.sin(a + t * (0.8 + r() * 0.5)) * (13 + r() * 8)], 4, depth + 2, 0.4) } return }
      if (kids.length > 1) { let i = from; if (d2(last, node.p) > 10) { i = add(from, node.p, Math.max(5.4, 9.5 - depth * 0.55), depth + 1, 1); if (i < 0) return } for (const c of kids) walk(c, i, depth + (i === from ? 0 : 1), 0); return }
      const nx = kids[0]; l += d2(node.p, nx.p); node = nx
      if (l > step) { const i = add(from, node.p, Math.max(5, 9 - depth * 0.55), depth + 1, 1); if (i < 0) return; if (twigs && depth > 0 && r() < 0.8) { const a = Math.atan2(node.p[1] - last[1], node.p[0] - last[0]), sd = r() < 0.5 ? 1 : -1; add(i, [node.p[0] + Math.cos(a + sd * 1.25) * (9 + r() * 7), node.p[1] + Math.sin(a + sd * 1.25) * (9 + r() * 7)], 3.4, depth + 2, 0.4) } from = i; last = nodes[i]; depth++; l = 0 }
    }
  }
  for (const c of root.kids.values()) { let q = c; while (d2(q.p, [N.x, N.y]) < ring + 3 && q.kids.size) q = [...q.kids.values()][0]; const a = Math.atan2(q.p[1] - N.y, q.p[0] - N.x), i = add(-1, q.p, 0, 0, 1); nodes[i][5] = [N.x + Math.cos(a) * ring * .8, N.y + Math.sin(a) * ring * .8]; walk(q, i, 0, 0) }
  for (const n of nodes) { const v = r(); n[3] = n[2] < 4.5 ? 4 : n[4] < 3 ? (v < 0.6 ? 4 : 3) : v < 0.3 ? 4 : v < 0.62 ? 3 : 2 } // 2 hollow, 3 hollow with a core, 4 full
  return { nodes, links, body }
}
