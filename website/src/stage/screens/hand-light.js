// The hand for "Product". Its scan comes in; from the fingertips down it becomes a drawing of light, wrist and lower hand stay tissue. It takes the button by its end, forefinger on the upper edge and thumb on the lower one, sets it into its place and lets go with the thumb; the forefinger stays on the edge.
// Everything is a function of the moment: show({ t, open }) draws exactly this state, there is no clock in here. screens/product.js moves the element it lies in.
// flip: counted from the right edge and turned over by the page, so that the same hand reaches to the right.
const LINE = 0.032 // where, in metres up the hand, the cells lie in the end: tissue below, light above
let since = 0
const breathe = async () => { if (performance.now() - since > 6) { await new Promise((r) => setTimeout(r, 8)); since = performance.now() } }, D2R = Math.PI / 180
const NB = 26, ST = 3 + NB, ARM = 25, PX = 4350, AT = [500, 960], FAR = 1.1 // bones, numbers per point, the forearm, picture points per metre, the origin in the picture, distance of the eye
const SEEN = [0, 1, 2, 3, 4, 6, 7, 8, 9, 11, 12, 13, 14, 16, 17, 18, 19, 21, 22, 23, 24]
// how far each joint is bent, in degrees: [bend, to the side, roll]. 0 everywhere is the hand of the picture
// The grip: forefinger from above, thumb from below, the pads facing each other. HOLD: 28 mm between them; WIDE: 45 mm. The real opening is worked out from the height of the button
const REST = { 11: [4, -3], 12: [24], 13: [11], 16: [-2, 2], 17: [24], 18: [11], 21: [-8, 6], 22: [22], 23: [11] }
const HOLD = { ...REST, 1: [55.1, 70.1, 38.6], 2: [8.8], 3: [-10.2], 6: [50.3, 8], 7: [3], 8: [21.1] }, WIDE = { ...REST, 1: [28.5, 70.3, 40.9], 2: [45.2], 3: [-10.1], 6: [53.5, 5.7], 7: [3.2], 8: [17.6] }
const PARENT = (k) => (k === 0 ? ARM : k < 2 || k % 5 === 0 || k === 6 || k === 11 || k === 16 || k === 21 ? 0 : k - 1)

const SKIN = `uniform vec4 bone[${NB * 3}]; uniform mat4 view;
vec3 skin(vec3 p, vec4 j, vec4 w, float one) { vec3 o = vec3(0.); vec4 q = vec4(p, one); for (int i = 0; i < 4; i++) { int k = int(j[i] + .5) * 3; o += w[i] * vec3(dot(bone[k], q), dot(bone[k + 1], q), dot(bone[k + 2], q)); } return o / dot(w, vec4(1.)); }`
const QUAD = `uniform vec2 size; uniform float dpr; out vec2 side; out float lit, half_;
vec4 stretch(vec4 A, vec4 B, vec2 q, float w, float bias) { vec2 a = A.xy / A.w * size * .5, b = B.xy / B.w * size * .5, d = b - a; float l = max(length(d), .001); half_ = max(w, .8) * dpr * .5; float wide = half_ + dpr; side = vec2((q.x * 2. - 1.) * wide, 0.); vec2 at = mix(a, b, q.y) + vec2(-d.y, d.x) / l * side.x; return vec4(at / size * 2., mix(A.z / A.w, B.z / B.w, q.y) - bias, 1.); }`
const RINGS = `#version 300 es
precision highp float; layout(location=0) in vec2 q; layout(location=1) in vec3 a; layout(location=2) in vec3 b; layout(location=3) in vec3 na; layout(location=4) in vec3 nb; layout(location=5) in vec4 ja; layout(location=6) in vec4 wa; layout(location=7) in vec4 jb; layout(location=8) in vec4 wb; layout(location=9) in float way;
${SKIN} ${QUAD} uniform vec3 eye; uniform float step_, up, edge;
void main() { vec3 A = skin(a, ja, wa, 1.), B = skin(b, jb, wb, 1.), p = mix(A, B, q.y), n = normalize(mix(skin(na, ja, wa, 0.), skin(nb, jb, wb, 0.), q.y)), e = normalize(eye - p);
  float key = max(0., dot(n, normalize(vec3(-.55, .7, .45)))), back = max(0., dot(n, normalize(vec3(.9, .1, .1)))), rim = pow(1. - abs(dot(n, e)), 3.);
  lit = mix(.2 + .1 * rim, .1 + .5 * key * key + .2 * back * back + .4 * rim, up) * smoothstep(-.155, -.06, way) * smoothstep(edge - .004, edge + .055, mix(a.y, b.y, q.y));
  vec4 u = view * vec4(p, 1.), v = view * vec4(p + cross(n, normalize(B - A + 1e-6)) * step_, 1.); lit *= smoothstep(1.2, 3.2, length((u.xy / u.w - v.xy / v.w) * size) * .5 / dpr) * smoothstep(.03, .3, abs(dot(n, e))); // where rings come too close or turn away they fade
  gl_Position = stretch(view * vec4(A, 1.), view * vec4(B, 1.), q, 1., .0004); }`
const MASK = `#version 300 es
precision highp float; in float low, deep, finger; out vec4 c; void main() { c = vec4(1., clamp((deep + .15) * 2., 0., 1.), .5 * low + .5 * finger, 1.); } // the third: 0 to half from the end of the arm, half to whole from the palm to the fingers`
const SCREEN = `#version 300 es
void main() { gl_Position = vec4(gl_VertexID == 1 ? 3. : -1., gl_VertexID == 2 ? 3. : -1., 0., 1.); }`
const OUTLINE = `#version 300 es
precision highp float; uniform sampler2D mask; uniform float dpr; out vec4 c; // the outline, found in the picture of the body: a fine line where it ends, or where a finger ends in front of something farther away. In the palm no such line: there they would cross
void main() { vec2 one = 1. / vec2(textureSize(mask, 0)), at = gl_FragCoord.xy * one; vec4 m = texture(mask, at); float z = m.g / max(m.r, .001), v = 0.;
  for (int i = 0; i < 12; i++) { float a = float(i) * .5236; vec4 n = texture(mask, at + vec2(cos(a), sin(a)) * one * dpr * 1.15); float near = n.r - m.r; if (m.r > .5 && n.r > .5) near = max(near, smoothstep(.008, .017, n.g / n.r - z) * clamp(n.b / n.r * 2. - 1., 0., 1.)); v = max(v, near * min(1., n.b / max(n.r, .001) * 2.)); }
  c = vec4(clamp(v, 0., 1.) * .97); }`
const LIGHT = `#version 300 es
precision highp float; in vec2 side; in float lit, half_; uniform float ghost, dpr; out vec4 c;
void main() { float v = 1. - smoothstep(half_ - .5 * dpr, half_ + .6 * dpr, abs(side.x)); c = vec4(min(1., lit) * v * ghost); }`
const NERVES = `#version 300 es
precision highp float; layout(location=0) in vec3 p; layout(location=1) in vec4 j; layout(location=2) in vec4 w; layout(location=3) in vec4 o; ${SKIN} uniform float front, calm, dpr, unit, up, edge; out float lit;
void main() { // the nerves are rows of small squares; o: way (0 below, 1 fingertip), light, chance
  float d = (o.x - front) / .13, c = (o.x - calm) / .05, wave = exp(-d * d) * step(.3, o.z) + .55 * exp(-c * c) * step(.55, o.z), after = .3 * smoothstep(0., .3, front - o.x);
  lit = o.y * (.16 + .1 * up + after + wave) * smoothstep(0., .1, o.x) * smoothstep(edge - .004, edge + .055, p.y); gl_Position = view * vec4(skin(p, j, w, 1.), 1.); gl_PointSize = floor(unit * (1. + 1.1 * wave + .3 * after) * dpr + .5); }`
const POINT = `#version 300 es
precision highp float; in float lit; out vec4 c; void main() { c = vec4(min(1., lit)); }`
const SQUARES = `#version 300 es
precision highp float; layout(location=0) in vec2 q; layout(location=1) in vec4 a; layout(location=2) in vec4 b; uniform mat4 view; uniform vec2 size; uniform float dpr; out vec2 at; out vec4 how;
void main() { vec4 A = view * vec4(a.xyz, 1.); float s = sin(a.w), c = cos(a.w), h = b.x * dpr; at = (q * 2. - 1.) * (h + dpr); vec2 r = vec2(at.x * c - at.y * s, at.x * s + at.y * c); how = vec4(h, b.y, b.z, dpr); gl_Position = vec4(A.xy / A.w + r / size * 2., 0., 1.); }`
const SQUARE = `#version 300 es
precision highp float; in vec2 at; in vec4 how; out vec4 c; // how: half size, light of the edge, light of the inside
void main() { float d = max(abs(at.x), abs(at.y)) - how.x, in_ = 1. - smoothstep(-.5, .5, d), core = 1. - smoothstep(-.5, .5, d + 1.15 * how.w); float v = max(how.y * (in_ - core), 0.) + how.z * core; c = vec4(min(1., v)); }`
const FLESH = `#version 300 es
precision highp float; layout(location=0) in vec3 p; layout(location=1) in vec4 j; layout(location=2) in vec4 w; ${SKIN} out float low, deep, finger; void main() { low = smoothstep(-.215, -.12, p.y); vec4 thumb = step(1.5, j) * step(j, vec4(4.5)); finger = low * max(smoothstep(.042, .06, p.y), dot(thumb, w)); vec3 q = skin(p, j, w, 1.); deep = q.z; gl_Position = view * vec4(q, 1.); }`
const SCAN = `#version 300 es
precision highp float; layout(location=0) in vec3 p; layout(location=1) in vec4 j; layout(location=2) in vec4 w; layout(location=3) in float round_; ${SKIN} uniform float turned; out float low, high; out vec2 at; void main() { high = p.y; low = smoothstep(-.215, -.12, p.y); float X = mix(p.x, round_, turned), k = ${FAR.toFixed(2)} / (${FAR.toFixed(2)} - p.z * (1. - turned)); at = vec2((${AT[0].toFixed(1)} + X * k * ${PX.toFixed(1)}) / 1024., (${AT[1].toFixed(1)} - p.y * k * ${PX.toFixed(1)}) / 1536.); gl_Position = view * vec4(skin(p, j, w, 1.), 1.); }`
const TISSUE = `#version 300 es
precision highp float; in float low, high; in vec2 at; uniform sampler2D scan; out vec4 c; // the scan is the skin of the hand and moves with it. r: tissue, g: how far up the hand, b: end of the arm
void main() { c = vec4(texture(scan, at).r, clamp((high + .3) / .6, 0., 1.), low, 1.); }`
// From the arm to the fingers: tissue, then square cells, then only darkness for the lines of light. Size, signs and greys of the cells are those of Infrastructure: a cell reads the brightness of the tissue
// at its place against its surroundings (dot, hollow, hollow with core, full), all in whole picture points. Single cells run ahead; no hard edge anywhere
const MERGE = `#version 300 es
precision highp float; uniform sampler2D skin, mask; uniform vec2 from; uniform float cell, edge, thick; out vec4 c;
float chance(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float in_(vec2 l, float o, float w) { return step(o, min(l.x, l.y)) * step(max(l.x, l.y), o + w - 1.); }
void main() { vec2 one = 1. / vec2(textureSize(mask, 0)), at = gl_FragCoord.xy; vec4 t = texture(skin, at * one); float body = texture(mask, at * one).r; c = vec4(0.); if (body <= 0.) return;
  vec2 n = floor((at - from) / cell), mid = from + (n + .5) * cell, l = floor(at - from - n * cell); vec4 m = vec4(0.), wide = vec4(0.); for (int i = 0; i < 4; i++) m += .25 * texture(skin, (mid + (vec2(i & 1, i >> 1) - .5) * cell * .5) * one);
  float low = m.a > .4 ? m.g / m.a : t.g / max(t.a, .01), y = low * .6 - .3, turns = step(min(chance(n + 7.) + .002, .998), smoothstep(edge - .045, edge + .004, y)), gone = step(chance(n + 91.), smoothstep(edge + .008, edge + .05, y));
  if (turns < .5) { c = vec4(vec3(t.r), 1.) * body * t.b; return; }
  c = vec4(0., 0., 0., thick * t.b * body); if (gone > .5 || m.a < .4) return;
  for (int i = 0; i < 16; i++) wide += texture(skin, (mid + (vec2(i & 3, i >> 2) - 1.5) * 1.4 * cell) * one);
  float raw = m.r / m.a * 1.25, v = max(.12, (raw * 1.05 + 1.8 * (raw - wide.r / max(wide.a, .01) * 1.25) + (chance(n + 301.) - .5) * .1) * .76);
  float w = floor(cell * .74 + .5), o = floor((cell - w) * .5 + .5), line = max(1., floor(cell * .12 + .5)), k = max(1., floor(cell * .22 + .5)), full = in_(l, o, w), core = in_(l, floor((cell - k) * .5 + .5), k), ring = full - in_(l, o + line, w - 2. * line);
  float sign_ = v < .22 ? core * .412 : v < .4 ? ring * .412 : v < .56 ? max(ring, core) * .588 : full * .706;
  c = vec4(vec3(sign_), 1.) * body * t.b; }`

// ---------- small geometry: quaternions ----------
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = (a) => { const l = Math.hypot(...a) || 1; return a.map((v) => v / l) }, mix = (a, b, t) => a + (b - a) * t, mixv = (a, b, t) => a.map((v, i) => mix(v, b[i], t)), add = (a, b) => a.map((v, i) => v + b[i])
const turn = (q, v) => { const t = cross(q, v).map((k) => 2 * k), u = cross(q, t); return [0, 1, 2].map((i) => v[i] + q[3] * t[i] + u[i]) }
const mul = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]]
const about = (axis, a) => { const s = Math.sin(a / 2); return [axis[0] * s, axis[1] * s, axis[2] * s, Math.cos(a / 2)] }, X = [1, 0, 0], Y = [0, 1, 0], Z = [0, 0, 1]
const clamp = (t, a = 0, b = 1) => Math.max(a, Math.min(b, t)), ease = (t) => { t = clamp(t); return t * t * t * (t * (t * 6 - 15) + 10) } // the way a hand starts and stops

// ---------- the hand: read, make smooth, cut into rings ----------
function read(buf) {
  const v = new DataView(buf), n = v.getUint16(0, true), m = v.getUint16(2, true), P = [], Q = []; let o = 4; const f = () => { const x = v.getFloat32(o, true); o += 4; return x }
  for (let k = 0; k < NB; k++) { P.push([f(), f(), f()]); Q.push([f(), f(), f(), f()]) }
  const V = new Float32Array(n * ST); for (let i = 0; i < n; i++) for (let c = 0; c < 3; c++) { V[i * ST + c] = v.getInt16(o, true) / 120000; o += 2 }
  for (let i = 0; i < n; i++) for (let c = 0; c < 4; c++) V[i * ST + 3 + v.getUint8(o + i * 4 + c)] += v.getUint8(o + n * 4 + i * 4 + c) / 255; o += n * 8
  const T = new Uint32Array(m * 3); for (let i = 0; i < m * 3; i++) { T[i] = v.getUint16(o, true); o += 2 } return { P, Q, V, T }
}
function smooth({ V, T }) { // one step of Loop subdivision; the weights of the joints are smoothed along with the places
  const n = V.length / ST, edges = new Map(), list = [], id = (a, b, c) => { const k = a < b ? a * 1e5 + b : b * 1e5 + a; let e = edges.get(k); if (e === undefined) { edges.set(k, (e = list.length)); list.push([a, b, c, c]) } else list[e][3] = c; return n + e }, T2 = new Uint32Array(T.length * 4); let o = 0
  for (let i = 0; i < T.length; i += 3) { const [a, b, c] = [T[i], T[i + 1], T[i + 2]], x = id(a, b, c), y = id(b, c, a), z = id(c, a, b); T2.set([a, x, z, x, b, y, z, y, c, x, y, z], o); o += 12 }
  const out = new Float32Array((n + list.length) * ST), sum = new Float32Array(n * ST), deg = new Uint8Array(n)
  list.forEach(([a, b, c, d], e) => { deg[a]++; deg[b]++; for (let k = 0; k < ST; k++) { const A = V[a * ST + k], B = V[b * ST + k]; sum[a * ST + k] += B; sum[b * ST + k] += A; out[(n + e) * ST + k] = 0.375 * (A + B) + 0.125 * (V[c * ST + k] + V[d * ST + k]) } })
  for (let i = 0; i < n; i++) { const g = deg[i], w = g === 3 ? 3 / 16 : 3 / (8 * g); for (let k = 0; k < ST; k++) out[i * ST + k] = (1 - g * w) * V[i * ST + k] + w * sum[i * ST + k] } return { V: out, T: T2 }
}
function normals(V, T, calm = 3) { const n = V.length / ST, N = new Float32Array(n * 3); for (let i = 0; i < T.length; i += 3) { const [a, b, c] = [T[i] * ST, T[i + 1] * ST, T[i + 2] * ST], x = cross([V[b] - V[a], V[b + 1] - V[a + 1], V[b + 2] - V[a + 2]], [V[c] - V[a], V[c + 1] - V[a + 1], V[c + 2] - V[a + 2]]); for (const p of [T[i], T[i + 1], T[i + 2]]) for (let k = 0; k < 3; k++) N[p * 3 + k] += x[k] } for (; calm--;) { const M = N.slice(); for (let i = 0; i < T.length; i += 3) for (let e = 0; e < 3; e++) for (let k = 0; k < 3; k++) N[T[i + e] * 3 + k] += 0.5 * M[T[i + (e + 1) % 3] * 3 + k] } for (let i = 0; i < n; i++) { const l = Math.hypot(N[i * 3], N[i * 3 + 1], N[i * 3 + 2]) || 1; for (let k = 0; k < 3; k++) N[i * 3 + k] /= l } return N }
const four = (list) => { const w = list.filter((v) => v[0] > 0.002).sort((a, b) => b[0] - a[0]).slice(0, 4), s = w.reduce((a, b) => a + b[0], 0); while (w.length < 4) w.push([0, 0]); return [w.map((v) => v[1]), w.map((v) => Math.round(v[0] / s * 255))] }
const strongest = (V, i, more = i, t = 0) => { const w = []; for (let k = 0; k < NB; k++) w.push([mix(V[i * ST + 3 + k], V[more * ST + 3 + k], t), k]); return four(w) }
async function rings({ P }, { V, T }, N, step) { // lines of equal way from the wrist along the bones
  const n = V.length / ST, way = new Float32Array(n), axis = [], start = []
  for (let k = 0; k < 25; k++) { const next = k === 0 ? 11 : k === 4 || (k > 5 && k % 5 === 4) ? k : k + 1; axis[k] = next === k ? axis[k - 1] : unit(P[next].map((v, c) => v - P[k][c])); start[k] = k === 0 ? 0 : k === 1 || k % 5 === 0 ? P[k][1] - P[0][1] : start[k - 1] + Math.hypot(...P[k].map((v, c) => v - P[k - 1][c])) }
  axis[ARM] = Y; start[ARM] = P[ARM][1] - P[0][1]
  for (let i = 0; i < n; i++) for (let k = 0; k < NB; k++) { const w = V[i * ST + 3 + k]; if (w > 0) way[i] += w * (start[k] + (V[i * ST] - P[k][0]) * axis[k][0] + (V[i * ST + 1] - P[k][1]) * axis[k][1] + (V[i * ST + 2] - P[k][2]) * axis[k][2]) }
  for (let round = 0; round < 60; round++) { const s = new Float32Array(n), d = new Uint8Array(n); for (let i = 0; i < T.length; i += 3) for (let e = 0; e < 3; e++) { const a = T[i + e], b = T[i + (e + 1) % 3]; s[a] += way[b]; d[a]++ } for (let i = 0; i < n; i++) if (d[i]) way[i] += (s[i] / d[i] - way[i]) * 0.6; await breathe() } // calm lines
  const segs = []; for (let i = 0; i < T.length; i += 3) { if (i % 6000 === 0) await breathe(); const t = [T[i], T[i + 1], T[i + 2]], lo = Math.min(way[t[0]], way[t[1]], way[t[2]]), hi = Math.max(way[t[0]], way[t[1]], way[t[2]]); for (let q = Math.ceil(lo / step); q * step < hi; q++) { const at = q * step, cut = []; for (let e = 0; e < 3; e++) { const a = t[e], b = t[(e + 1) % 3]; if (way[a] < at !== way[b] < at) cut.push([a, b, (at - way[a]) / (way[b] - way[a])]) } if (cut.length === 2) segs.push([cut, at]) } }
  const buf = new ArrayBuffer(segs.length * 52), v = new DataView(buf); let o = 0
  for (const [cut, at] of segs) { if (o % 104000 === 0) await breathe(); for (const [a, b, t] of cut) for (let c = 0; c < 3; c++) { v.setFloat32(o, mix(V[a * ST + c], V[b * ST + c], t), true); o += 4 } for (const [a, b, t] of cut) { for (let c = 0; c < 3; c++) v.setInt8(o++, Math.round(mix(N[a * 3 + c], N[b * 3 + c], t) * 127)); o++ } for (const [a, b, t] of cut) for (const q of strongest(V, a, b, t)) for (const x of q) v.setUint8(o++, x); v.setFloat32(o, at, true); o += 4 }
  return { buf, count: segs.length }
}

// The nerves as in a real hand: the median nerve to thumb, index, middle and half the ring finger, the ulnar nerve to the rest; two run along the sides of every finger
function nerves({ P, Q }) {
  let s = 7; const r = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296 }, off = (k, x, y) => add(turn(Q[k], X).map((c) => c * x), turn(Q[k], Y).map((c) => c * y)), out = []
  const one = (k, t) => { const w = new Float32Array(NB), up = PARENT(k); if (t < 0.25) { w[k] = 0.5 + 2 * t; w[up] += 0.5 - 2 * t } else w[k] = 1; return w } // at a joint both bones pull
  const wrist = (y) => { const w = new Float32Array(NB), t = clamp((P[0][1] + 0.03 - y) / 0.064), a = t * t * (3 - 2 * t); w[ARM] = a; w[0] = 1 - a; return w }
  const trunk = (x, z) => [-0.225, -0.185, -0.145, -0.105, -0.078, -0.052, -0.03].map((y, i) => { const p = [P[0][0] + x * [1.5, 1.35, 1.2, 1, 0.9, 0.85, 1][i], y, P[0][2] + z]; return [p, wrist(y)] })
  function run(points, l) {
    const n = 60, line = []; for (let i = 0; i <= n * (points.length - 1) / 6; i++) { const f = i * 6 / n, k = Math.min(points.length - 2, Math.floor(f)), t = f - k, g = (j) => points[clamp(j, 0, points.length - 1)][0], [a, b, d, e] = [g(k - 1), g(k), g(k + 1), g(k + 2)]
      line.push([[0, 1, 2].map((c) => 0.5 * (2 * b[c] + (d[c] - a[c]) * t + (2 * a[c] - 5 * b[c] + 4 * d[c] - e[c]) * t * t + (3 * b[c] - a[c] - 3 * d[c] + e[c]) * t * t * t)), points[k][1].map((w, j) => mix(w, points[k + 1][1][j], t))]) }
    const long = [0]; for (let i = 1; i < line.length; i++) long.push(long[i - 1] + Math.hypot(...line[i][0].map((c, k) => c - line[i - 1][0][k]))); const all = long.at(-1), step = 0.00165; let k = 0
    for (let d = r() * step; d < all; d += step) { while (long[k + 1] < d) k++; const t = (d - long[k]) / (long[k + 1] - long[k]); out.push([mixv(line[k][0], line[k + 1][0], t), line[k][1].map((w, j) => mix(w, line[k + 1][1][j], t)), d / all, l, r()]) }
  }
  for (let f = 0; f < 5; f++) { const first = f ? f * 5 + 1 : 2, last = f ? f * 5 + 4 : 4, thin = [0.0068, 0.0066, 0.0068, 0.0062, 0.0053][f]
    for (const side of [-1, 1]) { const toThumb = turn(Q[first], X)[0] * side > 0, gap = f === 0 ? 0.4 : toThumb ? f - 1 : f, ulnar = f === 4 || (f === 3 && !toThumb), pts = ulnar ? trunk(-0.019 - (gap === 4 ? 0.002 : 0), 0.008) : trunk(0.004 + (1.4 - gap) * 0.0019, 0.011)
      if (f) { const at = (g, k) => mixv(P[g * 5], P[g * 5 + 1], k), a = clamp(gap, 1, 4), b = clamp(gap + 1, 1, 4), lone = gap === 0 || gap === 4; for (const k of [0.45, 0.8]) pts.push([add(mixv(at(a, k), at(b, k), lone ? 0 : 0.5), off(first, lone ? side * 0.006 : 0, -0.009)), one(0, 1)]) } else pts.push([add(mixv(P[1], P[2], 0.5), off(1, side * 0.004, -0.008)), one(1, 0.4)])
      for (let k = first; k < last; k++) for (const t of k === last - 1 ? [0.05, 0.6, 1.25] : [0.05, 0.55]) { const slim = k === last - 1 ? 0.8 - Math.max(0, t - 0.6) * 0.5 : 1; pts.push([add(add(P[k], P[k + 1].map((c, i) => (c - P[k][i]) * t)), off(k, side * thin * slim, -0.004)), one(k, t)]) }
      run(pts, 1) } }
  const buf = new ArrayBuffer(out.length * 36), v = new DataView(buf); let o = 0
  for (const [p, w, ...rest] of out) { for (const x of p) { v.setFloat32(o, x, true); o += 4 } for (const q of four([...w].map((a, k) => [a, k]))) for (const x of q) v.setUint8(o++, x); for (const x of [...rest, 0]) { v.setFloat32(o, x, true); o += 4 } }
  return { buf, count: out.length }
}

// The moments, in seconds after the arrival: it turns into light, comes to the button, takes it, carries it, lets go
export const WHEN = { lift: [0, 0.62], over: [0.1, 0.62], take: [0.52, 0.7], carry: [0.72, 1.34], open: [1.4, 1.66], still: 1.8 }
const part = ([a, b], t) => ease((t - a) / (b - a))
export const carried = (t) => part(WHEN.carry, t) // how much of the way to its place the entry has made
/** how wide the picture of the hand stands on the glass, in picture points */
export const width = (scale, F) => 1024 * scale * 1.08 * F.u * Math.min(2, F.dpr)
/** size(stage, place): place = { flip, left, top, scale (where the picture of the hand lies), lies, seat (where the fingers hold the button, before and after), tall (height of the button), tilt (how it lies, in degrees), back (from where the hand comes to the button), free (how far the thumb lets go), high, area: [x0, y0, x1, y1] (all it ever needs) }, in units of the stage */
/** need: how many picture points wide the picture of the hand will stand on the glass; a phone gets the small one */
/** the hand at rest as a plain picture, for those who want less motion or have no graphics chip: nothing is drawn. Taken from the drawing below (assets/src/stage/hand-still.mjs); at: where it lies, in units of the stage */
export function still(box) {
  const at = { desk: [133.48, 521.29, 428.76, 687.13], phone: [116, 260, 177, 288] }, el = Object.assign(new Image(), { alt: "", ariaHidden: "true" }); box.append(el)
  return { still: true, el, size(F) { const [x, y, w, h] = at[F.phone ? "phone" : "desk"], src = `/assets/stage-ed049273/hand-still${F.phone ? "-phone" : ""}.webp`; if (el.getAttribute("src") !== src) el.src = src; el.style.cssText = `position:absolute;max-width:none;left:${F.left + x * F.u}px;top:${F.top + y * F.u}px;width:${w * F.u}px;height:${h * F.u}px` }, show() {}, ready() {} }
}
export async function light(box, need) {
  const cv = Object.assign(document.createElement("canvas"), { ariaHidden: "true" }), gl = cv.getContext("webgl2", { antialias: true, alpha: true }); if (!gl) throw new Error("no WebGL2"); box.append(cv)
  const LARGE = "/assets/hand_desktop_2048.webp", SMALL = "/assets/hand_phone_768.webp", picture = (src) => Object.assign(new Image(), { src }); let large = !(need < 850); const img = picture(large ? LARGE : SMALL)
  let flip = true, left = 0, top = 0, scale = 1, LIES = [0, 0], seat = [0, 0], tall = 1, tilt = 0, back = [0, 0], free = 1, high = 0
  const hand = read(await (await fetch(new URL("./hand-fit.bin", import.meta.url))).arrayBuffer()), { P, Q } = hand; await breathe()
  const fine = smooth(hand); await breathe(); const finest = smooth(fine); await breathe(); const N = normals(finest.V, finest.T); await breathe()
  const STEP = innerWidth < 600 ? 0.0034 : 0.0024, ring = await rings(hand, finest, N, STEP); await breathe(); const living = nerves(hand); await breathe()

  const make = (vs, fs) => { const p = gl.createProgram(), parts = [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]].map(([t, s]) => { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); gl.attachShader(p, h); return h }), at = {}; gl.linkProgram(p); return { p, parts, u: (n) => (at[n] ??= gl.getUniformLocation(p, n)) } }
  const pRings = make(RINGS, LIGHT), pMask = make(FLESH, MASK), pOutline = make(SCREEN, OUTLINE), pNerves = make(NERVES, POINT), pSquares = make(SQUARES, SQUARE), pFlesh = make(SCAN, TISSUE), pMerge = make(SCREEN, MERGE)
  const later = gl.getExtension("KHR_parallel_shader_compile") // the card makes them ready beside the page; whoever asks too early waits for it
  for (const { p, parts } of [pRings, pMask, pOutline, pNerves, pSquares, pFlesh, pMerge]) { for (let i = 0; later && i < 200 && !gl.getProgramParameter(p, later.COMPLETION_STATUS_KHR); i++) await new Promise((r) => setTimeout(r, 16)); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(parts.map((h) => gl.getShaderInfoLog(h)).join("") + gl.getProgramInfoLog(p)); since = 0; await breathe() }
  const buffer = (d, use = gl.STATIC_DRAW, t = gl.ARRAY_BUFFER) => { const b = gl.createBuffer(); gl.bindBuffer(t, b); gl.bufferData(t, d, use); return b }, vao = (f) => { const v = gl.createVertexArray(); gl.bindVertexArray(v); f(); gl.bindVertexArray(null); return v }
  const attr = (loc, n, type, norm, stride, off, div) => { gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, n, type, norm, stride, off); if (div) gl.vertexAttribDivisor(loc, 1) }, corner = new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), F = gl.FLOAT, U8 = gl.UNSIGNED_BYTE
  const vRings = vao(() => { buffer(corner); attr(0, 2, F, false, 0, 0); buffer(ring.buf); attr(1, 3, F, false, 52, 0, 1); attr(2, 3, F, false, 52, 12, 1); attr(3, 3, gl.BYTE, true, 52, 24, 1); attr(4, 3, gl.BYTE, true, 52, 28, 1); attr(5, 4, U8, false, 52, 32, 1); attr(6, 4, U8, true, 52, 36, 1); attr(7, 4, U8, false, 52, 40, 1); attr(8, 4, U8, true, 52, 44, 1); attr(9, 1, F, false, 52, 48, 1) })
  await breathe(); const vNerves = vao(() => { buffer(living.buf); attr(0, 3, F, false, 36, 0); attr(1, 4, U8, false, 36, 12); attr(2, 4, U8, true, 36, 16); attr(3, 4, F, false, 36, 20) })
  await breathe(); const REACH = { yaw: -72, lean: 10, tip: -5 } // how the lifted hand is turned, in degrees: palm to the side, leaning, tipped towards the viewer
  const mixv4 = (a, b, t) => a.map((v, i) => mix(v, b[i], t))
  // round: where every point of the skin reads the scan once the hand has turned its side to the viewer. Each finger, and hand with arm, is cut into slices; the width a slice shows then is filled with its whole tissue, so nothing is smeared
  const round = (() => { const V = finest.V, n = V.length / ST, B = 100, lo = -0.25, st = 0.005, c = Math.cos(REACH.yaw * D2R), s = Math.sin(REACH.yaw * D2R), part = (b) => (b >= 1 && b <= 4 ? 1 : b >= 5 && b <= 24 && (b - 5) % 5 ? 2 + Math.floor((b - 5) / 5) : 0)
    const own = new Float32Array(n * 6), cuts = Array.from({ length: 6 }, () => Array.from({ length: B }, () => null)), side = (i) => V[i * ST] * c + V[i * ST + 2] * s
    for (let i = 0; i < n; i++) { for (let b = 0; b < NB; b++) own[i * 6 + part(b)] += V[i * ST + 3 + b]; for (let g = 0; g < 6; g++) if (own[i * 6 + g] > 0.5) { const q = clamp(Math.round((V[i * ST + 1] - lo) / st), 0, B - 1), o = (cuts[g][q] ??= [9, -9, 9, -9]), x = V[i * ST], w = side(i); o[0] = Math.min(o[0], x); o[1] = Math.max(o[1], x); o[2] = Math.min(o[2], w); o[3] = Math.max(o[3], w) } }
    const even = cuts.map((row) => { const has = row.map((o, q) => (o ? q : -1)).filter((q) => q >= 0), full = row.map((o, q) => o ?? row[has.reduce((a, b) => (Math.abs(b - q) < Math.abs(a - q) ? b : a))]); return full.map((_, q) => [0, 1, 2, 3].map((k) => { let v = 0, m = 0; for (let e = -2; e <= 2; e++) if (full[q + e]) { v += full[q + e][k]; m++ } return v / m })) })
    return Float32Array.from({ length: n }, (_, i) => { const f = clamp((V[i * ST + 1] - lo) / st, 0, B - 1.001), q = Math.floor(f), w = side(i); let x = 0, all = 0; for (let g = 0; g < 6; g++) { const a = own[i * 6 + g]; if (a < 0.01) continue; const o = mixv4(even[g][q], even[g][q + 1], f - q), t = clamp((w - o[2]) / Math.max(1e-4, o[3] - o[2]), 0.02, 0.98); x += a * mix(o[0], o[1], t); all += a } return x / all }) })()
  await breathe(); const vFlesh = vao(() => { const n = finest.V.length / ST, b = new ArrayBuffer(n * 20), v = new DataView(b); for (let i = 0; i < n; i++) { for (let c = 0; c < 3; c++) v.setFloat32(i * 20 + c * 4, finest.V[i * ST + c] - N[i * 3 + c] * 0.0005, true); strongest(finest.V, i).flat().forEach((x, k) => v.setUint8(i * 20 + 12 + k, x)) } buffer(b); attr(0, 3, F, false, 20, 0); attr(1, 4, U8, false, 20, 12); attr(2, 4, U8, true, 20, 16); buffer(round); attr(3, 1, F, false, 4, 0); buffer(finest.T, gl.STATIC_DRAW, gl.ELEMENT_ARRAY_BUFFER) })
  const vNone = gl.createVertexArray(), whole = gl.createFramebuffer(), flat = gl.createFramebuffer(), colour = gl.createRenderbuffer(), depth = gl.createRenderbuffer(), mask = gl.createTexture(), skinTarget = gl.createFramebuffer(), skinPicture = gl.createTexture(), skinDepth = gl.createRenderbuffer() // the picture of the body, four times finer at its edges
  function masks() {
    const n = Math.min(4, gl.getInternalformatParameter(gl.RENDERBUFFER, gl.RGB10_A2, gl.SAMPLES)[0] ?? 0), w = cv.width, h = cv.height; gl.bindTexture(gl.TEXTURE_2D, mask); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB10_A2, w, h, 0, gl.RGBA, gl.UNSIGNED_INT_2_10_10_10_REV, null); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v)
    gl.bindFramebuffer(gl.FRAMEBUFFER, whole); for (const [b, f, a] of [[colour, gl.RGB10_A2, gl.COLOR_ATTACHMENT0], [depth, gl.DEPTH_COMPONENT24, gl.DEPTH_ATTACHMENT]]) { gl.bindRenderbuffer(gl.RENDERBUFFER, b); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, n, f, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, a, gl.RENDERBUFFER, b) }
    gl.bindTexture(gl.TEXTURE_2D, skinPicture); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v)
    gl.bindFramebuffer(gl.FRAMEBUFFER, skinTarget); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, skinPicture, 0); gl.bindRenderbuffer(gl.RENDERBUFFER, skinDepth); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, skinDepth)
    gl.bindFramebuffer(gl.FRAMEBUFFER, flat); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, mask, 0); gl.bindFramebuffer(gl.FRAMEBUFFER, null)
  }
  let bSquares; const vSquares = vao(() => { buffer(corner); attr(0, 2, F, false, 0, 0); bSquares = buffer(new Float32Array(8), gl.DYNAMIC_DRAW); attr(1, 4, F, false, 32, 0, 1); attr(2, 4, F, false, 32, 16, 1) })
  gl.clearColor(0, 0, 0, 0); gl.depthFunc(gl.LEQUAL)

  const skinned = gl.createTexture(), upload = (img) => { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, skinned); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, img); gl.generateMipmap(gl.TEXTURE_2D); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v) }
  await img.decode(); since = 0; await breathe(); upload(img)
  // ---------- where things lie ----------
  let W = 1, H = 1, D = 1, K = 1, cx = 0, cy = 0, unit = 1, ox = 0, oy = 0, was = "", view = new Float32Array(16)
  const DEEP = 0.075 // how far in front of the picture the hand works
  function size(F, place) { // F: the stage (stage.js). The canvas is only as large as the hand needs it
    ({ flip, left, top, scale, lies: LIES, seat, tall, tilt, back, free, high } = place); unit = F.u; D = Math.min(2, F.dpr); const [x0, y0, x1, y1] = place.area, a = Math.max(0, Math.floor(F.left + x0 * unit)), b = Math.max(0, Math.floor(F.top + y0 * unit)), c = Math.min(F.w, Math.ceil(F.left + x1 * unit)), d = Math.min(F.h, Math.ceil(F.top + y1 * unit))
    ox = a - F.left; oy = b - F.top; W = c - a; H = d - b; cv.style.cssText = `position:absolute;left:${a}px;top:${b}px;width:${W}px;height:${H}px;transform:${flip ? "scaleX(-1)" : "none"}`; const w = Math.round(W * D), h = Math.round(H * D); if (cv.width !== w || cv.height !== h || !was) { cv.width = w; cv.height = h; masks() } was = "?"; tight = null
    if (!large && width(scale, F) >= 850) { large = true; const more = picture(LARGE); more.decode().then(() => { upload(more); if (shown) for (const piece of pieces()) piece() }, () => (large = false)) } // the window has grown
    const s = scale * unit, l = flip ? W - (left * unit - ox) - 1024 * s : left * unit - ox; K = s * PX; cx = l + AT[0] * s; cy = top * unit - oy + AT[1] * s
    const n = 0.4, f = 1.6, A = (f + n) / (f - n), B = -2 * f * n / (f - n) // columns of the matrix: clip = view * place
    view.set([2 * K * FAR / W, 0, 0, 0, 0, 2 * K * FAR / H, 0, 0, -(2 * cx / W - 1), -(1 - 2 * cy / H), -A, -1, (2 * cx / W - 1) * FAR, (1 - 2 * cy / H) * FAR, A * FAR + B, FAR])
  }
  const space = (x, y, z = DEEP) => { const w = (FAR - z) / (FAR * K); return [(x - cx) * w, (cy - y) * w, z] }, see = (p) => { const k = FAR * K / (FAR - p[2]); return [cx + p[0] * k, cy - p[1] * k] }
  const onto = ([x, y]) => { const q = x * unit - ox; return [flip ? W - q : q, y * unit - oy] } // stage to canvas

  // ---------- the pose ----------
  function pose({ up, loose, pinch, thumb = pinch, wrist = 0, lean = 0 }) { // every bone: how it is turned, and how far it is moved
    const out = [], arm = mul(about(Z, (REACH.lean * up + lean) * D2R), mul(about(X, REACH.tip * D2R * up), about(Y, REACH.yaw * D2R * up))); out[ARM] = { q: arm, o: [0, 0, 0] }
    for (let k = 0; k < 25; k++) { const p = out[PARENT(k)], a = HOLD[k], b = WIDE[k], at = add(turn(p.q, P[k]), p.o); let q = p.q
      if (k === 0) q = mul(q, mul(about(X, (-3 * up + wrist) * D2R), about(Z, 7 * up * D2R)))
      if (a) { const m = [0, 1, 2].map((c) => mix(b[c] ?? 0, a[c] ?? 0, k < 5 ? thumb : pinch) * D2R * loose); m[0] += up * Math.sin(time * 1.1 + k * 0.7) * 0.012; for (const [axis, t] of [[Y, m[1]], [Z, m[2]], [X, -m[0]]]) if (t) q = mul(q, about(turn(Q[k], axis), t)) }
      const r = turn(q, P[k]); out[k] = { q, o: at.map((v, c) => v - r[c]) } }
    return out }
  const spot = (p, k, v = P[k]) => add(turn(p[k].q, v), p[k].o)
  const tipOf = (k, on, flat) => add(add(P[k], turn(Q[k], Y).map((c) => -c * flat)), turn(Q[k], Z).map((c) => -c * on)), PADS = [[9, tipOf(9, 0.009, 0.0065)], [4, tipOf(4, 0.01, 0.0085)]], pads = (p) => PADS.map((v) => spot(p, ...v)), gripOf = (p) => mixv(...pads(p), 0.5)
  const grasp = () => { let a = -1, b = 2; for (let i = 0; i < 18; i++) { const m = (a + b) / 2, [p, q] = pads(pose({ up: 1, loose: 1, pinch: m })), k = FAR * K / (FAR - DEEP); if ((p[1] - q[1]) * k > tall * unit) a = m; else b = m } return a } // how far the fingers close until both pads touch the edges

  // ---------- what happens ----------
  let shown = false, time = 0, up = 0, pinch = 0, thumb = 0, rests = 0, front = 9, calm = 9, goal = null, vel = 0, lean = 0, tight = null
  function aim(t) { const w = carried(t), arc = Math.sin(Math.PI * w) * high, off = 1 - part(WHEN.over, t), g = mixv(LIES, seat, w); return space(...onto([g[0] + back[0] * off, g[1] - arc + back[1] * off]), DEEP + 0.02 * arc / (high || 1)) }
  function state(t, open) { tight ??= grasp(); time = t; front = -0.15 + (t + 0.12) / 0.6 * 1.3; up = Math.max(0.0001, part(WHEN.lift, t)); rests = part(WHEN.open, t); pinch = tight * part(WHEN.take, t) * (1 - open); thumb = pinch * (1 - free * rests); lean = tilt * (flip ? 1 : -1) * (1 - carried(t)) * up; goal = aim(t); vel = (goal[1] - aim(t - 0.07)[1]) / 0.07 }
  const small = () => scale < 0.4
  const spots = (fill) => { const S = []; fill((a, half, by, edge, inside) => S.push(a[0], a[1], a[2], by, half, edge, inside, 0)); gl.useProgram(pSquares.p); gl.uniformMatrix4fv(pSquares.u("view"), false, view); gl.uniform2f(pSquares.u("size"), cv.width, cv.height); gl.uniform1f(pSquares.u("dpr"), D); gl.bindVertexArray(vSquares); gl.bindBuffer(gl.ARRAY_BUFFER, bSquares); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(S), gl.DYNAMIC_DRAW); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, S.length / 8) }
  function pieces() { // one picture of the hand, as the steps it is drawn in
    const p = pose({ up, loose: up, pinch, thumb, lean, wrist: clamp(vel * -9, -7, 7) * up }), m = new Float32Array(NB * 12)
    if (goal && up > 0) { const held = pads(pose({ up, loose: up, pinch: tight, lean })), g = mixv(gripOf(p), pads(p)[0], rests), to = mixv(goal, add(goal, held[0].map((v, i) => v - (v + held[1][i]) / 2)), rests), d = to.map((v, i) => (v - g[i]) * up); /* when the thumb lets go, the forefinger stays where it is, on the edge of the button */ for (const b of p) b.o = add(b.o, d) }
    p.forEach(({ q, o }, k) => { const c = [X, Y, Z].map((e) => turn(q, e)); for (let r = 0; r < 3; r++) m.set([c[0][r], c[1][r], c[2][r], o[r]], k * 12 + r * 4) })
    const edge = mix(0.36, LINE, ease((up - 0.02) / 0.9)), share = (x) => { gl.useProgram(x.p); gl.uniform4fv(x.u("bone"), m); gl.uniformMatrix4fv(x.u("view"), false, view); gl.uniform2f(x.u("size"), cv.width, cv.height); gl.uniform1f(x.u("dpr"), D); gl.uniform1f(x.u("ghost"), 1); gl.uniform3f(x.u("eye"), 0, 0, FAR); gl.uniform1f(x.u("up"), up); gl.uniform1f(x.u("edge"), edge) }
    const into = (target, blend, near) => { gl.bindFramebuffer(gl.FRAMEBUFFER, target); gl.viewport(0, 0, cv.width, cv.height); gl[blend ? "enable" : "disable"](gl.BLEND); gl[near ? "enable" : "disable"](gl.DEPTH_TEST); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(!blend); gl.activeTexture(gl.TEXTURE0) }, skinOn = () => { share(pFlesh); gl.uniform1f(pFlesh.u("turned"), ease(up)); gl.bindTexture(gl.TEXTURE_2D, skinned); gl.bindVertexArray(vFlesh); gl.drawElements(gl.TRIANGLES, finest.T.length, gl.UNSIGNED_INT, 0) }
    return [
      () => { into(whole, false, true); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.useProgram(pMask.p); gl.uniform4fv(pMask.u("bone"), m); gl.uniformMatrix4fv(pMask.u("view"), false, view); gl.bindVertexArray(vFlesh); gl.drawElements(gl.TRIANGLES, finest.T.length, gl.UNSIGNED_INT, 0)
        gl.bindFramebuffer(gl.READ_FRAMEBUFFER, whole); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, flat); gl.blitFramebuffer(0, 0, cv.width, cv.height, 0, 0, cv.width, cv.height, gl.COLOR_BUFFER_BIT, gl.NEAREST) },
      () => { into(skinTarget, false, true); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); skinOn() }, // the tissue as it lies on the moved hand
      () => { into(null, false, true); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.colorMask(false, false, false, false); skinOn(); gl.colorMask(true, true, true, true) }, // unseen: the near side hides the far side
      () => { into(null, true, false); const root = see(spot(p, 0)); gl.useProgram(pMerge.p); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, mask); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, skinPicture); gl.uniform1i(pMerge.u("skin"), 0); gl.uniform1i(pMerge.u("mask"), 1); gl.uniform2f(pMerge.u("from"), Math.round(root[0] * D), Math.round(cv.height - root[1] * D)); gl.uniform1f(pMerge.u("cell"), Math.max(4, Math.round((small() ? 8 : 12) * unit * D))); gl.uniform1f(pMerge.u("edge"), edge); gl.uniform1f(pMerge.u("thick"), clamp(up * 1.6)); gl.bindVertexArray(vNone); gl.drawArrays(gl.TRIANGLES, 0, 3) }, // tissue, cells and darkness together
      () => { into(null, true, true); share(pRings); gl.uniform1f(pRings.u("step_"), STEP * 0.85); gl.bindVertexArray(vRings); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, ring.count) },
      () => { into(null, true, false); gl.useProgram(pOutline.p); gl.uniform1f(pOutline.u("dpr"), D); gl.bindTexture(gl.TEXTURE_2D, mask); gl.bindVertexArray(vNone); gl.drawArrays(gl.TRIANGLES, 0, 3) },
      () => { into(null, true, false); share(pNerves); gl.uniform1f(pNerves.u("front"), front); gl.uniform1f(pNerves.u("calm"), calm); gl.uniform1f(pNerves.u("unit"), small() ? 1 : 1.5); gl.bindVertexArray(vNerves); gl.drawArrays(gl.POINTS, 0, living.count) },
      () => { into(null, true, false); spots((put) => { for (const k of SEEN) { const a = clamp((P[k][1] - edge - 0.02) / 0.03); if (a) put(spot(p, k), small() ? 2.5 : 4.5, 0, 0.75 * a, 0) } }) }] }
  /** The first picture costs the graphics card most: every step is made ready there when it is first drawn. So all are drawn once, unseen, one by one with a pause, while the visitor rests on an earlier screen; a real picture ends this at once */
  async function ready() { for (const t of [1, 0.3]) for (let i = 0; i < 8; i++) { await new Promise((r) => setTimeout(r, 60)); if (shown || !cv.width) return; state(t, 0); pieces()[i]() } }
  return { size, el: cv, /** t: seconds after the arrival; open: 0 to 1, how far it has let go */ show({ t, open }) { t = Math.min(t, WHEN.still); const now = t.toFixed(4) + " " + open.toFixed(3); if (now === was) return; was = now; shown = true; state(t, open); for (const piece of pieces()) piece() }, ready }
}
