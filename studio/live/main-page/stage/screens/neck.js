// The neck under the brain of "Minds and machines". It belongs to the brain: it comes with it, stays under it and goes with it. minds.js lays its canvas over that of the brain.
// The border of the slider passes through both at the same place. Left of it the neck is tissue. Right of it the cord goes on as a net, tied to the nodes of the brain above, and bone and discs are the square cells of the spine in Infrastructure, in the grey of what they lie on.
//   const n = column({ web, tissue, wide, cell, neck, back, spine })   web: what network() gave back; tissue, wide: its brain; cell: side of a cell; neck, back: the pictures; spine: SPINE of infrastructure.js. All in pixels of the canvas
//   n.x, n.y, n.width, n.height                                       where its canvas lies, counted from the corner of the brain
//   n.bone                                                            the line where the bone begins
//   n.keep(on)                                                        false: its tissue gives its memory away; true: it is there again
//   n.draw(ctx, { p, gone, low, melt, one })                          p, gone: as for the brain; low: where it ends, its last "melt" pixels go out in cells
const { round, floor, ceil, min, max, abs, hypot } = Math, clamp = (v, a = 0, b = 1) => min(b, max(a, v)), mix = (a, b, t) => a + (b - a) * t, soft = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t) }
const luck = (x, y) => { let n = Math.imul(Math.imul(x + 4096, 1597334677) ^ Math.imul(y + 4096, 3812015801), 1597334677); n ^= n >>> 15; return (Math.imul(n, 2246822519) >>> 8) / 16777216 }, grey = (v) => { const g = round(v); return `rgb(${g} ${g} ${g})` }
const W = 1218, JOIN = [632, 965], WIDE = 244, MORE = 900, BONE = 603 // the picture of the brain; the point in it that lies on "join" of the neck; how far bone reaches from the middle, at most; how many lines of the back follow below the neck; at which line of the neck the bone begins, with the first disc

export function column({ web, tissue, wide, cell: q, neck, back, spine, like }) { // like: the same column in a smaller canvas; this one takes its cells and places from it
  const k = wide / W, G = web.tile, [i0, i1] = web.stem, left = JOIN[0] - spine.join[0], top = JOIN[1] - spine.join[1], MID = left + spine.cord, under = top + spine.neck.size[1] - spine.neck.lap // in pixels of the brain's picture: corner of the neck, middle of the cord, first line of the back
  const x0 = like ? like.x * q / like.cell : round((MID - WIDE) * k), y0 = (web.foot - max(...web.stairs) - 4) * G, columns = like?.columns ?? ceil(2 * WIDE * k / q), rows = like?.rows ?? ceil(((under + MORE) * k - y0) / q), width = columns * q, height = rows * q, middle = MID * k - x0
  // all of it as tissue, once
  const body = Object.assign(document.createElement("canvas"), { width, height }), B = body.getContext("2d"); B.imageSmoothingQuality = "high"
  const lay = (im, size, y, from, high) => { const s = im.naturalWidth / size[0]; B.drawImage(im, (spine.cord - WIDE) * s, from * s, 2 * WIDE * s, high * s, (MID - WIDE) * k - x0, y * k - y0, 2 * WIDE * k, high * k) }
  const fill = () => { B.imageSmoothingQuality = "high"; const o = max(2, round(G / 8)); for (let i = i0; i <= i1; i++) { const t = (web.foot - web.stairs[i]) * G - o, h = tissue.height - t; B.drawImage(tissue, i * G - o, t, G + 2 * o, h, i * G - o - x0, t - y0, G + 2 * o, h) } // it laps a little over the brain, or a dark line would show between the two
  lay(back, spine.body.size, under, 0, MORE); lay(neck, spine.neck.size, top, 0, spine.neck.size[1]) }; fill()
  // and read once: how bright each cell is
  const M = 4, small = Object.assign(document.createElement("canvas"), { width: columns * M, height: rows * M }), S = small.getContext("2d", { willReadFrequently: true }); S.imageSmoothingQuality = "high"; S.drawImage(body, 0, 0, small.width, small.height); const { width: sw, height: sh } = small, d = S.getImageData(0, 0, sw, sh).data; small.width = small.height = 0; const light = new Float32Array(columns * rows)
  for (let y = 0, i = 0; y < sh; y++) for (let x = 0; x < sw; x++, i += 4) light[floor(y / M) * columns + floor(x / M)] += d[i] * d[i + 3] / 65025 / M / M
  const cordAt = (y) => (y < top + 188 ? 200 : y < top + BONE ? 120 : 70) // how far the cord reaches from the middle at most: above the first disc nothing else is there, and the stem is wider
  const cells = like?.cells ?? Array.from({ length: rows }, (_, j) => Array.from({ length: columns }, (_, i) => { const v = light[j * columns + i], cord = abs((i + 0.5) * q - middle) / k < cordAt((y0 + (j + 0.5) * q) / k); return v < (cord ? 0.09 : 0.2) ? null : { i, j, v, cord, knot: cord && j % 2 === 0 && (i + j / 2) % 2 === 0, tone: clamp(12 + v * 250, 84, 186), a: luck(i, j), b: luck(i + 57, j) } }))

  if (!like) { const bone = (i, j) => cells[j]?.[i] && !cells[j][i].cord, alone = cells.flat().filter((n) => n && !n.cord && bone(n.i - 1, n.j) + bone(n.i + 1, n.j) + bone(n.i, n.j - 1) + bone(n.i, n.j + 1) < 2); for (const n of alone) cells[n.j][n.i] = null } // no loose cells beside the bone

  function draw(c, { p, gone = 0, low = height, melt = 0, one = 1 }) {
    c.clearRect(0, 0, width, height); const E = web.edge(p) * wide - x0, knots = new Map(), full = [], line = max(1, round(1.05 * one)), last = min(rows, ceil(low / q) + 1)
    for (let j = 0; j < last; j++) {
      const y = j * q, e = melt ? (y + q / 2 - low + melt) / melt : -1, border = clamp(ceil((E + (luck(11, j) - 0.5) * 1.5 * q) / q), 0, columns) // every line ends at another place, without holes
      if (gone === 0 && e <= 0) { if (border) c.drawImage(body, 0, y, border * q, q, 0, y, border * q, q); for (let i = border; i < columns; i++) { const n = cells[j][i]; if (n) n.knot ? knots.set(j * columns + i, { n, stay: 1 }) : n.cord || full.push({ n, stay: 1 }) } continue }
      for (let i = 0; i < columns; i++) {
        const n = cells[j][i], digital = i >= border, x = (x0 + i * q) / wide, stay = gone ? 1 - soft(0, 0.07, gone - 0.01 - (digital ? 0.07 : 0) - 0.17 * x - 0.03 * luck(i, j + 53)) : 1 // it goes in the same sweep as the brain
        if (stay <= 0 || (e > 0 && (e > 1 || !n || n.b < 1.5 * e - 0.55))) continue
        if (digital ? n?.knot : false) knots.set(j * columns + i, { n, stay }); else if (digital ? n && !n.cord : n && e > 0 && n.a < 1.7 * e) full.push({ n, stay }); else if (!digital) { const s = 2 * round(q * stay / 2), o = (q - s) >> 1; if (s) c.drawImage(body, i * q + o, y + o, s, s, i * q + o, y + o, s, s) }
      }
    }
    // the net of the cord: every knot is tied to those of the next line, and the uppermost to the nearest nodes of the brain
    const at = (n) => [(n.i + 0.5) * q, (n.j + 0.5) * q], tie = (a, b, s) => { if (s < 0.5) return; c.moveTo(...a); c.lineTo(...b) }; c.strokeStyle = "#6a6a6a"; c.lineWidth = max(1, 0.8 * one); c.beginPath()
    for (const { n, stay } of knots.values()) for (const s of [-1, 1]) { const o = knots.get((n.j + 2) * columns + n.i + s); if (o && n.i + s >= 0 && n.i + s < columns) tie(at(n), at(o.n), min(stay, o.stay)) }
    const high = [...knots.values()].filter(({ n }) => !knots.has((n.j - 2) * columns + n.i - 1) || !knots.has((n.j - 2) * columns + n.i + 1)); for (const o of web.nodes) { if (!(o.out > 0.6) || !(o.stay > 0.5)) continue; const x = o.cx - x0, y = o.cy - y0; if (x < 0 || x > width || y < 0) continue; const near = high.map((h) => { const [X, Y] = at(h.n); return [hypot(X - x, Y - y), X, Y, h.stay] }).filter((h) => h[0] < 105 * k).sort((a, b) => a[0] - b[0]).slice(0, 2); for (const [h, X, Y, s] of near) { const r = min(0.9, (o.size * 0.62) / h); tie([x + (X - x) * r, y + (Y - y) * r], [X, Y], s) } }
    c.stroke()
    for (const { n, stay } of knots.values()) { const [x, y] = at(n), s = 2 * round(q * 0.74 * stay / 2), box = (r, f) => { c.fillStyle = f; c.fillRect(round(x - r / 2), round(y - r / 2), r, r) }; if (s < 2 * line) continue; const tone = grey(120 + 90 * clamp(n.v * 1.6)); box(s + 2 * line, "#000"); box(s, tone); box(s - 2 * line, "#000"); const core = 2 * round(s * clamp(n.v * 1.5 - 0.12, 0, 0.6) / 2); if (core > 1) box(core, tone) }
    for (const { n, stay } of full) { const s = round(q * 0.74 * stay), o = round((q - s) / 2); if (s < 1) continue; c.fillStyle = grey(n.tone); c.fillRect(n.i * q + o, n.j * q + o, s, s) }
  }
  return { x: x0, y: y0, width, height, bone: (top + BONE) * k - y0, cell: q, columns, rows, cells, draw, keep(on) { body.width = on ? width : 0; body.height = on ? height : 0; if (on) fill() } }
}
