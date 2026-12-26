// The net in the brain. In the middle stands the index; every topic hangs on it, every note on its topic, every part on its entry. So all of it is one connected thing.
// A topic is a small island: one larger box with smaller ones round it on short thin lines. What lies further back is darker. Every box is something one can open.
// Drawn into a colour and a depth texture, which the brain takes in: so tissue really lies in front of a box or behind it.
import { clamp, smooth, mix } from "./camera.js"
const VS = `#version 300 es
layout(location=0) in vec3 p; layout(location=1) in vec4 e; layout(location=2) in vec4 c; out vec4 q; out vec4 col; void main(){ gl_Position = vec4(p, 1.); q = e; col = c; }`
// q: pixels along the strip, across it, half its width, its length. So every edge is one clean pixel soft, at every distance.
const FS = `#version 300 es
precision highp float; in vec4 q; in vec4 col; uniform float wide; uniform vec4 corner; out vec4 o; void main(){ if (wide > .5) { o = vec4(0); return; }  float d = min(min(q.x, q.w - q.x), q.z - abs(q.y)), box = step(1.5, col.a), a = clamp(d + .5, 0., 1.) * (col.a - 2. * box); vec2 k = max(vec2(gl_FragCoord.x - corner.x, corner.y - gl_FragCoord.y), 0.); a *= mix(1., smoothstep(0., corner.z, length(k)), corner.w); if (a < .02) discard; o = vec4(col.rgb * mix(1., clamp(d - .5, 0., 1.), box) * a, a); } // a box has one black pixel around it`
const KIND = { part: 0, note: 1, topic: 2, entry: 3, index: 4 }, WIDE = [6.8, 6.8, 15.5, 6.8, 23], MOST = [19, 19, 32, 19, 44], TONE = [1, 1, 1, 1, 1] // px in the middle of the brain, seen as a whole; the most px close up; brightness
// What the tissue can never take away, near and far: a part of every box and line lies over the picture as well. So an island stays an island behind any fold
const FLOOR = [[0.62, 0.4], [0.9, 0.68], [0.97, 0.84], [0.93, 0.74], [1, 0.95]], THREAD = [0.5, 0.3]
const QUIET = 0.36, KIN = 0.8, LINE = 0.7, LIT = 0.95, LINE_CALLED = 0.8, LINE_QUIET = 0.2, ROUND = 0.66, LINE_ROUND = 0.45 /* the neighbours when one stands inside an island */ // boxes that are not called, those of other topics that are joined to a called one; lines at rest, called, not called
const DARK = 0.19 // a box that was not found: its place can still be seen, and pointed at
const SPOKE = 0.4, SPOKE_QUIET = 0.14, LONG = 0, FULL_ISLAND = 16 // the lines from the index to the topics: quieter than those of an island. LONG: lines from island to island at rest. From so many boxes on an island shows only its own order at rest, no cross connections
const FULL = `#version 300 es
out vec2 p; void main(){ p = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2.; gl_Position = vec4(p * 2. - 1., 0, 1); }`
const COPY = `#version 300 es
precision highp float; uniform sampler2D t; in vec2 p; out vec4 o; void main(){ o = texture(t, p); }`
export function createGraph(gl, data) {
  // the large boxes of the topics are things of their own, after the notes, and the index is the last one: [...notes, ...topics, index]. As a "topic" the index has the number after the last topic
  const real = data.notes.length, TOPICS = data.topics.length, index = real + TOPICS, centre = (t) => data.notes.find((n) => n.id === t.centre) ?? data.notes.find((n) => n.topic === t.id), notes = [...data.notes, ...data.topics.map((t) => { const [x, y, z] = t.at ?? (({ x, y, z }) => [x, y, z])(centre(t)); return { id: "topic:" + t.id, topic: t.id, title: "", x, y, z, size: 3, links: [] } }), (([x, y, z]) => ({ id: "index", topic: "index", title: "", x, y, z, size: 3, links: [] }))(data.index.at)], id = new Map(notes.map((n, i) => [n.id, i])), topicOf = new Map(data.topics.map((t, i) => [t.id, i]))
  const N = notes.length, kind = notes.map((n, i) => (i === index ? KIND.index : i >= real ? KIND.topic : n.kind === "part" || n.kind === "page" ? KIND.part : n.kind === "entry" ? KIND.entry : KIND.note)), at = notes.map((n) => [n.x, n.y, n.z]), hub = notes.map((n, i) => (i === index ? index : id.get("topic:" + n.topic))), T_ = notes.map((n, i) => (i === index ? TOPICS : topicOf.get(n.topic)))
  /** what a box hangs on: a part on its entry, a note on its topic, a topic on the index, or on the topic it is a part of */
  const up = notes.map((n, i) => (i === index ? -1 : i >= real ? id.get("topic:" + data.topics[i - real].parent) ?? index : id.get(n.parent) ?? hub[i]))
  const near = notes.map((n) => new Set((n.links ?? []).map((l) => id.get(l)).filter((i) => i !== undefined))); up.forEach((u, i) => i < real && u !== hub[i] && near[i].add(u)); near.forEach((s, a) => s.forEach((b) => { near[b].add(a) })); near.forEach((s, i) => { s.delete(i) })
  const links = up.flatMap((u, i) => (u >= 0 ? [[i, u]] : [])), order_ = links.length; near.forEach((s, a) => s.forEach((b) => { if (a < b && up[a] !== b && up[b] !== a) links.push([a, b]) })) // first the order (who hangs on whom), then the connections between texts
  near[index] = new Set(data.topics.map((_, i) => real + i).filter((i) => up[i] === index))
  // which connections stay away until one points at something: those from island to island, and in a full island all that are not its order
  const many = data.topics.map((t) => data.notes.filter((n) => n.topic === t.id).length), far = new Uint8Array(links.length); { let n = 0; for (const [k, l] of links.map(([a, b], k) => [k, k < order_ ? 0 : T_[a] === T_[b] ? (many[T_[a]] > FULL_ISLAND || data.hidden?.has(notes[a].id + " " + notes[b].id) ? 1e9 : 0) : Math.hypot(...at[a].map((v, j) => v - at[b][j]))]).sort((a, b) => a[1] - b[1])) if (l && !(l < 1e9 && n++ < LONG)) far[k] = 1 }
  const spoke = (j) => links[j][0] >= real && links[j][1] >= real, REST = links.map((_, j) => (far[j] ? 0 : spoke(j) ? SPOKE : LINE))
  const lines = [], bright = Float32Array.from(REST), wish = bright.slice() // bright: how strong a line is now; wish: how strong it shall be
  const spots = notes.map(() => [0, 0, 0, 0, 0]), ground = notes.map(() => [0, 0, 0, 0, 0]), half = notes.map(() => [0, 0]), whole = new Float32Array(N) /* half as wide as it is, bright or dark: so nothing moves when something lights up */, lift = new Float32Array(N).fill(1), want = new Float32Array(N).fill(1), clear = new Float32Array(N) /* 1: called, no tissue may veil it */, order = notes.map((_, i) => i)
  const program = (a, b) => { const pr = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, a], [gl.FRAGMENT_SHADER, b]]) { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(x)); gl.attachShader(pr, x) } gl.linkProgram(pr); return pr }
  const pr = program(VS, FS), copy = program(FULL, COPY), wide = gl.getUniformLocation(pr, "wide"), cornerAt = gl.getUniformLocation(pr, "corner"), none = gl.createVertexArray()
  const max = (N * 3 + 6 + links.length * 14) * 6, buf = new Float32Array(max * 11), vb = gl.createBuffer(), va = gl.createVertexArray(), T = {}, F = {}; let W = 0, H = 0, n = 0
  gl.bindVertexArray(va); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, buf.byteLength, gl.DYNAMIC_DRAW); for (const [i, size, off] of [[0, 3, 0], [1, 4, 12], [2, 4, 28]]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, size, gl.FLOAT, false, 44, off) } gl.bindVertexArray(null)
  // three pictures: what the tissue veils (seen), the depth it reads, a little wider than the lines because its rays are coarser than a line (trace), and the part that always stays (over)
  function size(w, h) { W = w; H = h; for (const k in T) gl.deleteTexture(T[k]); for (const k in F) gl.deleteFramebuffer(F[k])
    const make = (a, b, c, f) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, a, w, h, 0, b, c, null); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, f], [gl.TEXTURE_MAG_FILTER, f], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return t }, colour = () => make(gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, gl.LINEAR), depth = () => make(gl.DEPTH_COMPONENT24, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, gl.NEAREST)
    T.seen = colour(); T.over = colour(); T.depth = depth(); T.trace = depth(); T.blank = colour()
    for (const [k, c, d] of [["seen", T.seen, T.depth], ["over", T.over, T.depth], ["trace", T.blank, T.trace]]) { F[k] = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, F[k]); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, c, 0); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, d, 0) } gl.bindFramebuffer(gl.FRAMEBUFFER, null) }
  /** a strip from a to b (px), half as wide as t, as strong as a at its start and a1 at its end */
  function strip(ax, ay, az, bx, by, bz, t, c, a, a1, w, h) { let dx = bx - ax, dy = by - ay; const l = Math.hypot(dx, dy); if (l < 0.01 || n + 6 > max) return; dx /= l; dy /= l; const g = t + 1, X = (x) => (x / w) * 2 - 1, Y = (y) => 1 - (y / h) * 2, v = (x, y, z, s, u) => { buf.set([X(x), Y(y), z * 2 - 1, u, s, t, l, c[0], c[1], c[2], u < 0 ? a : a1], n * 11); n++ }
    const p = [[ax - dx + dy * g, ay - dy - dx * g, az, g, -1], [ax - dx - dy * g, ay - dy + dx * g, az, -g, -1], [bx + dx + dy * g, by + dy - dx * g, bz, g, l + 1], [bx + dx - dy * g, by + dy + dx * g, bz, -g, l + 1]]
    for (const i of [0, 1, 2, 2, 1, 3]) v(p[i][0], p[i][1], p[i][2], p[i][3], p[i][4]) }
  const named = new Uint8Array(N), aside = notes.map(() => [0, 0]), out = { signs: [] } // named: its name is on the screen. aside: how far a box steps away from others that stand on the same place of the screen, px. signs: where the names of the topics stand, measured from their boxes
  const heavy = (i) => [1, 6, 1e6, 12, 1e7][kind[i]], REACH = 26
  /** boxes never stand on each other: small ones make room for large ones */
  function spread(w, h, e) { const v = []; for (let i = 0; i < N; i++) { const s = spots[i]; if (s[2] > 4 && want[i] > 0.1 && s[0] > -40 && s[0] < w + 40 && s[1] > -40 && s[1] < h + 40) v.push(i) } let moves = false
    v.sort((a, b) => spots[a][0] - spots[b][0]); const T = v.map((i) => [spots[i][0], spots[i][1], whole[i], heavy(i)])
    for (let k = 0; k < 7; k++) for (let a = 0; a < v.length; a++) { const p = T[a]; for (let b = a + 1; b < v.length; b++) { const q = T[b], dx = q[0] - p[0]; if (dx > 60) break; const need = p[2] + q[2] + (w < 600 ? 1 : 3), dy = q[1] - p[1], ox = need - Math.abs(dx), oy = need - Math.abs(dy); if (ox <= 0 || oy <= 0) continue; const m = q[3] / (p[3] + q[3]); if (ox < oy) { const d = dx < 0 ? -ox : ox; p[0] -= d * m; q[0] += d * (1 - m) } else { const d = dy < 0 ? -oy : oy; p[1] -= d * m; q[1] += d * (1 - m) } }
      if (p[3] < 1e6) for (const r of out.signs) { const s = spots[r[4]], u = p[2] + 2, a0 = p[1] - (s[1] + r[1] - u), b0 = s[1] + r[3] + u - p[1]; if (p[0] > s[0] + r[0] - u && p[0] < s[0] + r[2] + u && a0 > 0 && b0 > 0) p[1] += a0 < b0 ? -a0 : b0 } } // and none stands under the name of a topic
    v.forEach((i, k) => { for (const j of [0, 1]) { const d = clamp(T[k][j] - spots[i][j], -REACH, REACH) - aside[i][j]; if (Math.abs(d) < 0.05) aside[i][j] += d; else { aside[i][j] += d * e; moves = true } spots[i][j] += aside[i][j] } }); return moves }
  /** what is called: a topic (topic: chosen, point: pointed at), a note (hover), the note one reads (open), or nothing. close: topics so near that their notes say their names */
  function light({ topic = -1, point = -1, hover = -1, open = -1, close = [], found = null }) {
    if (found && open < 0) { // somebody looks for something: what was found is bright with its name, and the lines between the found ones stay; all others go dark. The one pointed at comes on top
      const lit = (i) => i === hover || found.has(i)
      for (let i = 0; i < N; i++) want[i] = i === hover ? 1.6 : found.has(i) ? 1.2 : DARK
      return links.forEach(([a, b], j) => { wish[j] = lit(a) && lit(b) ? (a === hover || b === hover ? LIT : LINE_CALLED) : 0.05 }) }
    const one = open >= 0 ? open : hover >= 0 && hub[hover] !== hover ? hover : -1, k = one >= 0 ? -1 : hover >= 0 ? T_[hover] : point >= 0 ? point : topic, some = one >= 0 || k >= 0, quiet = topic >= 0 && k === topic ? ROUND : QUIET, thin = quiet === ROUND ? LINE_ROUND : LINE_QUIET
    const way = new Set(); for (let i = one >= 0 ? one : k >= 0 && k < TOPICS ? real + k : -1; i >= 0; i = up[i]) way.add(i) // from what is called up to the index: its place in the whole
    const all_ = k === TOPICS && !(topic >= 0) // the index is pointed at: all topics step forward
    for (let i = 0; i < N; i++) want[i] = one >= 0 ? (i === one ? (open >= 0 ? 2 : 1.6) : near[one].has(i) ? (open >= 0 ? 1.5 : 1.06) : way.has(i) ? 1 : QUIET) : all_ ? (i === index ? 1.6 : i >= real ? 1.02 : KIN) : k >= 0 ? (T_[i] === k ? (i === hover ? 1.6 : 1.06) : i === index ? 1 : i < real && [...near[i]].some((j) => T_[j] === k) ? KIN : quiet) : close[T_[i]] ? 1.06 : 1
    links.forEach(([a, b], j) => { const s = spoke(j); wish[j] = !some ? REST[j] : one >= 0 ? (a === one || b === one ? LIT : way.has(a) && way.has(b) ? LINE : far[j] ? 0 : s ? SPOKE_QUIET : LINE_QUIET) : all_ ? (s ? LINE_CALLED : far[j] ? 0 : LINE_QUIET * 1.6) : s ? (a === real + k ? LINE_CALLED : SPOKE_QUIET) : T_[a] === k && T_[b] === k ? (hover >= 0 && (a === hover || b === hover) ? LIT : far[j] ? 0 : quiet === ROUND ? LINE : LINE_CALLED) : T_[a] === k || T_[b] === k ? (quiet === ROUND ? LINE_ROUND : LINE) : far[j] ? 0 : thin })
  }
  /** where every box stands on the screen now */
  function place(cam, dt, still) {
    let moves = false; const s0 = cam.h() / 2 / cam.tan / cam.home, e = still ? 1 : 1 - Math.exp(-dt * 8) /* 0.4 s */, small = cam.w() < 600
    for (let i = 0; i < N; i++) { const d = want[i] - lift[i]; if (Math.abs(d) < 0.004) lift[i] = want[i]; else { lift[i] += d * e; moves = true }
      const g = (want[i] > 1.05 ? 1 : 0) - clear[i]; if (Math.abs(g) < 0.004) clear[i] += g; else { clear[i] += g * e; moves = true }
      const s = cam.project(at[i], spots[i]), phone = small ? (kind[i] === KIND.topic ? 0.74 : 0.68) : 1, k = Math.min(MOST[kind[i]] * (small ? 0.8 : 1), WIDE[kind[i]] * phone * Math.pow(Math.max(s[4], 1e-3) / s0, 0.6)); whole[i] = Math.max(1.4, k / 2); half[i][0] = half[i][1] = whole[i] * mix(0.4, 1, smooth(0, 1, lift[i] / QUIET)); for (const j of [0, 1, 2, 4]) ground[i][j] = s[j] }
    if (spread(cam.w(), cam.h(), e)) moves = true
    order.sort((a, b) => spots[b][2] - spots[a][2])
    // the lines on the screen, from cell edge to cell edge
    lines.length = 0; for (const [k, [a, b]] of links.entries()) { const d = wish[k] - bright[k]; if (Math.abs(d) < 0.01) bright[k] = wish[k]; else { bright[k] += d * e; moves = true } const p = spots[a], q = spots[b]; if (p[2] < 4 && q[2] < 4) continue; let pa = p, qa = q
      if (p[2] < 4 || q[2] < 4) { const f = (4.01 - p[2]) / (q[2] - p[2]), m = cam.project(at[a].map((v, i) => mix(v, at[b][i], f))); if (p[2] < 4) pa = m; else qa = m }
      const dx = qa[0] - pa[0], dy = qa[1] - pa[1], l = Math.hypot(dx, dy) || 1, cut = (i, s) => (s === spots[i] ? Math.min(half[i][0] / Math.max(1e-3, Math.abs(dx / l)), half[i][1] / Math.max(1e-3, Math.abs(dy / l))) : 0), u = cut(a, pa), v = cut(b, qa); if (u + v >= l) continue
      lines.push([a, b, pa, qa, u / l, 1 - v / l, bright[k] * smooth(0.02, QUIET, Math.min(lift[a], lift[b])), far[k]]) }
    return moves
  }
  const corner = [0, 0, 0] // [right, bottom, how much]: behind the search field at the top left no box and no line is drawn
  const solid = (i) => kind[i] !== KIND.part && want[i] > 0.2, firm = (i) => named[i] === 1 || solid(i) // these never step aside for a word; those not there yet do
  /** the part of a line (t0 to t1) that runs through a rectangle, or null */
  function through(L, r) { const p = L[2], q = L[3]; let a = L[4], b = L[5]; for (const k of [0, 1]) { const d = q[k] - p[k], lo = r[k] - p[k], hi = r[k + 2] - p[k]; if (Math.abs(d) < 1e-6) { if (lo > 0 || hi < 0) return null; continue } const u = lo / d, v = hi / d; a = Math.max(a, Math.min(u, v)); b = Math.min(b, Math.max(u, v)); if (a >= b) return null } return [a, b] }
  /** words: [left, top, right, bottom, how visible]. A line passes behind a word and is only held back there, so that it never seems to end at it; a small note under it steps back. */
  function draw(cam, words) {
    const w = cam.w(), h = cam.h(), r = cam.now.r, white = [1, 1, 1], grey = [0.88, 0.885, 0.877], far_ = (z) => smooth(r * 0.75, r + 75, z), runs = [] // far_: 0 nearest to the visitor, 1 furthest away
    const low = w < 600 && cam.inside > 0.3 ? (y) => 1 - smooth(h - 150, h - 100, y) : () => 1 /* on a phone nothing under the line of topics */
    const under = (i) => { let a = 1; const s = spots[i], q = half[i][0] + 1; if (firm(i)) return 1; for (const t of words) if (s[0] + q > t[0] && s[0] - q < t[2] && s[1] + q > t[1] && s[1] - q < t[3]) a = Math.min(a, 1 - t[4]); return a }
    // the same shapes three times; only the strength differs. over: the part no tissue takes away. In front nearly all of it, far back half, so that the folds really lie over the net there; what is called is seen as a whole
    const shapes = (pass) => { const from = n, fat = pass === "trace" ? 3 : 0, stay = (f, z, c) => (pass === "over" ? mix(mix(f[0], f[1], far_(z)), 1, c) : 1)
      for (const i of order) { const s = spots[i]; if (s[2] < 4 || s[0] < -200 || s[0] > w + 200 || s[1] < -200 || s[1] > h + 200) continue; const k = kind[i], l = lift[i], t = Math.min(1, TONE[k] * mix(1, mix(0.6, 0.9, clear[i]), far_(s[2])) + Math.max(0, l - 1) * 0.3), a = Math.min(1, l) * smooth(4, 9, s[2]) * under(i) * stay(FLOOR[k], s[2], clear[i] * 0.85) * low(s[1]), q = half[i][0] + 1; if (a <= 0.02) continue; const box = (q, c) => strip(s[0] - q, s[1], s[3], s[0] + q, s[1], s[3], q, c, a + 2, a + 2, w, h); if (k === KIND.index || k === KIND.topic) { const e = Math.max(1.05, q * 0.115); box(q, white.map((v) => v * t)); box(q - 1.3 * e, [0, 0, 0]); box(q - 3 * e, white.map((v) => v * t)) } /* a list has a thin frame round it: the index, and in small every category */ else box(q, white.map((v) => v * t)) }
      for (const L of lines) { const [a, b, pa, qa, t0, t1, strong] = L, lit = smooth(LINE, LIT, strong), z = (t) => 1 / mix(1 / pa[2], 1 / qa[2], t), m = z((t0 + t1) / 2), k = strong * stay(THREAD, m, Math.min(clear[a], clear[b]) * mix(0.6, 1, lit)), A = (t) => k * low(mix(pa[1], qa[1], t))
        const cuts = []; for (const t of words) { const u = through(L, t); if (u) cuts.push([...u, 1 - 0.68 * t[4]]) } const marks = [t0, t1, ...cuts.flatMap((u) => [u[0], u[1]])].sort((x, y) => x - y)
        for (let i = 1; i < marks.length; i++) { const u = marks[i - 1], v = marks[i], mid = (u + v) / 2; let f = 1; for (const c of cuts) if (mid > c[0] && mid < c[1]) f = Math.min(f, c[2])
          if (f * k < 0.02 || v - u < 1e-5) continue; const X = (t) => pa[0] + (qa[0] - pa[0]) * t, Y = (t) => pa[1] + (qa[1] - pa[1]) * t, D = (t) => mix(pa[3], qa[3], t); strip(X(u), Y(u), D(u), X(v), Y(v), D(v), mix(0.5, 0.6, lit) + fat, grey, A(u) * f, A(v) * f, w, h) } }
      runs.push([pass, from, n - from]) }
    n = 0; shapes("trace"); shapes("seen"); shapes("over")
    gl.bindVertexArray(va); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferSubData(gl.ARRAY_BUFFER, 0, buf, 0, n * 11); gl.useProgram(pr); gl.uniform4f(cornerAt, corner[0] * W / w, H - corner[1] * H / h, 46 * W / w, corner[2]); gl.viewport(0, 0, W, H); gl.clearColor(0, 0, 0, 0); gl.clearDepth(1); gl.depthMask(true); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.disable(gl.CULL_FACE); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
    for (const [k, from, count] of runs) { gl.bindFramebuffer(gl.FRAMEBUFFER, F[k]); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.uniform1f(wide, k === "trace" ? 1 : 0); gl.drawArrays(gl.TRIANGLES, from, count) }
    gl.bindVertexArray(null); gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.bindFramebuffer(gl.FRAMEBUFFER, null)
  }
  /** after the brain: the part of the notes that no tissue may hide */
  function over() { gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H); gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.useProgram(copy); gl.bindVertexArray(none); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, T.over); gl.uniform1i(gl.getUniformLocation(copy, "t"), 0); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.bindVertexArray(null); gl.disable(gl.BLEND) }
  /** at rest all of it is there */
  const calm = (list) => list.fill(1)
  return { real, index, up, topics: T_, get signs() { return out.signs }, set signs(v) { out.signs = v }, corner, calm, light, hub, ground, named, solid, notes, at, near, links, id, spots, half, lift, want, order, lines, through, firm, size, place, draw, over, get colour() { return T.seen }, get depth() { return T.trace } }
}
