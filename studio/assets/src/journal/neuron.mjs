// The biological cell of the first screen, drawn finer. The grown cell itself (place, body, course of every arm) comes unchanged from the owner's engine;
// here its arms become one soft form with the body, taper to their ends, and lie in front of or behind each other. A drawing, not a scan.
// Used by pictures.mjs. The former drawing is tissue() in cells.mjs; the fibre still comes from there.
import { rng } from './cells.mjs'

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), soft = (a, b, v) => { const u = clamp((v - a) / (b - a)); return u * u * (3 - 2 * u) }, mix = (a, b, t) => a + (b - a) * t
/** two forms flow into each other, k: how wide the soft inner corner is */
const flow = (a, b, k) => { if (k < 0.01) return Math.min(a, b); const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k / 4 }
function noise(seed) { const g = new Float32Array(65536), r = rng(seed); for (let i = 0; i < g.length; i++) g[i] = r(); const at = (x, y) => g[((y & 255) << 8) | (x & 255)]
  const one = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v); return (at(i, j) * (1 - a) + at(i + 1, j) * a) * (1 - b) + (at(i, j + 1) * (1 - a) + at(i + 1, j + 1) * a) * b }
  return (x, y, o = 3) => { let s = 0, m = 0, f = 1, a = 1; for (let i = 0; i < o; i++) { s += a * one(x * f, y * f); m += a; f *= 2.1; a *= 0.55 } return s / m } }

/** the arms as a tree: every arm knows its parent and where it leaves it; courses are calmed only where they had a corner */
function arms(N, { avoid = [], limits, more = 58 }) {
  const s = N.s, r = rng(N.seed + 2100), key = (p) => p[0].toFixed(5) + ',' + p[1].toFixed(5), where = new Map(), list = N.segs.filter((g) => !g.axon).map((g) => ({ pts: g.pts.map((p) => p.slice()), ws: g.ws.slice(), cd: g.cd.slice(), kids: [] }))
  list.forEach((g, i) => g.pts.forEach((p, j) => { if (j) where.set(key(p), [i, j]) }))
  for (const g of list) { const w = where.get(key(g.pts[0])); if (w) { g.up = list[w[0]]; g.at = w[1]; g.up.kids.push(g) } }
  const order = [], add = (g) => { order.push(g); g.kids.forEach(add) }; list.filter((g) => !g.up).forEach(add)
  for (const g of order) {
    const lead = g.up ? g.up.pts.slice(Math.max(0, g.at - 5), g.at) : [], from = g.pts[0].slice(), joint = g.up ? g.up.pts[g.at] : from; let q = [...lead, ...g.pts.map((p) => [p[0] + joint[0] - from[0], p[1] + joint[1] - from[1]])]
    for (let n = 0; n < 5; n++) q = q.map((p, i) => (i === 0 || i === q.length - 1 ? p : [(q[i - 1][0] + 2 * p[0] + q[i + 1][0]) / 4, (q[i - 1][1] + 2 * p[1] + q[i + 1][1]) / 4])); q = q.slice(lead.length)
    const dx = joint[0] - q[0][0], dy = joint[1] - q[0][1], back = [from[0] - joint[0], from[1] - joint[1]]; g.pts = q.map((p, i) => { const a = Math.exp(-i / 4), b = 1 - Math.exp(-i / 14); return [p[0] + dx * a + back[0] * b, p[1] + dy * a + back[1] * b] })
  }
  // no arm runs as if drawn with a ruler: a slow and a quick sway. It depends only on the place, so a joint stays a joint; at the body it is still
  const sway = noise(N.seed + 301), drift = (x, y, f, a, o) => [(sway(x * f / s + o, y * f / s, 1) - 0.5) * a * s, (sway(x * f / s, y * f / s + o + 40, 1) - 0.5) * a * s], keep = soft
  for (const g of order) g.pts = g.pts.map(([x, y]) => { const c = keep(N.R * 1.6, N.R * 5, Math.hypot(x - N.x, y - N.y)), a = drift(x, y, 0.03, 13, 11), b = drift(x, y, 0.085, 3.6, 70); return [x + (a[0] + b[0]) * c, y + (a[1] + b[1]) * c] })
  // very fine last branches where the drawing is empty
  const cloud = order.flatMap((g) => g.pts), near = (p, d, but) => cloud.some((q) => but.every((b) => Math.hypot(b[0] - q[0], b[1] - q[1]) > d * 0.9) && Math.hypot(p[0] - q[0], p[1] - q[1]) < d)
  const starts = order.filter((g) => g.up).map((g) => g.pts[0]).filter((_, i) => i % 2 === 0)
  for (let tries = 0, n = 0; tries < 9000 && n < more; tries++) {
    const g = order[Math.floor(r() * order.length)]; if (g.cd[0] < 20 * s && g.up === undefined && r() < 0.6) continue; const at = Math.floor(g.pts.length * (0.25 + r() * 0.65)), p = g.pts[at], q = g.pts[at - 1]; if (!q || g.ws[at] < 0.4 * s || starts.some((o) => Math.hypot(o[0] - p[0], o[1] - p[1]) < 9 * s)) continue
    let a = Math.atan2(p[1] - q[1], p[0] - q[0]), sd = r() < 0.5 ? 1 : -1, x = p[0], y = p[1]; a += sd * (0.3 + r() * 0.2); const len = (11 + r() * r() * 34) * s, st = 1.7 * s, pts = [[x, y]], curl = sd * (0.05 + r() * 0.03), ph = r() * 6
    for (let d = st, i = 0; d < len; d += st, i++) { a += (i < 7 ? curl : -curl * 0.25) + 0.09 * Math.sin(d / (4.6 * s) + ph) + (r() - 0.5) * 0.08; x += Math.cos(a) * st; y += Math.sin(a) * st; pts.push([x, y]) }
    const far = pts.slice(5); if (far.length < 3 || far.some((v) => near(v, 4.6 * s, [p]) || avoid.some((u) => Math.hypot(u[0] - v[0], u[1] - v[1]) < 12 * s) || v[0] < limits[0] || v[1] < limits[1] || v[0] > limits[2] || v[1] > limits[3])) continue
    const w0 = Math.min(g.ws[at] * 0.5, 0.62 * s), k = { pts, ws: pts.map((_, i) => mix(w0, 0.15 * s, i / (pts.length - 1))), cd: pts.map((_, i) => g.cd[at] + i * st), kids: [], up: g, at, fine: true }; g.kids.push(k); cloud.push(...pts); starts.push(p); n++
  }
  if (process.env.SAY) console.log('fine branches', cloud.length, order.reduce((n, g) => n + g.kids.filter((k) => k.fine).length, 0))
  const all = [], walk = (g) => { all.push(g); g.kids.forEach(walk) }; order.filter((g) => !g.up).forEach(walk)
  // thickness: never grows on the way out, a little uneven, wider where an arm leaves
  const wob = noise(N.seed + 61); all.forEach((g, n) => {
    let most = g.up ? g.up.half[g.at] * 1.84 : 1e9; const first = g.ws[0]; g.half = g.ws.map((w, i) => { most = Math.min(most, w); const d = g.cd[i] - g.cd[0]; return most / 2 * (n ? 0.9 + 0.24 * wob(g.cd[i] * 0.055 / s, n * 7.3, 2) : 0.68 + 0.62 * wob(g.cd[i] * 0.062 / s, 3.1, 3)) * (g.up ? 1 + 0.45 * Math.exp(-d / (3.2 * s)) : 1 + 0.62 * Math.exp(-d / (7.5 * s))) })
    g.half = g.half.map((h, i) => { const thin = 1 - soft(0.5 * s, 1.5 * s, h), c = g.cd[i] / s, bead = Math.pow(wob(c * 0.16, n * 5.1 + 20, 1), 5); return h * (1 - 0.3 * soft(20, 210, c)) * (1 + thin * 1.5 * bead) })
    if (g.up) g.half = g.half.map((h) => Math.min(h, g.up.half[g.at] * 1.02))
  })
  return all
}
/** in front (+1) or behind (-1): an arm begins at the depth of its parent and goes its own way from there */
function depths(all, N, spread) { const r = rng(N.seed + 512), Z0 = 0.35, side = [0.2, 0.95, -0.75, 0.8, -0.95, 0.9, -0.6, 0.7]; let i = 0; for (const g of all) { const zs = g.up ? g.up.z[g.at] : Z0; g.goal = g.up ? clamp((g.up.goal ?? 0) * 0.8 + (r() - 0.5) * spread, -1, 1) : side[i++ % side.length]; const L = (g.up ? 34 : 48) * N.s; g.z = g.cd.map((c) => mix(zs, g.goal, 1 - Math.exp(-(c - g.cd[0]) / L))) } }

/** Draws the cell. Returns brightness 0..1 like tissue() in cells.mjs */
export function neuron(N, { box, k, limits, avoid = N.axon.pts, more, fibre = true, spread = 1.1 }) {
  const s = N.s, [bx, by, bw, bh] = box, w = Math.round(bw * k), h = Math.round(bh * k), out = new Float32Array(w * h), Z = new Float32Array(w * h).fill(-9), whose = new Int16Array(w * h).fill(-1), all = arms(N, { avoid, limits: limits ?? [bx + 14 * s, by + 10 * s, bx + bw, by + bh - 14 * s], more }); depths(all, N, spread); all.forEach((g, i) => { g.id = i })
  const fleck = noise(N.seed + 7), slow = noise(N.seed + 8), r = rng(N.seed + 90), R = N.R, tone = (z, c) => (0.36 + 0.64 * Math.pow(clamp((z + 1) / 2), 1.15)) * (1 - 0.1 * Math.min(1, c / (190 * s))), blurOf = (z) => (0.62 + 3 * Math.pow(Math.max(0, 0.2 - z), 1.3)) / k
  // ---------- how far every pixel is from an arm ----------
  const field = (g, rim) => { const xs = g.pts.map((p) => p[0]), ys = g.pts.map((p) => p[1]), x0 = Math.max(0, Math.floor((Math.min(...xs) - rim - bx) * k)), y0 = Math.max(0, Math.floor((Math.min(...ys) - rim - by) * k)), x1 = Math.min(w - 1, Math.ceil((Math.max(...xs) + rim - bx) * k)), y1 = Math.min(h - 1, Math.ceil((Math.max(...ys) + rim - by) * k)), W = Math.max(0, x1 - x0 + 1), H = Math.max(0, y1 - y0 + 1), d = new Float32Array(W * H).fill(99), t = new Float32Array(W * H)
    for (let i = 1; i < g.pts.length; i++) { const [ax, ay] = g.pts[i - 1], [cx, cy] = g.pts[i], ux = cx - ax, uy = cy - ay, l2 = ux * ux + uy * uy || 1e-6, m = rim, X0 = Math.max(x0, Math.floor((Math.min(ax, cx) - m - bx) * k)), X1 = Math.min(x1, Math.ceil((Math.max(ax, cx) + m - bx) * k)), Y0 = Math.max(y0, Math.floor((Math.min(ay, cy) - m - by) * k)), Y1 = Math.min(y1, Math.ceil((Math.max(ay, cy) + m - by) * k))
      for (let y = Y0; y <= Y1; y++) for (let x = X0; x <= X1; x++) { const px = x / k + bx - ax, py = y / k + by - ay, u = clamp((px * ux + py * uy) / l2), e = Math.hypot(px - ux * u, py - uy * u) - mix(g.half[i - 1], g.half[i], u), q = (y - y0) * W + x - x0; if (e < d[q]) { d[q] = e; t[q] = i - 1 + u } } }
    return { x0, y0, W, H, d, t } }
  const look = (F, x, y) => { const i = x - F.x0, j = y - F.y0; return i < 0 || j < 0 || i >= F.W || j >= F.H ? 99 : F.d[j * F.W + i] }
  // the fibre leaves the body from a small soft cone; the fibre itself is a picture of its own
  const hill = { pts: N.axon.pts.slice(0, 14), up: null, kids: [] }; hill.half = hill.pts.map((_, i) => mix(2.6, 0.55, Math.pow(i / 13, 0.6)) * s * 0.62)
  const extra = fibre ? [hill] : []; for (const g of [...all, ...extra]) g.F = field(g, (g.up ? 5 : 16) * s)
  const val = (a, t) => { const i = Math.floor(t), j = Math.min(a.length - 1, i + 1); return mix(a[i], a[j], t - i) }
  /** closely related arms (within three steps) share a joint and never cut each other */
  const kin = (a, b) => { for (let x = a, i = 0; x && i < 4; x = x.up, i++) for (let y = b, j = 0; y && i + j < 4; y = y.up, j++) if (x === y) return true; return false }
  /** one arm seen from the front: full in the middle, thinner at its edge */
  const tube = (G, half) => { const n = clamp(-G / Math.max(half, 0.3)); return 0.26 + 0.86 * Math.pow(1 - (1 - n) * (1 - n), 0.95) }
  for (const g of [...all].sort((a, b) => a.z.reduce((x, y) => x + y) / a.z.length - b.z.reduce((x, y) => x + y) / b.z.length)) {
    const F = g.F, by_ = g.up ? [g.up, ...g.up.kids.filter((o) => o !== g && Math.abs(o.at - g.at) < 2)] : [], J = g.pts[0], w0 = g.half[0], reach = 7 * w0 + 3 * s, last = !g.kids.some((c) => c.at > g.pts.length * 0.8 && !c.fine), n = g.pts.length - 1
    for (let j = 0; j < F.H; j++) for (let i = 0; i < F.W; i++) {
      const q = j * F.W + i; let G = F.d[q]; if (G > 5 * s) continue; const x = i + F.x0, y = j + F.y0, X = x / k + bx, Y = y / k + by, t = F.t[q], z = val(g.z, t), half = val(g.half, t)
      if (by_.length) { const c = 1 - soft(reach * 0.35, reach, Math.hypot(X - J[0], Y - J[1])); if (c > 0) for (const o of by_) { const a = F.d[q], b = look(o.F, x, y); if (b > 98) continue; const gx = look(F, x + 1, y) - look(F, x - 1, y), gy = look(F, x, y + 1) - look(F, x, y - 1), ox = look(o.F, x + 1, y) - look(o.F, x - 1, y), oy = look(o.F, x, y + 1) - look(o.F, x, y - 1), turn = (gx * ox + gy * oy) / (Math.hypot(gx, gy) * Math.hypot(ox, oy) || 1); G = Math.min(G, flow(a, b, (1.5 * Math.min(w0, s) + 0.7 * s) * c * soft(0.25, 1.25, 1 - turn))) } }
      G += (fleck(X * 1.1 + 9, Y * 1.1, 2) - 0.5) * Math.min(0.26 * s, half * 0.4) // an uneven skin
      const e = blurOf(z), p = y * w + x, rim = 0.6 * s + half * 0.4
      // what lies clearly behind steps back around an arm in front of it: so a crossing is a crossing
      const own = whose[p] >= 0 ? all[whose[p]] : null; if (G < rim && out[p] > 0 && !kin(own, g)) { const over = soft(0.1, 0.34, z - Z[p]) * (1 - soft(0, rim, G)) * 0.7 * (all[whose[p]]?.up ? 1 : 1 - soft(R * 4.5, R * 2.5, Math.hypot(X - N.x, Y - N.y))); out[p] *= 1 - over }
      const c = soft(e, -e, G); if (c <= 0) continue
      const end = last ? 1 - 0.85 * soft(n * (g.fine ? 0.45 : 0.72), n, t) : 1, v = tone(z, val(g.cd, t)) * tube(G, half) * c * end * (g.fine ? 0.8 : 1) * (0.8 + 0.4 * fleck(X * 0.42, Y * 0.42, 3)); if (v > out[p]) { out[p] = v; Z[p] = z; whose[p] = g.id }
    }
  }
  // ---------- the body and everything that grows out of it: one form ----------
  const S = (X, Y) => { let c = false, d = 1e9; for (let i = 0, j = N.soma.length - 1; i < N.soma.length; j = i++) { const a = N.soma[i], b = N.soma[j]; if ((a[1] > Y) !== (b[1] > Y) && X < (b[0] - a[0]) * (Y - a[1]) / (b[1] - a[1]) + a[0]) c = !c; const ux = b[0] - a[0], uy = b[1] - a[1], u = clamp(((X - a[0]) * ux + (Y - a[1]) * uy) / (ux * ux + uy * uy || 1e-6)); d = Math.min(d, Math.hypot(X - a[0] - ux * u, Y - a[1] - uy * u)) } return c ? -d : d }
  const roots = all.filter((g) => !g.up), far = R * 4.4, grain = noise(N.seed + 71)
  for (let y = Math.max(0, Math.floor((N.y - far - by) * k)); y <= Math.min(h - 1, (N.y + far - by) * k); y++) for (let x = Math.max(0, Math.floor((N.x - far - bx) * k)); x <= Math.min(w - 1, (N.x + far - bx) * k); x++) {
    const X = x / k + bx, Y = y / k + by, d = S(X, Y); if (d > R * 2.3) continue; const here = 1 - soft(R * 0.8, R * 2.25, d); let G = d, half = R * 0.75, z = 0.35, cd = 0, sum = 0, sz = 0, sc = 0, sh = 0
    for (const g of [...roots, ...extra]) { const a = look(g.F, x, y); if (a > 98) continue; G = flow(G, a, R * (g === hill ? 0.4 : 0.62) * here); const F = g.F, t = F.t[(y - F.y0) * F.W + x - F.x0], u = Math.exp(-a / (0.9 * s)); sum += u; sh += u * val(g.half, t); sz += u * (g.z ? val(g.z, t) : 0.6); sc += u * (g.cd ? val(g.cd, t) : 0) }
    if (sum > 1e-9) { half = sh / sum; z = sz / sum; cd = sc / sum }
    const e = blurOf(0.35), c = soft(e, -e, G); if (c <= 0) continue; const inB = 1 - soft(-R * 0.35, R * 0.75, d), deep = clamp(-d / (R * 0.95))
    const dx = X - N.x, dy = Y - N.y, fromIn = Math.exp(-(dx * dx + dy * dy) / (R * R * 1.5)); let v = 0.7 + 0.13 * Math.sqrt(1 - (1 - deep) * (1 - deep)) + 0.16 * fromIn
    // fine soft texture of the inside: small clouds and, finer, small grains
    v *= 0.83 + 0.2 * grain(X * 0.2, Y * 0.2, 2) + 0.15 * grain(X * 0.75 + 50, Y * 0.75, 2)
    const wob = 1 + 0.16 * (grain(Math.atan2(dy, dx) * 1.1 + 9, 3, 2) - 0.5), nd = Math.hypot(dx + R * 0.06, dy - R * 0.05) / (R * 0.47 * wob), nuc = 1 / (1 + Math.exp((nd - 0.97) * 8.5)), inside = 0.2 + 0.13 * nd * nd + 0.1 * grain(X * 0.5, Y * 0.5 + 30, 2), rim = 0.07 * Math.exp(-((nd - 1.24) ** 2) / 0.02), cr = Math.hypot(dx - R * 0.09, dy + R * 0.02) / (R * 0.15)
    v = mix(v + rim, inside, nuc); v = Math.max(v, 0.95 / (1 + Math.exp((cr - 0.9) * 5.5)), v + 0.16 * Math.exp(-cr * cr / 5))
    const u = tone(z, cd) * tube(G, Math.min(half * 1.25, R)) * (0.86 + 0.28 * fleck(X * 0.42, Y * 0.42, 3)), p = y * w + x, full = mix(u, v, inB) * c, on = here; out[p] = Math.max(out[p] * (1 - on * inB * c), mix(out[p], full, on * c))
  }
  // slow changes of light as in tissue, and a breath of grain
  const g2 = rng(31), skin = noise(77); for (let j = 0, q = 0; j < h; j++) for (let i = 0; i < w; i++, q++) { const n = g2() + g2() - 1; if (out[q] < 0.004) { out[q] = 0; continue } out[q] = clamp(out[q] * (0.86 + 0.2 * slow(i / k * 0.045, j / k * 0.045, 2)) * (0.88 + 0.24 * skin(i / k * 0.62, j / k * 0.62, 2)) + n * 0.062 * Math.sqrt(out[q])) }
  return { data: out, w, h }
}

/** the lit state: brighter, but the inside keeps its texture */
export const lit = (v) => Math.min(1, Math.pow(v, 0.7) * 1.04)
/** the fibre leaves the body softly: 0 inside its cone, 1 further out */
export const leaves = (N, x, y) => soft(N.R * 0.95, N.R * 2.3, Math.hypot(x - N.x, y - N.y))
