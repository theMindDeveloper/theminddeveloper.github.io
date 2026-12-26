// The first screen at rest: at the front of the brain in the head, tissue already turns into square cells. Concept goes on with exactly these cells (brain.js: into): same grid, same signs, same front.
// Only this small part is drawn, on a canvas of its own that belongs to the head. Everything else of the picture stays untouched.
export const REST = 0.64, SPREAD = 0.48, TONE = 1, THROUGH = 0.12 // how far the front has come in at rest, 0 to 1 (1: as on Concept); how wide it thins out and how bright its cells are, both 1 on Concept; how much of the tissue is seen between them, 0 on Concept
const A = "/assets/stage-ed049273/", CENTRE = [915, 632], clamp = (v) => Math.min(1, Math.max(0, v))
const chance = (x, y) => { const a = Math.imul(x + 4096, 1597334677), b = Math.imul(y + 4096, 3812015801); let n = Math.imul(a ^ b, 1597334677); n ^= n >>> 15; return (Math.imul(n, 2246822519) >>> 8) / 16777216 }
const EDGE = 0.05, SWAY = 0.012, LONG = 14, STEP = 70 // how softly a cell comes; how far the front breathes and in how many seconds; ms between two pictures

export async function rest(head, side, calm) {
  const load = async (n) => { const i = new Image(); i.src = A + n; await i.decode(); return i }, [json, mask] = await Promise.all([fetch(A + "head-one-brain.json").then((r) => r.json()), load("head-one-mask.webp"), side.decode()])
  const el = document.createElement("canvas"), C = el.getContext("2d"), a = json.turn.map((v) => v * 2), b = json.move, size2 = a[0] ** 2 + a[1] ** 2, across = Math.sqrt(size2) // a, b: from the head (1240 wide) to the slice
  el.className = "rest"; el.ariaHidden = "true"; head.querySelector("picture").after(el)
  const mid = [((CENTRE[0] - b[0]) * a[0] + (CENTRE[1] - b[1]) * a[1]) / size2, ((CENTRE[1] - b[1]) * a[0] - (CENTRE[0] - b[0]) * a[1]) / size2]
  const mark = head.querySelector(".tip-line circle"), ring = mark && [+mark.getAttribute("cx"), +mark.getAttribute("cy")]
  let list = [], w = 8, born = 0, on = false, timer = 0, last = 0

  /** which cells there can be. left, top, width: the head picture on the screen; u: one unit of the stage; brain: how it rests on Concept */
  function size({ left, top, width, u, phone, dpr }, brain) {
    const s = { x: 400, y: 464, k: 0.442, ...brain, ...(phone ? { x: 195, y: 190, k: 0.217, ...brain.phone } : {}) }, f = s.cells, k = width / 1240, cell = Math.max(4, Math.round(f.size * u * dpr)) / (u * dpr) / s.k // pixels of the slice
    const ox = (left + k * mid[0]) * dpr, oy = (top + k * mid[1]) * dpr, OX = Math.round(ox), OY = Math.round(oy), p = [(f.from[0] - s.x) / s.k, (f.from[1] - s.y) / s.k], d = [(f.to[0] - f.from[0]) / s.k, (f.to[1] - f.from[1]) / s.k], l = d[0] ** 2 + d[1] ** 2
    w = Math.max(4, Math.round(cell * k / across * dpr)); const per = across / k / dpr, R = Math.ceil(900 / per / w), N = 4, n = 2 * R * N, read = (draw) => { const c = Object.assign(document.createElement("canvas"), { width: n, height: n }), g = c.getContext("2d", { willReadFrequently: true }); g.imageSmoothingQuality = "high"; g.setTransform(N / w, 0, 0, N / w, R * N + (ox - OX) * N / w, R * N + (oy - OY) * N / w); draw(g); return g.getImageData(0, 0, n, n).data }
    const cos = a[0] / across, sin = -a[1] / across, scan = read((g) => { g.transform(cos / per, sin / per, -sin / per, cos / per, 0, 0); g.drawImage(side, -CENTRE[0], -CENTRE[1]) }), inside = read((g) => { const q = k * dpr; g.drawImage(mask, -mid[0] * q, -mid[1] * q, 1240 * q, 1180 * q) })
    const mean = (v, i, j) => { let t = 0; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) t += v[4 * (((j + R) * N + y) * n + (i + R) * N + x)]; return t / N / N / 255 }
    list = []; let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9
    for (let j = -R; j < R; j++) for (let i = -R; i < R; i++) {
      const X = (OX + (i + 0.5) * w - ox) * per, Y = (OY + (j + 0.5) * w - oy) * per, sx = X * cos - Y * -sin, sy = X * -sin + Y * cos // turned like the slice
      const t = ((sx - p[0]) * d[0] + (sy - p[1]) * d[1]) / l - chance(i, j) * SPREAD; if (t < (1 - REST - SWAY) * 1.5 - EDGE || mean(inside, i, j) < 0.5 || ring && Math.hypot(mid[0] + (OX + (i + 0.5) * w - ox) / k / dpr - ring[0], mid[1] + (OY + (j + 0.5) * w - oy) / k / dpr - ring[1]) < 26) continue // the circle of the hint stays on clear tissue
      const e = chance(i + 911, j - 377); list.push({ i, j, t, v: mean(scan, i, j) * 1.25, e, long: 7 + 6 * chance(i - 53, j + 71) }); x0 = Math.min(x0, i); y0 = Math.min(y0, j); x1 = Math.max(x1, i + 1); y1 = Math.max(y1, j + 1)
    }
    if (!list.length) return; for (const c of list) { c.i -= x0; c.j -= y0 }
    el.width = (x1 - x0) * w; el.height = (y1 - y0) * w; const st = el.style; st.left = `${(OX + x0 * w) / dpr - left}px`; st.top = `${(OY + y0 * w) / dpr - top}px`; st.width = `${el.width / dpr}px`; st.height = `${el.height / dpr}px`; draw()
  }
  function draw() {
    const now = performance.now() / 1000, still = calm(), come = still ? 1 : clamp((now - born) / 1.6), run = REST * (1 - (1 - come) ** 3) + (still ? 0 : SWAY * come * Math.sin((now - born) * 2 * Math.PI / LONG)), at = (1 - run) * 1.5
    const gap = Math.max(1, Math.floor(w * 0.14 + 0.5)), line = Math.max(1, Math.floor(w / 8.5 + 0.5)), dot = Math.max(1, Math.round(w * 0.18)), core = Math.max(1, Math.round(w * 0.26)), h = w - 2 * gap; C.clearRect(0, 0, el.width, el.height)
    for (const { i, j, t, v, e, long } of list) {
      const c = still ? +(t > at) : clamp((t - at) / EDGE); if (!c) continue; const x = i * w, y = j * w, middle = (s) => C.fillRect(x + ((w - s) >> 1), y + ((w - s) >> 1), s, s)
      C.globalAlpha = c * (1 - THROUGH); C.fillStyle = "#000"; C.fillRect(x, y, w, w); C.globalAlpha = c; if (v < 0.1) continue
      if (!still && e > 0.6) C.globalAlpha = c * (1 - 0.6 * (0.5 - 0.5 * Math.cos((now / long + e * 9) * 2 * Math.PI))) // two of five breathe, each in its own time
      if (v < 0.22) { C.fillStyle = "#828282"; C.globalAlpha *= TONE; middle(dot); continue }
      C.fillStyle = v < 0.4 ? "#8f8f8f" : v < 0.56 ? "#ccc" : "#ebebeb"; C.globalAlpha *= TONE
      if (v >= 0.56) { C.fillRect(x + gap, y + gap, h, h); continue }
      C.fillRect(x + gap, y + gap, h, line); C.fillRect(x + gap, y + gap + h - line, h, line); C.fillRect(x + gap, y + gap + line, line, h - 2 * line); C.fillRect(x + gap + h - line, y + gap + line, line, h - 2 * line); if (v >= 0.4) middle(core)
    }
  }
  const tick = () => { timer = 0; if (!on || document.hidden || calm()) return; if (!document.querySelector("dialog[open]")) draw(); timer = setTimeout(() => requestAnimationFrame(tick), STEP) }
  document.addEventListener("visibilitychange", () => { if (!timer) tick() })
  return {
    size, /** p: how far the way to the next screen has gone; it breathes only at rest */
    show(p, first, opacity) { el.style.visibility = !first || p > 0.02 && opacity === "" ? "hidden" : ""; el.style.opacity = opacity; const was = on; on = first && p <= 0; if (on && !was) { if (!born) born = performance.now() / 1000; draw(); if (!timer) tick() } },
  }
}
