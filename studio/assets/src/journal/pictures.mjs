// All pictures of the journal: the two cells of the first screen, one cell for each entry, the three lenses. Called by build.mjs
import { grow, tissue, picture, squares, rng, sharp } from './cells.mjs'
import { neuron, lit, leaves } from './neuron.mjs'
const real = new URL('../../real/web/', import.meta.url).pathname
const chance = (x, y) => { const a = Math.imul(x + 4096, 1597334677), b = Math.imul(y + 4096, 3812015801); let n = Math.imul(a ^ b, 1597334677); n ^= n >>> 15; return (Math.imul(n, 2246822519) >>> 8) / 16777216 } // as in stage/cells.js
const round = (v, n = 1) => +v.toFixed(n)
const GREY = { 2: '#8f8f8f', 3: '#cccccc', 4: '#ebebeb' }
const square = (x, y, s, g, l = 1.1) => !g ? '' : g === 4 ? `<rect x="${round(x - s / 2, 2)}" y="${round(y - s / 2, 2)}" width="${round(s, 2)}" height="${round(s, 2)}" fill="${GREY[4]}"/>` : `<rect x="${round(x - s / 2 + l / 2, 2)}" y="${round(y - s / 2 + l / 2, 2)}" width="${round(s - l, 2)}" height="${round(s - l, 2)}" fill="#000" stroke="${GREY[g]}" stroke-width="${l}"/>` + (g === 3 ? `<rect x="${round(x - s / 6, 2)}" y="${round(y - s / 6, 2)}" width="${round(s / 3, 2)}" height="${round(s / 3, 2)}" fill="${GREY[3]}"/>` : '')
const svg = (w, h, k, inner) => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w * k}" height="${h * k}" viewBox="0 0 ${w} ${h}">${inner}</svg>`)

// ---------- first screen ----------
const HERO = {
  desktop: { box: [0, 76, 1440, 560], k: 3, a: { x: 424, y: 384, s: 1.74, seed: 5, turn: -20 }, b: { x: 1046, y: 398, s: 1.78, seed: 14, turn: 20 }, meet: [764, 436], net: { bounds: [0, 96, 1408, 620] }, reach: 23, fade: [84, 130, 574, 618], side: [4, 120] },
  phone: { box: [0, 60, 390, 340], k: 3, a: { x: 112, y: 236, s: 0.88, seed: 5, turn: -8 }, b: { x: 302, y: 262, s: 0.94, seed: 14, turn: 2 }, meet: [198, 322], net: { step: 17, cell: 5.4, bounds: [252, 72, 378, 396] }, reach: 14, fade: [62, 82, 360, 392], side: [10, 74] },
}
export async function hero(out) {
  const all = {}
  for (const [name, H] of Object.entries(HERO)) {
    const A = grow({ ...H.a, goal: H.meet }), B = grow(H.b), phone = name === 'phone', small = phone ? 0.68 : 1
    A.segs = A.segs.filter((g) => !g.axon || g.pts.length === A.axon.pts.length) // one fibre only, without side branches
    const t = neuron(A, { box: H.box, k: H.k, limits: phone ? [14, 80, 250, 384] : [30, 100, 700, 600] }), f = tissue(A, { box: H.box, k: H.k, onlyAxon: true })
    // branches that leave the picture above and below end softly, as they leave the focus
    const ease = (a, b, v) => { const u = Math.max(0, Math.min(1, (v - a) / (b - a))); return u * u * (3 - 2 * u) }; for (let j = 0, i = 0; j < t.h; j++) { const y = j / H.k + H.box[1], v = ease(H.fade[0], H.fade[1], y) * (1 - ease(H.fade[2], H.fade[3], y)); for (let x = 0; x < t.w; x++, i++) t.data[i] *= v * ease(H.side[0], H.side[1], x / H.k) }
    const half = { left: 0, top: 0, width: (phone ? 260 : 720) * H.k, height: t.h } // the other part is empty
    await picture(t, 222).extract(half).webp({ quality: 82 }).toFile(out + `cell-${name}.webp`)
    await picture({ ...t, data: t.data.map(lit) }, 255).extract(half).webp({ quality: 80 }).toFile(out + `cell-${name}-lit.webp`)
    // it begins softly inside the cone the body gives it
    for (let j = 0, i = 0; j < f.h; j++) for (let x = 0; x < f.w; x++, i++) if (f.data[i]) f.data[i] *= leaves(A, x / H.k + H.box[0], j / H.k + H.box[1])
    // the fibre: white with its brightness as opacity, cut to where it lies
    const xs = A.axon.pts.map((p) => p[0]), ys = A.axon.pts.map((p) => p[1]), x0 = Math.floor(Math.min(...xs)) - 8, y0 = Math.floor(Math.min(...ys)) - 8, w = Math.ceil(Math.max(...xs)) + 8 - x0, h = Math.ceil(Math.max(...ys)) + 8 - y0, g = await picture(f, 255).extract({ left: (x0 - H.box[0]) * H.k, top: (y0 - H.box[1]) * H.k, width: w * H.k, height: h * H.k }).raw().toBuffer({ resolveWithObject: true })
    const rgba = Buffer.alloc(w * h * H.k * H.k * 4); for (let i = 0; i < w * h * H.k * H.k; i++) { rgba[i * 4] = rgba[i * 4 + 1] = rgba[i * 4 + 2] = 214; rgba[i * 4 + 3] = Math.min(255, g.data[i * g.info.channels] * 1.25) }
    await sharp(rgba, { raw: { width: w * H.k, height: h * H.k, channels: 4 } }).webp({ quality: 85 }).toFile(out + `fibre-${name}.webp`)
    const q = squares(B, H.net); for (const n of q.nodes) n[2] *= small
    // the arm the second cell reaches out: from its nearest square to the meeting point
    let best = 0, bd = 1e9; q.nodes.forEach((n, i) => { if (n[2] < 4.4 * small) return; const d = Math.hypot(n[0] - H.meet[0], n[1] - H.meet[1]); if (d < bd) { bd = d; best = i } })
    const from = q.nodes[best], count = Math.max(3, Math.round(bd / H.reach)), arm = []; for (let i = 1; i <= count; i++) { const u = i / count, bend = Math.sin(u * Math.PI) * bd * 0.1; arm.push([from[0] + (H.meet[0] + 7 * small - from[0]) * u + bend * 0.2, from[1] + (H.meet[1] - from[1]) * u + bend, (i % 3 === 1 ? 7 : 6) * small, i % 3 === 1 ? 4 : i % 3 === 2 ? 3 : 2]) }
    // how far every square lies from the body, and from the meeting point: the order in which it lights up
    const N = q.nodes.length, near = Array.from({ length: N + 1 }, () => []), join = (a, b, d) => { near[a].push([b, d]); near[b].push([a, d]) }
    q.links.forEach(([a, b]) => join(a, b, Math.hypot(q.nodes[a][0] - q.nodes[b][0], q.nodes[a][1] - q.nodes[b][1]))); q.nodes.forEach((n, i) => { if (n[5]) join(N, i, Math.hypot(n[0] - B.x, n[1] - B.y)) })
    const far = (start) => { const d = Array(N + 1).fill(1e9), todo = [start]; d[start] = 0; while (todo.length) { const i = todo.shift(); for (const [j, l] of near[i]) if (d[i] + l < d[j]) { d[j] = d[i] + l; todo.push(j) } } return d }
    const body = far(N), touch = far(best), path = new Set([best]); { let i = best; while (i !== N) { const nx = near[i].reduce((m, [j]) => (body[j] < body[m] ? j : m), i); if (nx === i) break; i = nx; path.add(i) } }
    const pts = A.axon.pts.filter((_, i, l) => i % 3 === 0 || i === l.length - 1)
    all[name] = { box: H.box, body: q.body.map(([x, y, s, g]) => [round(x), round(y), round(s, 2), g]), nodes: q.nodes.map((n, i) => [round(n[0]), round(n[1]), round(n[2], 2), n[3], Math.round(body[i]), Math.round(touch[i]), path.has(i) ? 1 : 0]), links: q.links.map(([a, b, s]) => [a, b, s]), roots: q.nodes.flatMap((n, i) => n[5] ? [[i, round(n[5][0]), round(n[5][1])]] : []), arm: arm.map((p) => p.map((v) => round(v, 2))), from: best, bodyFar: Math.round(touch[N]), fibre: { box: [x0, y0, w, h], pts: pts.map((p) => p.map((v) => round(v))) } }
  }
  return all
}

// ---------- one cell for every entry: tissue on the left, squares on the right, grown from its seed ----------
export async function specimen(file, { seed, type = 'pyramidal' }, { w = 560, h = 600, k = 2 } = {}) {
  let N = grow({ x: 0, y: 0, s: 1, seed, type, axonLen: 60 }); const xs = [], ys = []; N.segs.forEach((g) => { if (!g.axon) g.pts.forEach((p) => { xs.push(p[0]); ys.push(p[1]) }) })
  const X0 = Math.min(...xs), X1 = Math.max(...xs), Y0 = Math.min(...ys), Y1 = Math.max(...ys, N.R), s = Math.min((w - 36) / (X1 - X0), (h - 36) / (Y1 - Y0), 3.6)
  N = grow({ x: w / 2 - (X0 + X1) / 2 * s, y: h / 2 - (Y0 + Y1) / 2 * s, s, seed, type, axonLen: 60 * s }); N.segs = N.segs.filter((g) => !g.axon)
  const C = 8, edge = (y) => N.x + Math.max(0, Math.min(30, (N.y - y - N.R * 0.8) * 0.9)), turned = (x, y) => { const i = Math.floor(x / C), j = Math.floor(y / C); return ((i + 0.5) * C - edge((j + 0.5) * C)) / ((j + 0.5) * C < N.y - N.R * 2 ? 9 : 26) + 0.5 > chance(i, j) }
  const t = neuron(N, { box: [0, 0, w, h], k, fibre: false, avoid: [], limits: [16, 16, N.x - 24, h - 16], ...(type === 'purkinje' ? { more: 0, spread: 2.2 } : { more: 14 }) }), q = squares(N, { cell: 8, full: 1.12, only: (n) => n[0] > edge(n[1]) - 34, step: 24, room: 9 }), before = t.data.slice(); for (let j = 0, i = 0; j < t.h; j++) for (let x = 0; x < t.w; x++, i++) if (turned(x / k, j / k)) t.data[i] = 0
  // where a thick branch passes from one side to the other, its tissue becomes squares, so that it never breaks
  let seam = ''; for (let j = 0; j < h / C; j++) for (let i = 0; i < w / C; i++) { const mx = (i + 0.5) * C, my = (j + 0.5) * C; if (!turned(mx, my) || mx - edge(my) > 16 || q.body.some((b) => Math.hypot(b[0] - mx, b[1] - my) < C * 1.1)) continue; let sum = 0; for (let y = 0; y < C * k; y++) for (let x = 0; x < C * k; x++) sum += before[(j * C * k + y) * t.w + i * C * k + x] || 0; const v = sum / (C * k) ** 2; if (v > 0.2) seam += square(mx, my, C * 0.84, v > 0.5 ? 4 : 3) }
  const over = (n) => n[0] - edge(n[1]) > 5 && n[1] < N.y + N.R * 7, kept = new Set(q.links.filter(([a, b]) => over(q.nodes[a]) || over(q.nodes[b])).flat()), show = (n) => over(n) && kept.has(q.nodes.indexOf(n)), at = (n) => `${round(n[0])},${round(n[1])}`
  const inner = seam + q.links.filter(([a, b]) => over(q.nodes[a]) || over(q.nodes[b])).map(([a, b, v]) => `<path d="M${at(q.nodes[a])}L${at(q.nodes[b])}" stroke="${v === 1 ? '#9a9a9a' : '#6e6e6e'}" stroke-width="1.1"/>`).join('') + q.nodes.filter((n) => n[5] && show(n)).map((n) => `<path d="M${at(n[5])}L${at(n)}" stroke="#9a9a9a" stroke-width="1.1"/>`).join('') + q.nodes.filter(show).map((n) => square(...n)).join('') + q.body.filter((b) => b[0] > N.x - 2).map((b) => square(...b)).join('')
  await sharp({ create: { width: w * k, height: h * k, channels: 3, background: '#000' } }).composite([{ input: await picture(t, 220).png().toBuffer(), left: 0, top: 0 }, { input: svg(w, h, k, inner) }]).webp({ quality: 84 }).toFile(file)
}

// ---------- the three lenses ----------
/** a picture turns into the five signs of the cells, where `is` says so. All numbers in units; k pixels for one */
async function cellsOf(gray, w, h, k, C, is, gain = 1.25) {
  let inner = ''; const W = w * k
  for (let j = 0; j < h / C; j++) for (let i = 0; i < w / C; i++) {
    if (!is(i, j)) continue; let sum = 0, n = 0; for (let y = j * C * k; y < Math.min(h * k, (j + 1) * C * k); y += 2) for (let x = i * C * k; x < Math.min(W, (i + 1) * C * k); x += 2) { sum += gray[Math.floor(y) * W + Math.floor(x)]; n++ }
    const v = sum / n / 255 * gain, x = i * C, y = j * C, mx = x + C / 2, my = y + C / 2; inner += `<rect x="${x}" y="${y}" width="${C}" height="${C}" fill="#000"/>`
    if (v < 0.1) continue; if (v < 0.22) { inner += `<rect x="${mx - C * .09}" y="${my - C * .09}" width="${C * .18}" height="${C * .18}" fill="#828282"/>`; continue }
    inner += square(mx, my, C * 0.74, v < 0.4 ? 2 : v < 0.56 ? 3 : 4, C * 0.12)
  }
  return svg(w, h, k, inner)
}
export async function lenses(out) {
  const w = 448, h = 480, k = 2, C = 8, cut = (file, left, top, width, height) => sharp(real + file).extract({ left, top, width, height }).resize(w * k, h * k, { fit: 'cover' }).grayscale()
  const save = async (name, base, is, gain) => { const { data } = await base.clone().toColourspace('b-w').raw().toBuffer({ resolveWithObject: true }); await sharp(await base.png().toBuffer()).composite([{ input: await cellsOf(data, w, h, k, C, is, gain) }]).webp({ quality: 80 }).toFile(out + `lens-${name}.webp`) }
  const size = async (f) => { const m = await sharp(real + f).metadata(); return [m.width, m.height] }
  { const [W, H] = await size('cerebellum-purkinje_2400.webp'); await save('brain', cut('cerebellum-purkinje_2400.webp', Math.round(W * .1), Math.round(H * .02), Math.round(H * .74 * w / h), Math.round(H * .74)).linear(0.86, 0), () => false) }
  { const [W, H] = await size('neurons-new-hippocampus_2048.webp'); await save('learning', cut('neurons-new-hippocampus_2048.webp', 0, 0, Math.round(H * w / h) > W ? W : Math.round(H * w / h), H).linear(0.86, 0), (i, j) => (i * C / w - 0.62) / 0.34 + 0.5 > chance(i, j), 1.5) }
  // the network: a net without crossings; how bright a link is stands for its weight
  const r = rng(12), pts = []; for (let tries = 0; tries < 9000 && pts.length < 420; tries++) { const x = r() * (w + 60) - 30, y = r() * (h + 60) - 30, least = 17 + 19 * (1 - Math.max(0, Math.min(1, x / w))); if (pts.every((p) => Math.hypot(p[0] - x, p[1] - y) > least)) pts.push([x, y]) }
  const links = net(pts), weight = links.map(([a, b]) => { const x = (pts[a][0] + pts[b][0]) / 2, y = (pts[a][1] + pts[b][1]) / 2; return 0.5 + 0.5 * Math.sin(x * 0.021 + Math.sin(y * 0.017) * 2.2) * Math.cos(y * 0.019 + 1) + (r() - 0.5) * 0.5 }), sum = pts.map(() => [0, 0]); links.forEach(([a, b], i) => { for (const p of [a, b]) { sum[p][0] += weight[i]; sum[p][1]++ } })
  const inner = links.map(([a, b], i) => `<path d="M${pts[a].map((v) => round(v))}L${pts[b].map((v) => round(v))}" stroke="${weight[i] > 0.86 ? '#dcdcdc' : weight[i] > 0.5 ? '#8a8a8a' : '#484848'}" stroke-width="1.1"/>`).join('') + pts.map((p, i) => { const v = sum[i][0] / (sum[i][1] || 1); return square(p[0], p[1], 6 + 4.5 * (1 - Math.max(0, Math.min(1, p[0] / w))), v > 0.66 ? 4 : v > 0.42 ? 3 : 2) }).join('')
  await sharp({ create: { width: w * k, height: h * k, channels: 3, background: '#000' } }).composite([{ input: svg(w, h, k, inner) }]).webp({ quality: 80 }).toFile(out + 'lens-machine.webp')
}

/** links between neighbours, none crosses another (Delaunay), the very long ones at the rim left out */
function net(p) {
  let T = [[-1e4, -1e4], [1e4, -1e4], [0, 2e4]], all = [...p, ...T], n = p.length, tri = [[n, n + 1, n + 2]]
  const in_ = ([a, b, c], q) => { const [ax, ay] = all[a], [bx, by] = all[b], [cx, cy] = all[c], d = 2 * (ax * (by - cy) + bx * (cy - ay) + cx * (ay - by)), A = ax * ax + ay * ay, B = bx * bx + by * by, C = cx * cx + cy * cy, ux = (A * (by - cy) + B * (cy - ay) + C * (ay - by)) / d, uy = (A * (cx - bx) + B * (ax - cx) + C * (bx - ax)) / d; return Math.hypot(q[0] - ux, q[1] - uy) < Math.hypot(ax - ux, ay - uy) }
  p.forEach((q, i) => { const bad = tri.filter((t) => in_(t, q)), rim = []; for (const t of bad) for (const [a, b] of [[t[0], t[1]], [t[1], t[2]], [t[2], t[0]]]) if (!bad.some((o) => o !== t && o.includes(a) && o.includes(b))) rim.push([a, b]); tri = tri.filter((t) => !bad.includes(t)); for (const [a, b] of rim) tri.push([a, b, i]) })
  const seen = new Set(), out = []; for (const t of tri) for (const [a, b] of [[t[0], t[1]], [t[1], t[2]], [t[2], t[0]]]) { const k = Math.min(a, b) + '-' + Math.max(a, b); if (a >= n || b >= n || seen.has(k) || Math.hypot(p[a][0] - p[b][0], p[a][1] - p[b][1]) > 62) continue; seen.add(k); out.push([a, b]) } return out
}

//   node pictures.mjs <folder>      only the first screen and the cells of the entries, without the pages
if (process.argv[1]?.endsWith('pictures.mjs') && process.argv[2]) {
  const fs = await import('node:fs'), out = process.argv[2].replace(/\/?$/, '/'), notes = new URL('notes/', import.meta.url).pathname; fs.mkdirSync(out, { recursive: true })
  fs.writeFileSync(out + 'cells.json', JSON.stringify(await hero(out)))
  for (const [file, slug] of [['the_concept_of_bias', 'the-concept-of-bias'], ['2025-11-29-Neuromorphic_Hardware_vs_Software-Simulated_Neurons', 'neuromorphic-hardware-vs-software-simulated-neurons']]) { const [, type, seed] = fs.readFileSync(`${notes}${file}.md`, 'utf8').match(/neuron:\s+type: (\w+)\s+seed: (\d+)/); await specimen(`${out}cell-${slug}.webp`, { type, seed: +seed }) }
}
