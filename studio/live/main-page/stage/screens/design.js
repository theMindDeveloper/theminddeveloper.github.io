// System design. A narrow blueprint strip crosses the screen from the right; where it has been the brain of the last screen has become a new slice on a sheet with a grid of 10 mm, and three frames stand on it.
// The frames lift their pieces out, carry them to their places and open downwards: three classes, joined by their relations in crow's foot notation. Going on, the strip runs back to the right and the boxes become the increments.
// Everything big is drawn once and only moved afterwards.
import { soft, clamp } from "../stage.js"
import { rows, BRAIN as HOLD } from "./analysis.js" // HOLD: the brain of Requirements stands still until the strip has covered it
import { low } from "../low.js"
import { edges } from "../under.js"
// ALL PLACES, in units of the stage, from pictures/system-design/round-3/layout.json. brain: corner and scale of the slice (1760 x 1280, 0.1 mm each); box: each class when open; head: height of its picture; at: the rows, [height in the box, text];
// cuts: the lines between the compartments; foot: length and half height of the sign "many", bars: how far the two bars of "exactly one" stand off, and their half height; words: where the grid stays away from the text; strip: its width; label: how far the name of the layer stands above the box
export const PLACE = {
  desk: { brain: [20, 76, 0.4], box: [[400, 608, 270, 251], [765, 541, 270, 276], [1130, 474, 270, 276]], head: 145, cuts: [145, 181, 216], line: 1.5, pad: 14, size: [17.5, 14], label: 14, grid: [40, 20, 0], words: [780, 100, 1420, 432], strip: 56,
    at: [[[169, "View"], [204.6, "- service: Service"], [239.6, "+ render()"]], [[169, "Service"], [204.6, "- repository: Repository"], [239.6, "+ validate()"], [264.6, "+ execute()"]], [[169, "Repository"], [204.6, "- entities: Entity[]"], [239.6, "+ find(id)"], [264.6, "+ save(entity)"]]], foot: [20, 10], bars: [9, 16, 9] },
  phone: { brain: [10, 60, 0.2], box: [[20, 420, 96, 120], [147, 376, 96, 120], [274, 332, 96, 120]], head: 52, cuts: [52, 74, 97], line: 1.2, pad: 7, size: [13, 13], label: 8, grid: [20, 10, 0], words: [-20, 555, 420, 860], strip: 26,
    at: [[[67.6, "View"], [90, "- service"], [113, "+ render()"]], [[67.6, "Service"], [90, "- repository"], [113, "+ execute()"]], [[67.6, "Repository"], [90, "- entities"], [113, "+ find(id)"]]], foot: [10, 6], bars: [4.5, 8.5, 5.5] },
}
const SCAN = [[830, 70, 540, 290], [480, 570, 540, 290], [1060, 800, 540, 290]], DIM = 0.6 // the three pieces in the slice; how dark the place stays that a piece has left
const RUN = [0.02, 0.25, 1], LIFT = 0.44, OPEN = 0.22, TIE = 0.24, LONG = 0.82, BACK = [0.1, 0.96], BACK_PHONE = [0.08, 0.57, 0.52, 0.96] // seconds: the strip gathers speed between the first two and has left the window at the third; a piece travels; a box opens; a relation draws itself; the whole scene after arriving. BACK: share of the way to Engineering in which the strip runs back. On a phone both brains fill the whole width: there the strip first takes the slice away, and only then a second edge uncovers the next brain
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), LEAST = 88 // px: a box narrower than this has no room for its longest word at 13 px
const HEADER = 66 // px: the lower edge of the header on a phone, and a little air
/** the places for a window. Where the boxes would be too narrow for their words the three reach from edge to edge of the text below, and their rows are counted in px, so that no word touches a line */
export const layout = (f) => {
  let P = PLACE[f.phone ? "phone" : "desk"]; if (!f.phone) return P; if (low.on) return sideways(f)
  const [bx, by, k] = P.brain, under = (HEADER - f.top) / f.u - (by + 70 * k); if (under > 0) { const q = under / 1120; P = { ...P, brain: [bx + 880 * q, by + 1190 * q, Math.max(0.02, k - q)] } } // a short phone: the slice (70 to 1190 of its pixels) becomes a little smaller, so that it stands whole under the header
  if (P.box[0][2] * f.u >= LEAST) return P
  const u = f.u, v = (n) => n / u, [x0, x1] = edges(f), W = (x1 - x0) * u, gap = clamp(31 * u, 16, 31), w = (W - 2 * gap) / 3, size = w < 90 ? 12 : 13, row = 1.6 * size, head = P.head * u, high = head + 3 * row, y = P.box[2][1] * u, step = Math.min(44 * u, ((P.words[1] - 9) * u - high - y) / 2), q = gap / 31
  return { ...P, box: [0, 1, 2].map((i) => [x0 + v(i * (w + gap)), v(y + (2 - i) * step), v(w), v(high)]), cuts: [0, 1, 2].map((i) => v(head + i * row)), pad: v(7), size: [v(size), size], foot: [v(10 * q), v(5)], bars: [4.5 * q, 8.5 * q, 5].map(v), at: P.at.map((r) => r.map(([, text], i) => [v(head + (i + 0.5) * row + 0.35 * size), text])) }
}
/** a phone held sideways: the slice above, the three classes in one row under it, each with picture, name and the line its relation starts from. Counted in px, so that no letter is smaller than 12, then in units */
function sideways(f) {
  const u = f.u, [x0, x1] = f.room, W = x1 - x0, top = 58, H = f.h - top - 12, gap = clamp(0.075 * W, 16, 38), w = (W - 2 * gap) / 3, size = clamp(0.11 * w, 12, 15), row = 1.9 * size, head = (w * 290) / 540, high = head + 2 * row, name = 8 + size, k = Math.max(0.02, Math.min((H - high - name - 12) / 1120, W / 1560)), /* never nothing: while a phone is turned, the sizes do not fit together for a moment, and with a grid of nothing or less the drawing never ended */ y = top + H - high, q = gap / 31, v = (n) => n / u
  const by = top + (y - name - 12 - top - 1120 * k) / 2 - 70 * k, bx = W / 2 - 880 * k, X = (px) => v(x0 + px - f.left), line = (i) => head + (i + 0.5) * row + 0.35 * size, g = 100 * k
  return { brain: [X(bx), v(by - f.top), v(k)], box: [0, 1, 2].map((i) => [X(i * (w + gap)), v(y - f.top), v(w), v(high)]), head: v(head), cuts: [head, head + row, high].map(v), line: v(1.2), pad: v(Math.max(5, 0.07 * w)), size: [v(size), 12], label: v(8), grid: [v(g), X(bx % g), v((by - f.top) % g)], words: [X(W + 18), -4000, 9000, 9000], strip: v(36),
    at: PLACE.phone.at.map((r) => r.slice(0, 2).map(([, text], i) => [v(line(i)), text])), foot: [v(10 * q), v(6)], bars: [4.5 * q, 8.5 * q, 5.5].map(v) }
}
const ENDS = [(v) => [soft(0.1, 1, v), 1 - (1 - v) ** 3], (v) => [soft(0, 1, v), soft(0, 1, v)], (v) => [1 - (1 - v) ** 3, soft(0.1, 1, v)]] // three ways for a piece, [to the side, down]: first down, straight, first to the side
/** all that moves here, for a window: where the strip is, and when and on which way each piece leaves. They leave one after the other: each takes the first moment and the way on which it touches no other piece, no box and not the words */
export function moves(f) {
  const P = layout(f), [bx, by, k] = P.brain, home = SCAN.map(([x, y, w, h]) => [bx + x * k, by + y * k, w * k, h * k]), into = (f.w - f.left) / f.u + P.strip, out = -f.left / f.u - P.strip
  const strip = (t) => { const [a, b, end] = RUN, mid = (a + b) / 2, v = (into - out) / (end - mid); return into - v * (t <= a ? 0 : t < b ? (t - a) ** 2 / (2 * (b - a)) : t - mid) }
  const pass = home.map(([x]) => { let a = 0, b = RUN[2]; for (let i = 0; i < 20; i++) { const m = (a + b) / 2; strip(m) > x ? (a = m) : (b = m) } return a }), start = pass.map(() => Infinity), path = [0, 0, 0]
  /** one piece at a moment: v how far it has come, g how far its box is open, its corner, its width and height */
  const pose = (i, t) => { const a = home[i], b = P.box[i], v = clamp((t - start[i]) / LIFT), [m, y] = ENDS[path[i]](v), w = a[2] + (b[2] - a[2]) * m, g = soft(0, 1, (t - start[i] - 0.86 * LIFT) / OPEN); return { v, g, x: a[0] + (b[0] - a[0]) * m, y: a[1] + (b[1] - a[1]) * y, w, h: ((P.head + P.line / 2 + g * (b[3] - P.head - P.line / 2)) * w) / b[2] } }
  const air = 5 / f.u, hit = (a, b) => a.x < b.x + b.w + air && b.x < a.x + a.w + air && a.y < b.y + b.h + air && b.y < a.y + a.h + air, [x0, y0, x1, y1] = P.words, text = { x: x0, y: y0, w: x1 - x0, h: y1 - y0 }
  const free = (i) => { for (let t = start[i]; t < start[i] + LIFT + OPEN; t += 0.015) { const me = pose(i, t); if (hit(me, text) || home.some((_, j) => j !== i && hit(me, pose(j, t)))) return false } return true }
  for (const i of [2, 1, 0]) { find: for (let d = 0; d < 0.7; d += 0.02) for (path[i] = 0; path[i] < 3; path[i]++) { start[i] = pass[i] + d; if (free(i)) break find } if (path[i] > 2) { path[i] = 0; start[i] = pass[i] } }
  /** going on to Engineering, p of the way is done, time: seconds the next screen has had. Whoever comes back from there sees the same way backwards, evenly from the first turn of the wheel: the strip runs back to the right; the second number is the edge up to which the next brain may be seen */
  const leave = (p, time) => { const w = clamp(time / 0.3), q = (clock(p) * (1 - w) + (ARRIVED - clock(1 - p)) * w) / ARRIVED, run = (a, b) => { const c = clamp((q - a) / (b - a)); return out + (into - out) * c * (0.35 + 0.65 * c) }, [a, b, c, d] = f.phone ? BACK_PHONE : [...BACK, ...BACK]; return [run(a, b), run(c, d)] }
  return { P, home, pass, start, path, strip, pose, leave, done: Math.max(...start) + 0.86 * LIFT + 0.7 * OPEN }
}
/** the relation from box i to the next: the line, the foot at the many, the two bars at the one */
const tie = (P, i) => { const [x, y, w] = P.box[i], [X, Y] = P.box[i + 1], r = x + w, m = y + (P.cuts[1] + P.cuts[2]) / 2, o = Y + (P.cuts[0] + P.cuts[1]) / 2, [l, h] = P.foot, [p, q, t] = P.bars; return [`M${r} ${m}H${(r + X) / 2}V${o}H${X}`, `M${r} ${m - h}L${r + l} ${m}L${r} ${m + h}`, `M${X - p} ${o - t}v${2 * t}M${X - q} ${o - t}v${2 * t}`] }
/** seconds since the wheel turned, read from how far the stage has come (it follows its aim three times smoothed, 7 per second: stage.js). So the strip runs evenly from the first moment into the scene's own time */
const way = (t) => 1 - Math.exp(-7 * t) * (1 + 7 * t + 24.5 * t * t), READY = 0.96, clock = (n) => { let a = 0, b = 2; for (let i = 0; i < 16; i++) { const m = (a + b) / 2; way(m) < n ? (a = m) : (b = m) } return a }, ARRIVED = clock(READY), HOME = 0.95 // HOME: seconds in which everything goes back to where it came from, when one returns to Requirements
const kept = {}
/** the one picture of the slice, loaded once; the sheet and all pieces, here and in Engineering, are cut out of it */
const whole = (phone) => kept[+!!phone] ??= (async () => { const i = new Image(); i.src = "/assets/system-design/" + (phone ? "whole_phone_1056.webp" : "whole_desktop_1760.webp"); await i.decode(); return i })()
/** the three class boxes, for this screen and the next: open(name) gives their HTML and style, fill() puts picture and rows into them for a size */
export const LANDED = ARRIVED
export const boxes = {
  html: `<section class="class"><canvas></canvas></section>`.repeat(3),
  style: (name) => `[data-layer=${name}] .class { position: absolute; left: 0; top: 0; overflow: hidden; box-sizing: border-box; transform-origin: 0 0; border: solid #efefef; background: #000; color: #efefef; line-height: 1; white-space: nowrap; } [data-layer=${name}] .class canvas { position: absolute; object-fit: cover; object-position: 50% 0; }
      [data-layer=${name}] .class :is(b, span, u) { position: absolute; font-weight: 400; text-decoration: none; } [data-layer=${name}] .class b { left: 0; right: 0; text-align: center; font-weight: 550; } [data-layer=${name}] .class u { left: 0; right: 0; height: 1px; background: #efefef; }`,
  async fill(all, f, picture) {
    const P = layout(f), u = f.u, l = P.line * u
    all.forEach((e, i) => { const [, , w] = P.box[i], c = e.querySelector("canvas"); e.style.borderWidth = l + "px"; e.style.fontSize = Math.max(P.size[1], P.size[0] * u) + "px"; Object.assign(c.style, { left: -l + "px", top: -l + "px", width: w * u + "px", height: P.head * u + "px" }); for (const o of e.querySelectorAll("b, span, u")) o.remove()
      e.insertAdjacentHTML("beforeend", P.cuts.map((y) => `<u style="top:${y * u - l}px"></u>`).join("") + P.at[i].map(([y, text], j) => (j ? `<span style="left:${P.pad * u - l}px;` : `<b style="`) + `top:calc(${y * u - l}px - .86em)">${text}</${j ? "span" : "b"}>`).join("")) })
    if (!picture) return; const s = await whole(f.phone), q = s.width / 1760; all.forEach((e, i) => { const c = e.querySelector("canvas"), [x, y, a, b] = SCAN[i].map((v) => v * q); c.width = Math.round(a); c.height = Math.round(b); c.getContext("2d", { alpha: false }).drawImage(s, x, y, a, b, 0, 0, c.width, c.height) })
  },
}
export default {
  brain: HOLD,
  length: LONG,
  async load({ layer, words, phone }) {
    layer.insertAdjacentHTML("beforeend", `<style>${boxes.style("design")}
      [data-layer=design] :is(.sheet, .plan) { position: absolute; left: 0; top: 0; height: 100%; overflow: hidden; } [data-layer=design] .sheet { width: 100%; background: #000; } [data-layer=design] .in, [data-layer=design] .in > canvas { position: absolute; left: 0; top: 0; }
      [data-layer=design] .left { position: absolute; box-sizing: border-box; background: rgb(0 0 0 / ${DIM}); border: 1px solid #8a8a8a; } [data-layer=design] .card { position: absolute; left: 0; top: 0; background: #191919; border-radius: calc(6 * var(--u)); } [data-layer=design] .plan { background: #191919; } [data-layer=design] .plan::after { content: ""; position: absolute; inset: 0; border: solid #a8a8a8; border-width: 0 1px; }
      [data-layer=design] svg { position: absolute; left: 0; top: 0; width: 100%; height: 100%; overflow: visible; fill: none; stroke: #efefef; } [data-layer=design].go :is(.sheet, .in, .plan, .class) { will-change: transform; }
      .words .layers { position: absolute; left: 0; top: 0; margin: 0; padding: 0; list-style: none; } .words .layers li { position: absolute; left: 0; top: 0; color: #a8a8a8; font-size: max(14px, 17.5 * var(--u)); line-height: 1; white-space: nowrap; }
      @media (max-aspect-ratio: 1/1), (max-width: 480px) { .words .layers li { font-size: max(13px, 14 * var(--u)); } } @media (max-width: 480px) and (max-height: 600px) { .stage .words[data-screen=design]:lang(de) { top: calc(calc(50 * var(--one)) + 134 * var(--u)) !important; } }
      @media (min-aspect-ratio: 1/1) and (min-width: 481px) and (max-width: 720px) and (max-height: 480px) { .stage .words[data-screen=design]:lang(de) h2 { font-size: 18px; } }
      [data-layer=design] .rest { position: absolute; left: 0; top: 0; width: 100%; height: 100%; background: #000; } [data-layer=design] .rest::before { content: ""; position: absolute; left: -1px; top: 0; width: 1px; height: var(--line, 100%); background: #a8a8a8; }
    </style><i class="card"></i><i class="card"></i><div class="rest"></div><div class="sheet"><div class="in"><canvas></canvas><i class="left"></i><i class="left"></i><i class="left"></i></div></div><svg aria-hidden="true"><g><path pathLength="1"/><path/><path/></g><g><path pathLength="1"/><path/><path/></g></svg>${boxes.html}<div class="plan"><div class="in"><canvas></canvas></div></div>`)
    const $ = (s) => [...layer.querySelectorAll(s)], [sheet] = $(".sheet"), [plan] = $(".plan"), [rest] = $(".rest"), [inSheet, inPlan] = $(".in"), [paper, print] = $(".in > canvas"), all = $(".class"), left = $(".left"), cards = $(".card"), ties = $("g"), names = [...words.querySelectorAll(".layers li")]
    const d = new Path2D((await (await fetch(new URL("./design-lines.json", import.meta.url))).json()).d); let F, P, M, home, small, scan, kept = false, o = [0, 0], shift = [0, 0, 0]
    const take = async (p) => { small = p; scan = await whole(p) }; await take(phone())
    const X = (x) => F.left + x * F.u, Y = (y) => F.top + y * F.u, at = (e, x, y, s) => (e.style.transform = `translate(${x}px,${y}px)` + (s ? ` scale(${s})` : ""))
    /** the sheet behind the strip, and the blueprint in it: each drawn once, on whole pixels of the window */
    function draw() {
      if (!kept || !F) return
      const { w, h, dpr, u } = F, [bx, by, k] = P.brain, [g, gx, gy] = P.grid, on = (v) => Math.round(v * dpr) / dpr, px = Math.max(1, Math.round(dpr)) / dpr, [a, b, c, e] = P.words
      const open = (canvas, ground) => { canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr); canvas.style.width = w + "px"; canvas.style.height = h + "px"; const C = canvas.getContext("2d", { alpha: false }); C.scale(dpr, dpr); C.fillStyle = ground; C.fillRect(0, 0, w, h); return C }
      const grid = (C, colour, free) => { C.fillStyle = colour; const x0 = Math.ceil((-F.left / u - gx) / g), y0 = Math.ceil((-F.top / u - gy) / g), inside = (v, p, q) => v > p && v < q, A = [Math.floor((a - gx) / g) * g + gx, Math.floor((b - gy) / g) * g + gy, Math.ceil((c - gx) / g) * g + gx, Math.ceil((e - gy) / g) * g + gy]
        for (let i = x0, x; X((x = gx + i * g)) < w; i++) { if (free && inside(x, A[0], A[2])) { C.fillRect(on(X(x)), 0, px, on(Y(A[1]))); C.fillRect(on(X(x)), on(Y(A[3])), px, h) } else C.fillRect(on(X(x)), 0, px, h) }
        for (let i = y0, y; Y((y = gy + i * g)) < h; i++) { if (free && inside(y, A[1], A[3])) { C.fillRect(0, on(Y(y)), Math.max(0, on(X(A[0]))), px); C.fillRect(on(X(A[2])), on(Y(y)), w, px) } else C.fillRect(0, on(Y(y)), w, px) } }
      const S = open(paper, "#000"); S.imageSmoothingQuality = "high"; S.drawImage(scan, X(bx), Y(by), 1760 * k * u, 1280 * k * u); S.globalCompositeOperation = "lighten"; grid(S, "#1b1b1b", true); S.globalCompositeOperation = "source-over"
      const B = open(print, "#191919"); grid(B, "#4a4a4a"); B.save(); B.translate(X(bx), Y(by)); B.scale(k * u, k * u); B.lineWidth = 1.2 / k / (low.on ? u : 1); B.strokeStyle = "#efefef"; B.lineJoin = "round"; B.stroke(d); B.restore(); B.strokeStyle = "#efefef"; B.lineWidth = px; for (const r of home) B.strokeRect(X(r[0]), Y(r[1]), r[2] * u, r[3] * u)
      B.fillStyle = "#a8a8a8"; B.font = `400 ${F.phone ? 9 : Math.max(9, 11 * u)}px "Zalando Sans Variable", "Zalando Sans", sans-serif`; for (let i = 1; i < 60; i++) for (let j = 0; j < 9; j++) { B.save(); B.translate(X(gx + i * g) - 4, Y(gy + (j * 3 + (i % 3) + 1) * g) - 5); B.rotate(-Math.PI / 2); B.fillText(String((j * 3 + (i % 3) + 1) * 10), 0, 0); B.restore() } // every line of the grid is 10 mm from the next; its height stands at it
    }
    return {
      /** both papers are as large as the window: they are drawn again when the stage comes near */
      slow: true, keep(on) { kept = on; if (on) draw(); else for (const c of [paper, print]) c.width = c.height = 0 },
      size(f) {
        F = f; M = moves(f); ({ P, home } = M); const u = f.u, fresh = small !== f.phone; if (fresh) take(f.phone).then(draw, () => {})
        draw(); boxes.fill(all, f, true)
        rest.style.setProperty("--line", Y(524) + "px"); for (const e of [inSheet, inPlan]) { e.style.width = f.w + "px"; e.style.height = f.h + "px" } Object.assign(plan.style, { width: P.strip * u + "px", top: (low.on ? -f.h : 0) + "px", height: (low.on ? 3 : 1) * f.h + "px" }); inPlan.style.top = (low.on ? f.h : 0) + "px" // on a phone held sideways the layer is scaled on the way: the strip is longer there, so that no end of it shows
        home.forEach(([x, y, w, h], i) => { Object.assign(left[i].style, { left: X(x) + "px", top: Y(y) + "px", width: w * u + "px", height: h * u + "px" }); all[i].style.width = P.box[i][2] * u + "px" })
        const a = low.on ? low.field("analysis", document.querySelector(".words[data-screen=analysis]"), f) : f // a phone held sideways: Requirements has a unit of its own
        rows(a).card.forEach(([x, y, w, h], i) => { at(cards[i], a.left + x * a.u, a.top + y * a.u); cards[i].style.width = w * a.u + "px"; cards[i].style.height = h * a.u + "px" })
        const q = words.getBoundingClientRect(), r = layer.parentElement.getBoundingClientRect(); o = [q.left - r.left, q.top - r.top]; for (const n of names) { n.style.left = n.style.top = 0; n.style.fontSize = low.on ? P.size[0] * u + "px" : "" }
        const close = low.on && names.some((n, i) => i < 2 && (P.box[i + 1][0] - P.box[i][0]) * u - n.offsetWidth < 14); shift = names.map((n, i) => (close ? (P.box[i][2] * u - n.offsetWidth) / 2 : 0)) // sideways the names stand in one row: where a long one comes close to the next, each stands over the middle of its box
        ties.forEach((e, i) => { e.setAttribute("transform", `translate(${f.left} ${f.top}) scale(${u})`); e.style.strokeWidth = P.line; [...e.children].forEach((p, j) => p.setAttribute("d", tie(P, i)[j])); e.children[0].style.strokeDasharray = "1 1" })
      },
      show({ near, time, other, otherTime }) {
        const on = other === "engineering", from = other === "analysis", w = time / LONG, t = on ? ARRIVED + time : Math.min(ARRIVED, clock(near)) * (1 - w) + (ARRIVED + LONG) * clamp(1 - clock(1 - near) / HOME) * w, gone = t >= RUN[2] && !on
        const [x, next] = on ? M.leave(1 - near, otherTime) : [M.strip(t), 0] // going on, the strip runs back to the right and takes the sheet away; behind it the next brain is already turning
        if (low.on && from) layer.style.transform = "" // this layer has nothing in common with Requirements: it stands still from the first moment
        layer.classList.toggle("go", near < 1 || time < LONG); const edge = gone ? 0 : clamp(X(x), 0, F.w); rest.style.visibility = on && F.phone ? "" : "hidden"; at(rest, clamp(X(next), 0, F.w + 1), 0); if (low.on) rest.style.setProperty("--line", next < P.words[0] ? Y(524) + "px" : "0"); /* the edge ends where the paper ends, never on the words */ at(sheet, edge, 0); at(inSheet, -edge, 0)
        const c = from ? 1 - soft(0, 0.14, t) : 0; for (const e of cards) { e.style.opacity = c; e.style.visibility = c > 0 ? "" : "hidden" } // the cards of the requirements go with their words
        plan.style.visibility = gone ? "hidden" : ""; const sx = X(x - P.strip / 2); at(plan, sx, 0); at(inPlan, -sx, 0)
        // the frames stand where the strip has been; then each lifts its piece out, first down, then to the side: below the words. There the box opens downwards
        home.forEach((a, i) => {
          const { v, w, h, x: rx, y: ry } = M.pose(i, t), r = [rx, ry], bw = P.box[i][2], s = w / bw, e = all[i], cut = (X(x) - X(r[0])) / s, seen = !on && (gone || cut < bw * F.u)
          e.style.visibility = seen ? "" : "hidden"; left[i].style.visibility = on || seen ? "" : "hidden"; left[i].style.opacity = clamp(v * 5); names[i].style.opacity = on ? soft(0.8, 0.96, near) : soft(0.6, 1, v)
          at(names[i], X(r[0]) - o[0] + shift[i], Y(r[1] - P.label) - o[1]); names[i].style.translate = "0 -82%"; if (!seen) return
          at(e, X(r[0]), Y(r[1]), s); e.style.height = (h / s) * F.u + "px"; e.style.clipPath = gone || cut <= 0 ? "" : `inset(0 0 0 ${cut}px)`; e.style.background = v > 0 ? "" : "none"; e.children[0].style.opacity = v > 0 ? 1 : 0
        })
        // the relations: the foot at the many, the line, the two bars at the one
        ties.forEach((e, i) => { const g = Math.min(on ? soft(0.84, 0.98, near) : 1, clamp((t - M.done - i * 0.07) / TIE)), [l, foot, bars] = e.children; e.style.visibility = g > 0 ? "" : "hidden"; foot.style.opacity = soft(0, 0.2, g); l.style.strokeDashoffset = 1 - soft(0.05, 0.85, g); bars.style.opacity = soft(0.8, 1, g) })
      },
    }
  },
}
