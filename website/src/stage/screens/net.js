// The machine half of "Minds and machines": a deep network in the shape of the brain, grown out of the scan.
// The scan is cut into square tiles. Where the border passes, tiles come loose one by one: most shrink away, the others move one step out and are the first layers of the network. From layer to layer
// they get smaller and turn into the signs of the page: empty, with a core, full. How far a node has come depends only on where the border is, so everything runs backwards by itself.
// The network really calculates: what lies in the tissue gives its brightness, everything behind the border follows from it through fixed weights (pass). Lines and signs show the result.
//   const n = network({ outline, wide, high, tissue })   outline: minds-outline.json, the edge of the brain in pixels of the picture; tissue: canvas, wide x high, with the scan; all numbers in pixels of the canvas
//   n.draw(ctx, { p, gone, one })                        p: 0 all tissue, 1 all network; gone: 0 to 1, the way out; one: a pixel of the window in pixels of the canvas
//   n.send(p, y)                                         a signal starts at the border, near y (0 to 1 of the height) or everywhere; n.tick(dt) moves it on and says whether one is on its way
const { round, floor, ceil, max, min, abs, hypot, exp, sin, PI } = Math, mix = (a, b, t) => a + (b - a) * t, clamp = (v) => min(1, max(0, v)), soft = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t) }
const luck = (n) => { let h = Math.imul(n + 7919, 1597334677); h ^= h >>> 15; h = Math.imul(h, 2246822519); h ^= h >>> 13; return (h >>> 0) / 4294967296 }
const W = 1218, MID = 606, STEM = [474, 738, 868] // the picture; its middle; the brain stem: from x to x, from y downwards. It always stays tissue
const SPEED = 2.5, TAIL = 0.8, STEPS = 24 // layers a signal passes in a second; length of the bright piece on a line, in layers; steps of grey
const GREY = Array.from({ length: STEPS }, (_, i) => { const c = round(255 * (i + 0.5) / STEPS); return `rgb(${c},${c},${c})` })
/** a path by its length: at(0) its beginning, at(1) its end */
const along = (path) => { const l = [0]; for (let i = 1; i < path.length; i++) l.push(l[i - 1] + hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1])); const all = l.at(-1); return { all, at(s) { const v = clamp(s) * all; let i = 1; while (i < l.length - 1 && l[i] < v) i++; const t = (v - l[i - 1]) / (l[i] - l[i - 1] || 1); return [mix(path[i - 1][0], path[i][0], t), mix(path[i - 1][1], path[i][1], t)] } } }

export function network({ outline, wide, high, tissue, one: D, stem = true, tile }) { // stem: false if somebody else draws the stem (neck.js); foot, stairs and stem of the answer say which tiles these are. tile: the side of a tile, if it is given (the same network, drawn finer)
  const k = wide / W, q = clamp((wide / D - 250) / 450) * -0.75 + 1.75, G = tile ?? max(6, round(31 * q * k)), g = G / k, across = ceil(wide / G), down = ceil(high / G) // q: a small picture gets fewer and larger nodes. G: one tile, g: the same in pixels of the picture
  const pts = []; for (let i = 0; i < outline.length; i += 2) pts.push([outline[i], outline[i + 1]])

  // ---------- the tiles of the scan ----------
  const M = 8, small = Object.assign(document.createElement("canvas"), { width: across * M, height: down * M }), s2 = small.getContext("2d", { willReadFrequently: true }), mean = new Float32Array(across * down); s2.drawImage(tissue, 0, 0, across * G, down * G, 0, 0, across * M, down * M)
  const seen = s2.getImageData(0, 0, across * M, down * M).data; small.width = small.height = 0; for (let y = 0, i = 0; y < down * M; y++) for (let x = 0; x < across * M; x++, i += 4) mean[floor(y / M) * across + floor(x / M)] += seen[i] * seen[i + 3] / 65025 / M / M
  const light = (i, j) => (i < 0 || j < 0 || i >= across || j >= down ? 0 : mean[j * across + i]) // how bright the scan is in one tile
  const uneven = []; for (let j = 0, v = 0; j < down; j++) { v += 3 * luck(j * 41 + 5) - 1.5; if (abs(v) > 1.4) v = Math.sign(v) * (2.8 - abs(v)); uneven.push(v) } for (let j = 0; j < down; j++) uneven[j] = min(uneven[j], max(uneven[j - 1] ?? -9, uneven[j + 1] ?? -9) + 0.15) // the tissue ends in a stair, every row of tiles at another place, but no single row makes a hole
  const foot = floor(STEM[2] * k / G), neck = Array.from({ length: across }, (_, i) => max(0, floor((2.6 - 2.9 * abs((i + 0.5) * g - MID - 8) / 118) / q + 0.95 * luck(i * 17 + 4)))) // the stem ends in a stair too

  const stemI = [round(STEM[0] * k / G), round(STEM[1] * k / G) - 1]

  // ---------- the layers: between the middle of the brain and its outline ----------
  const top = pts.reduce((b, p, i) => (abs(p[0] - MID) < 25 && p[1] < 200 && (b < 0 || p[1] > pts[b][1]) ? i : b), -1), notch = (side) => pts.reduce((b, p, i) => (p[1] > 800 && abs(p[0] - (MID + side * 128)) < 26 && (b < 0 || p[1] < pts[b][1]) ? i : b), -1)
  const walk = (d, end) => { const l = []; for (let i = top; ; i = (i + d + pts.length) % pts.length) { l.push(pts[i]); if (i === end || l.length > pts.length) return l } }, dir = pts[(top + 20) % pts.length][0] > MID ? 1 : -1, right = walk(dir, notch(1)), left = walk(-dir, notch(-1))
  const shell = [...left].reverse().concat(right.slice(1)), COUNT = max(4, round(7 / q ** 0.75)), rows = []
  for (const [side, path] of [[-1, left], [1, right]]) {
    const calm = path.map((_, i) => { let x = 0, y = 0, n = 0; const r = min(18, i, path.length - 1 - i); for (let j = -r; j <= r; j++) { x += path[i + j][0]; y += path[i + j][1]; n++ } return [x / n, y / n] })
    const inside = (l, d) => l.map((p, i) => { const a = l[max(0, i - 3)], b = l[min(l.length - 1, i + 3)], h = hypot(b[0] - a[0], b[1] - a[1]) || 1; return [p[0] - side * (b[1] - a[1]) / h * d, p[1] + side * (b[0] - a[0]) / h * d] })
    const M = along([[MID, pts[top][1] + 34], [MID, 640], [MID + side * 46, 820]]), A = along(inside(path, 15 * q)), B = along(inside(calm, 15 * q))
    for (let j = side < 0 ? 1 : 0; j <= COUNT; j++) {
      const t = j / COUNT, step = q * (side < 0 ? mix(60, 42, t) : mix(62, 29, t ** 0.85)), curve = []
      for (let i = 0; i <= 240; i++) { const s = i / 240, m = M.at(s), a = A.at(s), b = B.at(s), u = t ** 4; curve.push([mix(m[0], mix(b[0], a[0], u), t) + (1 - t) * 20 * sin(PI * s), mix(m[1], mix(b[1], a[1], u), t)]) }
      const C = along(curve), n = max(2, round(C.all / step)); rows.push({ order: side * j, t, step, mid: C.at(0.5)[0], nodes: Array.from({ length: n }, (_, i) => { const s = (i + 0.5) / n, [x, y] = C.at(s); return { x, y, order: side * j, step } }) })
    }
  }
  const kept = []; for (const l of [...rows].sort((a, b) => b.t - a.t)) l.nodes = l.nodes.filter((p) => { if (p.y > STEM[2] - 2.6 * g && p.x > STEM[0] - 8 && p.x < STEM[1] + 10) return false; if (kept.some((o) => hypot(p.x - o.x, p.y - o.y) < 0.86 * max(p.step, o.step))) return false; kept.push(p); return true }) // where the layers meet, at the top and at the bottom, the outer one stays
  rows.sort((a, b) => a.order - b.order); const layers = rows.map((l) => l.nodes), nodes = [], edges = [], grid = new Map()
  for (const l of layers) for (const p of l) {
    p.id = nodes.length; p.from = []; p.X = p.x * k; p.Y = p.y * k; p.i = floor(p.X / G); p.j = floor(p.Y / G); while (grid.has(p.j * across + p.i) && p.i < across - 1) p.i++; grid.set(p.j * across + p.i, p); p.wait = min(uneven[p.j], uneven[p.j - 1] ?? 9, uneven[p.j + 1] ?? 9) // every node was one tile of the scan
    p.light = clamp((light(p.i, p.j) * 2 + light(p.i - 1, p.j) + light(p.i, p.j - 1) + light(p.i, p.j + 1)) / 5 * 1.5); p.a = p.light; nodes.push(p)
  }
  // three lines from the layer before, to the nearest nodes. No line runs along the outline
  layers.forEach((l, j) => { if (!j) return; for (const p of l) {
    const reach = (rows[j].mid - rows[j - 1].mid) * 1.55, near = (list, r) => list.map((o) => [hypot(p.x - o.x, p.y - o.y), o]).filter((o) => o[0] < r).sort((a, b) => a[0] - b[0]).map((o) => o[1])
    let list = near(layers[j - 1], reach).slice(0, 3); if (!list.length) list = near(nodes.filter((o) => o.order < p.order), reach * 2).slice(0, 2)
    for (const o of list) { const e = { a: o, b: p, w: luck(p.id * 97 + o.id * 13) * 2 - 0.75, v: 0 }; p.from.push(e); edges.push(e) }
  } })
  const orderAt = (E) => { const x = E / k; let i = 0; while (i < rows.length - 2 && rows[i + 1].mid < x) i++; return rows[i].order + (x - rows[i].mid) / (rows[i + 1].mid - rows[i].mid) } // which layer lies at the border

  /** the pass through the network: a node counts as far as it has left the tissue */
  function pass() {
    for (const l of layers) {
      let n = 0, m = 0, d = 0; for (const p of l) { p.z = 0; for (const e of p.from) p.z += e.w * e.a.a; if (p.from.length) { n += p.out; m += p.out * p.z } } if (n) { m /= n; for (const p of l) if (p.from.length) d += p.out * (p.z - m) ** 2; d = Math.sqrt(d / n) || 1 }
      for (const p of l) p.a = n && p.from.length ? mix(p.light, 1 / (1 + exp(-1.8 * (p.z - m) / d)), p.out) : p.light
    }
    for (const e of edges) e.v = clamp(abs(e.w) * e.a.a)
  }

  // ---------- signals ----------
  let waves = []
  const edge = (p) => mix(1.07, -0.07, p), SOFT = 90 * q
  function send(p, y) {
    const E = edge(p) * wide, reach = new Float32Array(nodes.length).fill(1), start = orderAt(E) - 0.4
    if (y !== undefined) for (const n of nodes) { let r = 0; for (const e of n.from) if (e.a.out > 0.3) r = max(r, reach[e.a.id] * mix(0.8, 0.98, abs(e.w))); reach[n.id] = r || exp(-(((n.y - y * high / k) / SOFT) ** 2)) }
    waves.push({ at: start, start, reach, calm: y === undefined }); if (waves.length > 3) waves.shift()
  }
  function tick(dt) { for (const w of waves) w.at += dt * SPEED; waves = waves.filter((w) => w.at < COUNT + 5); return waves.length > 0 }
  const lit = (p) => { let v = 0; for (const w of waves) { const d = w.at - p.order; v = max(v, w.reach[p.id] * (d < 0 ? exp(-((d / 0.45) ** 2)) : exp(-((d / 1.3) ** 2)))) } return v }

  const waits = (p) => { let v = 0; for (const w of waves) if (w.calm) v = max(v, soft(0, 1.1, p.order - w.at) * soft(0, 1.7, w.at - w.start)); return v } // the layers in front of a signal are quieter; behind it they are back, so one sees it calculate. Not while the visitor moves the border: then the network stays bright

  const lines = Array.from({ length: STEPS }, () => []), put = (v, x, y, X, Y) => { const i = min(STEPS - 1, floor(v * STEPS)); if (i > 0) lines[i].push(x, y, X, Y) }
  function draw(c, { p, gone = 0, one = 1 }) {
    c.clearRect(0, 0, wide, high); const E = edge(p) * wide, left = (x, y) => (gone ? 1 - soft(0, 0.07, gone - 0.01 - 0.17 * x / wide - 0.03 * luck(y * 53 + x)) : 1) // the way out begins on the left
    const here = clamp(orderAt(E) / COUNT * 0.5 + 0.5), away = (o) => (gone ? 1 - soft(0, 0.06, gone - 0.09 - 0.17 * clamp((o / COUNT * 0.5 + 0.5 - here) / (1.001 - here))) : 1), dim = 1 - soft(0, 0.1, gone)
    // where every node is now: still in the tissue, on its way out of it, or in its place
    for (const n of nodes) {
      const age = ((n.i + 0.5 + uneven[n.j]) * G - E) / G, way = soft(1.6, 3, ((n.i + 0.5 + n.wait) * G - E) / G), deep = clamp((n.X - E) / (0.5 * wide)); n.age = age; n.out = soft(1.2, 2.6, age); n.stay = away(n.order); n.deep = deep
      n.size = (age <= 0 ? G : mix(G * mix(1, 0.88, soft(0, 0.8, age)), min(0.62 * n.step * k, mix(G * 0.96, 11 * q ** 0.6 * k, soft(-0.05, 0.86, deep))), way)) * n.stay
      n.cx = mix((n.i + 0.5) * G, n.X, way); n.cy = mix((n.j + 0.5) * G, n.Y, way)
    }
    for (const n of nodes) if (n.age > 0 && n.out < 1) for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) { const o = grid.get((n.j + b) * across + n.i + a); if (o && o !== n && o.age > 0 && (o.out > n.out || (o.out === n.out && o.id > n.id))) n.size = max(0, min(n.size, 2 * (max(abs(n.cx - o.cx), abs(n.cy - o.cy)) - 2 * one) - o.size)) } // on their way out they make room for each other
    pass(); for (const n of nodes) n.waits = waves.length ? dim * waits(n) : 0
    // the tissue: whole tiles, in one piece where they lie side by side; behind the border those that have come loose
    for (let j = 0; j < down; j++) {
      let from = -1; const flush = (i) => { if (from >= 0) c.drawImage(tissue, from * G, j * G, (i - from) * G, G, from * G, j * G, (i - from) * G, G); from = -1 }
      for (let i = 0; i < across; i++) {
        const loose = ((i + 0.5 + uneven[j]) * G - E) / G, above = foot - j; if (!stem && i >= stemI[0] && i <= stemI[1] && above <= neck[i]) { flush(i); continue } const age = !stem ? loose : above > 0 && above <= neck[i] ? min(loose, 0) : above > 0 && neck[i] && above === neck[i] + 1 ? min(loose, 1.2) : loose, stay = left(i * G, j); if (age <= 0 && stay === 1) { if (from < 0) from = i; continue } flush(i); if (age > 2.4 || stay <= 0 || light(i, j) < 0.015) continue
        const x = (i + 0.5) * G, y = (j + 0.5) * G; if (grid.has(j * across + i) && age > 0) continue
        let s = G * (age <= 0 ? 1 : mix(0.88, 0, soft(0.5, 2.3, age)) + 0.12 * (1 - soft(0, 0.8, age))) * stay
        if (age > 0) for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) { const n = grid.get((j + b) * across + i + a); if (n && n.age > 0 && (a || b)) s = min(s, 2 * (max(abs(n.cx - x), abs(n.cy - y)) - n.size / 2 - 2 * one)) } // it never lies under a node
        s = 2 * round(s / 2); if (s < 2 * one) continue; const u = round(x - s / 2), v = round(y - s / 2); c.drawImage(tissue, u, v, s, s, u, v, s, s)
      }
      flush(across)
    }
    // the stem
    const a = round(STEM[0] * k), b = round(STEM[1] * k), t = foot * G, still = gone ? 1 - soft(0.08, 0.2, gone) : 1; if (stem && still) { c.globalAlpha = still; c.drawImage(tissue, a, t, b - a, high - t, a, t, b - a, high - t); c.globalAlpha = 1 }
    // the outline of the brain, quiet
    const x0 = E + 1.6 * G, x1 = gone ? mix(x0, wide * 1.1, soft(0.08, 0.32, gone)) : x0; c.lineWidth = max(1, 0.8 * one); c.strokeStyle = "#5c5c5c"; c.lineJoin = "round"; c.beginPath(); let on = false; for (const [x, y] of shell) { const X = x * k, yes = X > x1; if (yes) on ? c.lineTo(X, y * k) : c.moveTo(X, y * k); on = yes } c.stroke()
    // the lines, sorted by their grey; over them the piece of them on which a signal runs
    for (const l of lines) l.length = 0
    for (const e of edges) {
      const { cx: x, cy: y } = e.a, X = e.b.cx - x, Y = e.b.cy - y, o = min(e.a.out, e.b.out) * min(e.a.stay, e.b.stay) * (abs(X) < 0.6 * G ? soft(2.6, 4, min(e.a.age, e.b.age)) : 1); if (o < 0.02) continue; const quiet = (0.29 + 0.45 * e.v ** 1.3) * (1 - 0.36 * e.b.waits); put(o * quiet, x, y, x + X, y + Y)
      if (dim) for (const w of waves) { const d = (w.at - e.a.order) / (e.b.order - e.a.order), r = o * dim * w.reach[e.b.id]; if (d <= 0 || d - TAIL >= 1 || r < 0.05) continue; for (let i = 0; i < 3; i++) { const m = clamp(d - TAIL * i / 3), l = clamp(d - TAIL * (i + 1) / 3); if (m > l) put(mix(quiet, 0.5 + 0.5 * e.v, r) * (1 - 0.2 * i), x + X * l, y + Y * l, x + X * m, y + Y * m) } }
    }
    lines.forEach((l, i) => { if (!l.length) return; c.lineWidth = max(1, one * (0.6 + 0.9 * i / STEPS / q)); c.strokeStyle = GREY[i]; c.beginPath(); for (let n = 0; n < l.length; n += 4) { c.moveTo(l[n], l[n + 1]); c.lineTo(l[n + 2], l[n + 3]) } c.stroke() })
    // the nodes
    const line = max(1, round(1.05 * one)), middle = (x, y, s, f) => { c.fillStyle = f; c.fillRect(round(x - s / 2), round(y - s / 2), s, s) }
    for (const n of nodes) {
      if (n.age <= 0) continue; const s = 2 * round(n.size / 2); if (s < 2 * line) continue; const x = round(n.cx), y = round(n.cy), l = dim * lit(n) * n.out, rim = 2 * round(1.6 * one * n.out), v = clamp((0.54 + 0.34 * n.a) * (1 - 0.3 * n.waits) + 0.55 * l * (0.35 + 0.65 * n.a)), sign = soft(0.4, 0.56, n.deep), grey = GREY[min(STEPS - 1, floor(v * STEPS))]
      if (rim) middle(x, y, s + rim, "#000")
      if (sign < 1) { c.globalAlpha = 1 - sign; c.drawImage(tissue, n.i * G + ((G - min(G, s)) >> 1), n.j * G + ((G - min(G, s)) >> 1), min(G, s), min(G, s), x - s / 2, y - s / 2, s, s); if (l > 0.04) { c.globalAlpha = 0.4 * l * (1 - sign); c.globalCompositeOperation = "lighter"; c.drawImage(tissue, n.i * G + ((G - min(G, s)) >> 1), n.j * G + ((G - min(G, s)) >> 1), min(G, s), min(G, s), x - s / 2, y - s / 2, s, s); c.globalCompositeOperation = "source-over" } c.globalAlpha = 1 } // it keeps the piece of the scan it was cut from
      const f = soft(0.25, 1.4, n.age); if (f <= 0) continue; if (f < 1) c.globalAlpha = f
      if (sign < 1) { c.strokeStyle = grey; c.lineWidth = line; c.strokeRect(x - s / 2 + line / 2, y - s / 2 + line / 2, s - line, s - line) } else { middle(x, y, s, grey); if (s > 2 * line) middle(x, y, s - 2 * line, "#000") }
      const full = sign * clamp((n.a + 0.3 * l * n.a - 0.42) / 0.33); if (full > 0) { const core = 2 * round(mix(0.24, 1, full * full) * s / 2); if (core > 1) middle(x, y, full >= 0.9 ? s : min(core, s - 4 * line), grey) } // the stronger, the fuller
      if (f < 1) c.globalAlpha = 1
    }
  }
  return { draw, send, tick, edge, nodes, foot, stairs: neck, stem: stemI, tile: G, columns: across, rows: down, light, leaves: (i, j) => 0.01 + 0.17 * i / across + 0.03 * luck(j * 53 + i * G) }
}
