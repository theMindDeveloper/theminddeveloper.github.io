// Draws the brain of the page. The screens never do that themselves: they only say which view they want and where it lies (see the top of stage.js).
import { SPREAD, TONE, THROUGH } from "./rest.js"
const A = "/assets/stage-ed049273/", clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), soft = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t) }
const PHONE = Math.min(screen.width, screen.height) <= 480 ? "-phone" : "" // a phone gets the same pictures with the pixels it can show, and half the points of the volume
const mul = (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]], div = (a, b) => { const d = b[0] ** 2 + b[1] ** 2; return [(a[0] * b[0] + a[1] * b[1]) / d, (a[1] * b[0] - a[0] * b[1]) / d] }
const CENTRE = [915, 632] // the middle of the brain on the slice (1760 x 1280)
// Tissue becomes square cells. The grid lies on the plane of the brain, not on the screen; every cell reads the mean brightness of its place and has its own threshold, so that the cells flip one by one.
const CELLS = `uniform vec4 front, cell; // front: a point of the plane and the way from there to where all are cells, divided by its length squared. cell: size on the plane, how far the front has run in, size in pixels of the screen
float chance(vec2 i) { uvec2 q = uvec2(ivec2(i) + 4096) * uvec2(1597334677u, 3812015801u); uint n = (q.x ^ q.y) * 1597334677u; n ^= n >> 15; return float(n * 2246822519u >> 8) / 16777216.; }
bool isCell(vec2 p, out vec2 middle, out vec2 q) { vec2 i = floor(p / cell.x); middle = (i + .5) * cell.x; q = p / cell.x - i - .5; return cell.y > 0. && dot(middle - front.xy, front.zw) - (1. - cell.y) * 1.5 > chance(i); }
float box(float d, float r) { return clamp(r - d + .5, 0., 1.); }
/** the five signs: nothing, dot, hollow, hollow with a core, full */
float mark(float v, vec2 q) { float w = cell.z, d = max(abs(q.x), abs(q.y)) * w, h = .5 * w - max(1., floor(w * .14 + .5)), l = max(1., floor(w / 8.5 + .5)); v *= 1.25;
  return v < .1 ? 0. : v < .22 ? box(d, max(.75, w * .09)) * .51 : v < .4 ? (box(d, h) - box(d, h - l)) * .56 : v < .56 ? (box(d, h) - box(d, h - l) + box(d, max(.75, w * .13))) * .8 : box(d, h) * .92; }
`
function program(G, F) {
  const P = G.createProgram(); for (const [t, s] of [[G.VERTEX_SHADER, VERTEX], [G.FRAGMENT_SHADER, F]]) { const x = G.createShader(t); G.shaderSource(x, s); G.compileShader(x); G.attachShader(P, x) }
  G.linkProgram(P); if (!G.getProgramParameter(P, G.LINK_STATUS)) throw new Error(G.getProgramInfoLog(P) || G.getShaderInfoLog(G.getAttachedShaders(P)[1])); return P
}
const VERTEX = `#version 300 es
void main() { gl_Position = vec4(vec2(gl_VertexID & 1, gl_VertexID >> 1) * 4. - 1., 0., 1.); }`
// The head of the first screen holds this very slice (assets/src/stage/one-brain.py), only turned, moved and scaled. So nothing becomes anything else on the way: the camera goes, and the head round the brain goes dark.
const FRAGMENT = `#version 300 es
precision highp float; out vec4 o; uniform sampler2D head, side, mask, light; uniform vec2 size, a, b, z, m0, c0; uniform vec3 raster; uniform vec3 calm; uniform float sharp, dpr, face, own, lit, low;
vec2 mul(vec2 p, vec2 q) { return vec2(p.x * q.x - p.y * q.y, p.x * q.y + p.y * q.x); } vec2 div(vec2 p, vec2 q) { return vec2(dot(p, q), p.y * q.x - p.x * q.y) / dot(q, q); }
float glow(float g, float l) { float a = g * (1. + 1.5 * l), m = min(1., l * 4.); return mix(a, a < .6 ? a : .6 + .3 * tanh((a - .6) / .3), m); }
${CELLS}float in01(vec2 u) { vec2 s = step(0., u) * step(u, vec2(1.)); return s.x * s.y; }
void main() {
  vec2 m = m0 + div(vec2(gl_FragCoord.x, size.y - gl_FragCoord.y) / dpr - c0, z), s = mul(a, m) + b, uh = m / vec2(1240., 1180.), us = s / vec2(1760., 1280.); // m: the place in the head picture; s: the same place on the slice
  float inside = texture(mask, uh).r * in01(uh), H = texture(head, uh, sharp).r * in01(uh) * (1. - low * clamp((uh.y - .82) / .17, 0., 1.)), S = min(1., glow(texture(side, us, -.6).r * in01(us), lit * texture(light, us).r * in01(us)));
  // the cells stand upright on the screen while the brain turns under them. raster: where the grid begins and the size of a cell, in pixels
  vec2 g = (vec2(gl_FragCoord.x, size.y - gl_FragCoord.y) - raster.xy) / raster.z, i = floor(g), qc = g - i - .5, mc = m0 + div((raster.xy + (i + .5) * raster.z) / dpr - c0, z), sc = mul(a, mc) + b; float cells = 0., brain = max(step(.5, texture(mask, mc / vec2(1240., 1180.)).r), step(.97, own));
  if (brain > 0. && cell.y > 0. && dot(sc - vec2(915., 632.) - front.xy, front.zw) - (1. - cell.y) * 1.5 > chance(i) * calm.x) { vec2 uc = sc / vec2(1760., 1280.); S = mark(glow(textureLod(side, uc, log2(cell.x) - .3).r, lit * textureLod(light, uc, 0.).r) * in01(uc), qc) * calm.y; S = max(S, texture(side, us, -.6).r * calm.z); cells = 1.; }
  o = vec4(vec3(mix(H * mix(face, 1., inside * step(.001, own)), S, max(cells, mix(inside * own, 1., smoothstep(.6, 1., own))))), 1.);
}`

/** The brain of the page, one drawing for every moment: from the head to the slice in it (into), and every plane through the scan and the turn between two of them (cut) */
export async function picture(canvas, img, side) {
  const G = canvas.getContext("webgl2", { alpha: false, antialias: false, powerPreference: "high-performance", preserveDrawingBuffer: false }); if (!G) throw new Error("no WebGL")
  let card = G.getParameter(G.RENDERER); if (card === "WebKit WebGL") card = G.getExtension("WEBGL_debug_renderer_info") ? G.getParameter(37446) : ""
  if (/swiftshader|llvmpipe|basic render/i.test(card) && !globalThis.STAGE_KEEPS_MOVING) throw Object.assign(new Error("no graphics chip, the processor would draw: " + card), { weak: true }) // single frames of seconds. The tests set STAGE_KEEPS_MOVING before the page loads, for they run on such a card and must see the moving version
  const load = async (n) => { const i = new Image(); i.src = A + n; await i.decode(); return i }
  const [json, mask, light] = await Promise.all([fetch(A + "head-one-brain.json").then((r) => r.json()), load("head-one-mask.webp"), load("side-light.webp"), img.decode(), side.decode()])
  const P = program(G, FRAGMENT); G.useProgram(P); G.bindVertexArray(G.createVertexArray())
  const u = (n) => G.getUniformLocation(P, n), U = Object.fromEntries("size a b z m0 c0 raster calm sharp dpr face own lit low front cell".split(" ").map((n) => [n, u(n)])); G.pixelStorei(G.UNPACK_COLORSPACE_CONVERSION_WEBGL, G.NONE)
  const put = (n, name, what, small) => { G.activeTexture(G.TEXTURE0 + n); G.bindTexture(G.TEXTURE_2D, G.createTexture()); what(); if (small) G.generateMipmap(G.TEXTURE_2D); for (const [k, v] of [[G.TEXTURE_MIN_FILTER, small ? G.LINEAR_MIPMAP_LINEAR : G.LINEAR], [G.TEXTURE_MAG_FILTER, G.LINEAR], [G.TEXTURE_WRAP_S, G.CLAMP_TO_EDGE], [G.TEXTURE_WRAP_T, G.CLAMP_TO_EDGE]]) G.texParameteri(G.TEXTURE_2D, k, v); G.uniform1i(u(name), n) }
  const image = (i) => () => G.texImage2D(G.TEXTURE_2D, 0, G.R8, G.RED, G.UNSIGNED_BYTE, i), rest = () => new Promise((r) => setTimeout(r, 30))
  put(0, "head", image(img), true); await rest(); put(1, "side", image(side), true); await rest(); put(3, "mask", image(mask)); put(4, "light", image(light))
  const a = json.turn.map((v) => v * 2), b = json.move, // the head is counted in 1240 x 1180, its large picture has twice as many pixels
    mid = div([CENTRE[0] - b[0], CENTRE[1] - b[1]], a) // the middle of the brain in the head picture
  let dpr = 1, from, to, low = 0, one = 1, mid2 = [0, 0], phone = false
  const views = await planes(G, side), to_ = (s) => ({ x: 400, y: 464, k: 0.442, ...s, ...(phone ? { x: 195, y: 190, k: 0.217, ...s?.phone } : {}) })
  return {
    views, ready: () => views.volume, bring: views.bring,
    /** where the head lies on the screen, and where the slice will rest. rest.mid: the middle of the field, which the time line moves out of the middle of the window */
    measure(w, h, head, rest) { dpr = Math.min(devicePixelRatio || 1, 3); canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr); G.viewport(0, 0, canvas.width, canvas.height); const k = head.width / 1240; from = { k, x: head.left + k * mid[0], y: head.top + k * mid[1] }; to = { k: rest.k * Math.hypot(...a), x: rest.x, y: rest.y }; low = head.low ? 1 : 0; one = rest.one; mid2 = rest.mid; phone = rest.phone },
    /** from a to b, both { view, x, y, k, at }; p 0 to 1; la, lb: how far the fold of each is lit. */
    cut(a, b, p, la, lb) { views.draw({ a, b, p, la, lb, dpr, one, mid: mid2, phone }) },
    into(p, lit, s, run) {
      G.useProgram(P); G.disable(G.BLEND)
      const t = Math.atan2(a[1], a[0]) * p, k = from.k * (to.k / from.k) ** p
      G.uniform2f(U.size, canvas.width, canvas.height); G.uniform1f(U.dpr, dpr); G.uniform2f(U.a, ...a); G.uniform2f(U.b, ...b); G.uniform2f(U.z, k * Math.cos(t), k * Math.sin(t)); G.uniform2f(U.m0, ...mid); G.uniform2f(U.c0, from.x + (to.x - from.x) * p, from.y + (to.y - from.y) * p)
      grid(G, U, to_(s), run, one * dpr)
      const c = to_(s), w1 = Math.max(4, Math.round(c.cells?.size * one * dpr)) || 8, w0 = Math.max(4, Math.round(w1 / c.k / one * from.k / Math.hypot(...a))), wide = k / Math.hypot(...a) * w1 / c.k / one, cx = (from.x + (to.x - from.x) * p) * dpr, cy = (from.y + (to.y - from.y) * p) * dpr, near = 1 - p, w = wide * (1 + (w0 / (from.k / Math.hypot(...a) * w1 / c.k / one) - 1) * near) // at both ends whole pixels: at rest rest.js draws the same cells
      G.uniform3f(U.raster, cx + (Math.round(from.x * dpr) - from.x * dpr) * near, cy + (Math.round(from.y * dpr) - from.y * dpr) * near, w); const t0 = soft(0.25, 0.95, p); G.uniform3f(U.calm, SPREAD + (1 - SPREAD) * t0, TONE + (1 - TONE) * t0, THROUGH * (1 - t0)); G.uniform4f(U.cell, w1 / dpr / one / c.k, c.cells ? run : 0, w, 0); G.uniform1f(U.face, 1 - soft(0, 0.72, p)); G.uniform1f(U.own, soft(0.02, 0.8, p))
      G.uniform1f(U.lit, lit); G.uniform1f(U.low, low); G.uniform1f(U.sharp, -0.5); G.drawArrays(G.TRIANGLES, 0, 3)
    },
  }
}


// ---------- the planes through the scan ----------
// Places in the scan are counted in 0.1 mm. A view is a plane: its middle c, its direction to the right u and downwards v. assets/src/stage/turn.py says where the sharp pictures lie.
const PLANES = `#version 300 es
precision highp float; precision highp sampler3D; out vec4 o; uniform sampler3D scan; uniform sampler2D still, still2, light, tone, noise; uniform vec3 C, U, V, from, stp, size, c, u, v, c2, u2, v2; uniform vec2 win, mid, s, s2; uniform float k, sharp, lit, alpha, has, has2; uniform vec3 fade;
float glow(float g, float l) { float a = g * (1. + 1.5 * l), m = min(1., l * 4.); return mix(a, a < .6 ? a : .6 + .3 * tanh((a - .6) / .3), m); }
${CELLS}float in3(vec3 t) { vec3 j = step(0., t) * step(t, vec3(1.)); return j.x * j.y * j.z; } vec2 onStill(vec3 P) { return vec2(dot(P - c, u), dot(P - c, v)) / s + .5; } float in2(vec2 q) { vec2 i = step(0., q) * step(q, vec2(1.)); return i.x * i.y; }
// The points of the volume hold the calm measured values; the grey curve comes after the enlarging, so an edge lies smooth between the points instead of in stairs along them (assets/src/stage/turn-soft.py)
float grey(float a) { return texture(tone, vec2((a * 255. + .5) / 256., .5)).r; }
/** cubic B-spline, sixty-four points in eight linear reads. The points were made for it, it does not blur */
float cubic(vec3 t) { vec3 x = t * size - .5, i = floor(x), f = x - i, e = 1. - f, a = e * e * e / 6., d = f * f * f / 6., b = 2. / 3. - f * f * (1. - .5 * f), g = a + b, h = 1. - g, l = (i - .5 + b / g) / size, m = (i + 1.5 + d / h) / size;
  return mix(mix(mix(texture(scan, m).r, texture(scan, vec3(l.x, m.yz)).r, g.x), mix(texture(scan, vec3(m.x, l.y, m.z)).r, texture(scan, vec3(l.xy, m.z)).r, g.x), g.y), mix(mix(texture(scan, vec3(m.xy, l.z)).r, texture(scan, vec3(l.x, m.y, l.z)).r, g.x), mix(texture(scan, vec3(m.x, l.yz)).r, texture(scan, l).r, g.x), g.y), g.z); }
float volume(vec2 p, bool fine) { vec3 t = ((C + p.x * U + p.y * V - from) / stp + .5) / size; return in3(t) < 1. ? 0. : grey(fine ? cubic(t) : texture(scan, t).r) * smoothstep(1., .94, t.y); } // the scan ends below in a straight line; it fades there
/** the grain of the slices: chance, point by point of 0.1 mm, 8.5 of 255 in tissue, less in the lightest, none in black. It lies on the plane and moves with the brain; a: how much of it is wanted */
float grain(vec2 p, float g, float a) { return g + a * (texture(noise, p / 256., -.6).r - .5) * .167 * smoothstep(.02, .11, g) * (1. - .4 * smoothstep(.58, .7, g)); }
/** how much a sharp picture may show at a place of the turning plane: all of it where both lie in the same tissue, less with the distance, in 0.1 mm, and none at a steep angle, where it would smear */
float same(vec3 P, vec3 c, vec3 u, vec3 v) { vec3 n = cross(u, v); return (1. - smoothstep(3., 16., abs(dot(P - c, n)))) * smoothstep(.8, .95, abs(dot(n, cross(U, V)))); }
void main() { vec2 p = (vec2(gl_FragCoord.x, win.y - gl_FragCoord.y) - mid) / k, m, w, q0 = onStill(C + p.x * U + p.y * V); bool sign = isCell(p, m, w); vec2 q = sign ? onStill(C + m.x * U + m.y * V) : q0; float g = 0., e = in2(q), fine = texture(still, q0, -.6).r, S = sign ? textureLod(still, q, log2(cell.x) - .3).r : fine;
  if (has < .5 || sharp >= 1.) g = S * e;
  else { float h = cell.x * .25; g = sign ? .25 * (volume(m + vec2(h, h), false) + volume(m + vec2(-h, h), false) + volume(m + vec2(h, -h), false) + volume(m - vec2(h, h), false)) : 0.;
    if (sign) g = mix(g, S * e, sharp); else { vec3 P = C + p.x * U + p.y * V; vec2 r = vec2(dot(P - c2, u2), dot(P - c2, v2)) / s2 + .5; float w1 = max(sharp, same(P, c, u, v)), w2 = has2 * same(P, c2, u2, v2) * (1. - w1); g = w1 + w2 < 1. ? volume(p, true) : 0.; g = mix(g, S * e, w1); g = mix(g, w2 > 0. ? texture(still2, r, -.6).r * in2(r) : 0., w2); g = grain(p, g, sqrt(max(0., 1. - w1 * w1 - w2 * w2))); /* the sharp pictures bring their own grain: together always the same, so no border can be seen */ } }
  g = min(1., glow(g, lit * textureLod(light, q, 0.).r * e)); if (sign) g = mark(g, w);
  float f = fade.x < .5 ? 1. : 1. - smoothstep(fade.y, fade.z, fade.x < 1.5 ? gl_FragCoord.x : win.y - gl_FragCoord.y); o = vec4(vec3(g * f), alpha); }`
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], plus = (a, b, k = 1) => a.map((v, i) => v + b[i] * k), mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t)
/** the turn that brings one view onto another: about which axis, by how much */
function between(a, b) { const A3 = [a.u, a.v, cross(a.u, a.v)], B3 = [b.u, b.v, cross(b.u, b.v)], M = (i, j) => A3[0][j] * B3[0][i] + A3[1][j] * B3[1][i] + A3[2][j] * B3[2][i], angle = Math.acos(clamp((M(0, 0) + M(1, 1) + M(2, 2) - 1) / 2, -1, 1)), s = 2 * Math.sin(angle); return { angle, axis: s > 1e-4 ? [(M(2, 1) - M(1, 2)) / s, (M(0, 2) - M(2, 0)) / s, (M(1, 0) - M(0, 1)) / s] : [0, 1, 0] } }
const turned = (v, { axis, angle }, p) => { const c = Math.cos(angle * p), s = Math.sin(angle * p), x = cross(axis, v), d = dot(axis, v) * (1 - c); return v.map((q, i) => q * c + x[i] * s + axis[i] * d) }

/** the front of cells of one screen, in the plane of its brain. s: where the brain rests; px: pixels of the screen per unit of the stage */
function grid(G, U, s, run, px) {
  const f = s?.cells; if (!f || !(run > 0)) { G.uniform4f(U.front, 0, 0, 0, 0); return G.uniform4f(U.cell, 1, 0, 1, 0) }
  const w = Math.max(4, Math.round(f.size * px)), a = [(f.from[0] - s.x) / s.k, (f.from[1] - s.y) / s.k], b = [(f.to[0] - s.x) / s.k, (f.to[1] - s.y) / s.k], d = [b[0] - a[0], b[1] - a[1]], l = d[0] ** 2 + d[1] ** 2
  G.uniform4f(U.front, a[0], a[1], d[0] / l, d[1] / l); G.uniform4f(U.cell, w / px / s.k, run, w, 0)
}
const TURNED = 0.62, START = 0.38, SHARP = [0.975, 0.998], ease = (v) => v * v * (3 - 2 * v), one_ = (phone) => (phone ? 0.217 : 0.442) // shares of the way: the cut has turned; the camera begins to go close. The sharp picture comes over the last degrees of the turn
async function planes(G, side) {
  const P = program(G, PLANES), I = await (await fetch(A + `views-soft${PHONE}.json`)).json(), U = Object.fromEntries("scan still still2 light tone noise C U V from stp size c u v c2 u2 v2 win mid s s2 k sharp lit alpha has has2 fade front cell".split(" ").map((n) => [n, G.getUniformLocation(P, n)])), pics = {}, turns = {}; let Q = I // the volume in use: how many points, where, and its curve
  const S = { volume: false, I, bring, draw }; let asked = null
  const set = (small) => { for (const [k, v] of [[G.TEXTURE_MIN_FILTER, small ? G.LINEAR_MIPMAP_LINEAR : G.LINEAR], [G.TEXTURE_MAG_FILTER, G.LINEAR], [G.TEXTURE_WRAP_S, G.CLAMP_TO_EDGE], [G.TEXTURE_WRAP_T, G.CLAMP_TO_EDGE]]) G.texParameteri(G.TEXTURE_2D, k, v) }
  const texture = (i, small) => { const t = G.createTexture(); G.activeTexture(G.TEXTURE7); G.bindTexture(G.TEXTURE_2D, t); G.texImage2D(G.TEXTURE_2D, 0, G.R8, G.RED, G.UNSIGNED_BYTE, i); if (small) G.generateMipmap(G.TEXTURE_2D); set(small); return t }
  const none = G.createTexture(); G.activeTexture(G.TEXTURE7); G.bindTexture(G.TEXTURE_2D, none); G.texImage2D(G.TEXTURE_2D, 0, G.R8, 1, 1, 0, G.RED, G.UNSIGNED_BYTE, new Uint8Array(1)); set(false)
  const load = async (n) => createImageBitmap(await (await fetch(A + n)).blob(), { colorSpaceConversion: "none" }) // unpacked beside the page; an <img> would be unpacked once more, on the page, when it goes to the graphics card
  G.activeTexture(G.TEXTURE6); G.bindTexture(G.TEXTURE_3D, G.createTexture()); G.texImage3D(G.TEXTURE_3D, 0, G.R8, 1, 1, 1, 0, G.RED, G.UNSIGNED_BYTE, new Uint8Array(1)); for (const k of [G.TEXTURE_MIN_FILTER, G.TEXTURE_MAG_FILTER]) G.texParameteri(G.TEXTURE_3D, k, G.LINEAR); for (const k of [G.TEXTURE_WRAP_S, G.TEXTURE_WRAP_T, G.TEXTURE_WRAP_R]) G.texParameteri(G.TEXTURE_3D, k, G.CLAMP_TO_EDGE)
  const tone = G.createTexture(), curve = () => { G.activeTexture(G.TEXTURE9); G.bindTexture(G.TEXTURE_2D, tone); G.texImage2D(G.TEXTURE_2D, 0, G.R8, 256, 1, 0, G.RED, G.UNSIGNED_BYTE, Uint8Array.from(Q.curve, (v) => v * 255 + 0.5)); set(false) }; curve()
  let seed = 7; const chance = () => (seed = (seed * 48271) % 2147483647) / 2147483647, bell = () => Math.sqrt(-2 * Math.log(chance())) * Math.cos(6.2832 * chance())
  G.activeTexture(G.TEXTURE11); G.bindTexture(G.TEXTURE_2D, G.createTexture()); G.texImage2D(G.TEXTURE_2D, 0, G.R8, 256, 256, 0, G.RED, G.UNSIGNED_BYTE, Uint8Array.from({ length: 65536 }, () => clamp(127.5 + 51 * bell(), 0, 255))); G.generateMipmap(G.TEXTURE_2D); set(true); for (const k of [G.TEXTURE_WRAP_S, G.TEXTURE_WRAP_T]) G.texParameteri(G.TEXTURE_2D, k, G.REPEAT)
  pics.side = { still: texture(side, true), light: texture(await load("side-light.webp")) }
  /** unpacks one layer after the other beside the page (unpack.js). Where there is no such help, the page does it itself */
  function helper(X, Y) {
    let w = null, n = 0; const open = new Map(), own = (d) => createImageBitmap(new Blob([d], { type: "image/webp" }), { colorSpaceConversion: "none" }), alone = () => { w?.terminate(); w = null; for (const [d, ok, no] of open.values()) own(d).then(ok, no); open.clear() }
    if (globalThis.OffscreenCanvas) try { w = new Worker(new URL("./unpack.js", import.meta.url)); w.onmessage = ({ data: [i, d] }) => { if (!d) return alone(); open.get(i)?.[1](d); open.delete(i) }; w.onerror = alone } catch { w = null }
    return { take: (d) => (w ? new Promise((ok, no) => { open.set(++n, [d, ok, no]); w.postMessage([n, d, X, Y]) }) : own(d)), end: () => w?.terminate() }
  }
  /** one volume, unpacked layer by layer into a texture. quiet(): nothing moves; while something does, only one step for each frame. free: resolves when the next layers may be uploaded */
  async function volume(file, I, some = 8, free, quiet = () => true) {
    const t = performance.now(), b = new Uint8Array(await (await fetch(A + file)).arrayBuffer()); S.speed ??= b.length / (performance.now() - t); const [X, Y, Z] = I.size, help = helper(X, Y); let at = 0; const starts = I.bytes.map((n) => (at += n) - n), V = G.createTexture()
    G.activeTexture(G.TEXTURE5); G.bindTexture(G.TEXTURE_3D, V); G.texStorage3D(G.TEXTURE_3D, 1, G.R8, X, Y, Z); for (const k of [G.TEXTURE_MIN_FILTER, G.TEXTURE_MAG_FILTER]) G.texParameteri(G.TEXTURE_3D, k, G.LINEAR); for (const k of [G.TEXTURE_WRAP_S, G.TEXTURE_WRAP_T, G.TEXTURE_WRAP_R]) G.texParameteri(G.TEXTURE_3D, k, G.CLAMP_TO_EDGE)
    for (let i = 0; i < Z; i += some) { const all = await Promise.all(I.bytes.slice(i, i + some).map((n, j) => help.take(b.slice(starts[i + j], starts[i + j] + n)))); await free?.(); G.activeTexture(G.TEXTURE5); G.bindTexture(G.TEXTURE_3D, V); G.pixelStorei(G.UNPACK_ALIGNMENT, 1); all.forEach((m, j) => { G.texSubImage3D(G.TEXTURE_3D, 0, 0, 0, i + j, X, Y, 1, G.RED, G.UNSIGNED_BYTE, m); m.close?.() }); await new Promise((r) => setTimeout(r, quiet() ? 4 : 16)) }
    help.end()
    return V
  }
  function use(V, I) { G.activeTexture(G.TEXTURE6); const was = G.getParameter(G.TEXTURE_BINDING_3D); G.bindTexture(G.TEXTURE_3D, V); G.deleteTexture(was); Q = I; curve() }
  /** the same brain with points of 0.33 mm instead of 0.5 mm (assets/src/stage/turn-fine.py), for computers: only over a good line (speed: bytes per ms of the first volume on the line, without the unpacking: a busy computer is no slow line), only while nothing moves. At rest the sharp picture is seen and no volume, so nobody sees the exchange */
  async function finer(speed, shown, quiet, wished) {
    const c = navigator.connection; if (PHONE || speed < 150 || /2g/.test(c?.effectiveType ?? "") || c?.saveData || (navigator.deviceMemory ?? 8) < 4 || G.getParameter(G.MAX_3D_TEXTURE_SIZE) < 520) return
    const free = async () => { while (!quiet() || document.hidden) await new Promise((r) => setTimeout(r, 120)) }; await new Promise((r) => setTimeout(r, 400)); while (!wished()) await new Promise((r) => setTimeout(r, 200)); await free()
    const F = await (await fetch(A + "views-fine.json")).json(), V = await volume("volume-fine.bin", F, 2, free, () => false); await free(); use(V, F); S.fine = true; shown()
  }
  /** the sharp pictures and the volume come after the first screen stands, one after the other, in small steps. used: the views the screens really show, the one needed first at the front; shown() after each of them; quiet(): nothing moves at the moment; wished(): the visitor has left the first screen, only then the finer volume is fetched */
  function bring(used = Object.keys(I.views), shown = () => {}, quiet = () => true, wished = () => true) {
    return asked ??= (async () => {
      for (const n of used) if (!pics[n] && I.views[n]) { const v = I.views[n]; pics[n] = { still: v.still === false ? none : texture(await load(n + PHONE + ".webp"), true), light: v.light ? texture(await load(n + "-light.webp")) : none }; shown() }
      const V = await volume(`volume-soft${PHONE}.bin`, I, 8, null, quiet); use(V, I); S.volume = true
      finer(S.speed, shown, quiet, wished).catch((e) => console.warn("The finer volume", e)) // nobody waits for it
    })().catch((e) => { asked = null; throw e })
  }
  /** the point of the plane that lies at (x, y) on the screen: the middle of the brain, or the pixel "at" of the sharp picture */
  const point = (n, at) => { const v = I.views[n], m = at ?? v.middle; return plus(plus(v.c, v.pu, m[0] - v.size[0] / 2), v.pv, m[1] - v.size[1] / 2) }
  function draw({ a, b, p, la, lb, dpr, one, mid, phone }) {
    const G_ = G.canvas, of = (s) => ({ x: 400, y: 464, k: 0.442, ...s, ...(phone ? { x: 195, y: 190, k: 0.217, ...s.phone } : {}) }), A1 = of(a), B1 = of(b), half = phone ? [195, 422] : [720, 450]
    G.useProgram(P); G.uniform1i(U.scan, 6); G.uniform1i(U.still, 7); G.uniform1i(U.light, 8); G.uniform1i(U.tone, 9); G.uniform1i(U.noise, 11); G.uniform1i(U.still2, 10); G.uniform2f(U.win, G_.width, G_.height); G.uniform3fv(U.from, Q.from); G.uniform3fv(U.stp, Q.step); G.uniform3fv(U.size, Q.size)
    const put = (n, w, lit, alpha, { C, U: r, V: d, x, y, k, fade, of, too }) => { const v = I.views[n], t = pics[n] ?? { still: none, light: none }, v2 = I.views[too], t2 = pics[too]; G.uniform1f(U.has2, t2 && t2.still !== none ? 1 : 0); G.activeTexture(G.TEXTURE10); G.bindTexture(G.TEXTURE_2D, t2?.still ?? none); if (v2) { G.uniform3fv(U.c2, v2.c); G.uniform3fv(U.u2, v2.pu); G.uniform3fv(U.v2, v2.pv); G.uniform2fv(U.s2, v2.size) } G.activeTexture(G.TEXTURE7); G.bindTexture(G.TEXTURE_2D, t.still); G.activeTexture(G.TEXTURE8); G.bindTexture(G.TEXTURE_2D, t.light); G.uniform3fv(U.c, v.c); G.uniform3fv(U.u, v.pu); G.uniform3fv(U.v, v.pv); G.uniform2fv(U.s, v.size); G.uniform1f(U.sharp, w); G.uniform1f(U.has, S.volume ? 1 : 0); G.uniform1f(U.lit, lit); G.uniform1f(U.alpha, alpha)
      G.uniform3fv(U.fade, fade); grid(G, U, of, of.run ?? 1, one * dpr); G.uniform3fv(U.C, C); G.uniform3fv(U.U, r); G.uniform3fv(U.V, d); G.uniform2f(U.mid, (mid[0] + (x - half[0]) * one) * dpr, (mid[1] + (y - half[1]) * one) * dpr); G.uniform1f(U.k, k * one * dpr); G.drawArrays(G.TRIANGLES, 0, 3) }
    const edge = (s, w) => { const f = s.fade; if (!f || w <= 0) return [0, 0, 0]; const q = f[0] === "right" ? 0 : 1, end = q ? 900 : 1440, on = (v) => (mid[q] + (v - half[q]) * one) * dpr; return [q + 1, on(f[1] + (end - f[1]) * (1 - w)), on(f[2] + (end * 1.1 - f[2]) * (1 - w))] }
    const rest = (s) => ({ of: s, fade: edge(s, 1), C: point(s.view, s.at), U: I.views[s.view].u, V: I.views[s.view].v, x: s.x, y: s.y, k: s.k }), same = a.view === b.view; G.disable(G.BLEND)
    // Going close (Design), the volume would show its steps. So the cut has turned while the brain is still small, and the camera goes close on the sharp picture; backwards the same the other way round
    const large = (s) => s.k / one_(phone) > 2.5, big = large(A1) !== large(B1), CLOSE = B1.k > A1.k
    if (p <= 0 || p >= 1) return p <= 0 ? put(a.view, big && !CLOSE ? 1 : a.sharp ?? 1, la, 1, rest(A1)) : put(b.view, big && CLOSE ? 1 : b.sharp ?? 1, lb, 1, rest(B1))
    if (!S.volume && !same) { const f = p < 0.5; G.clearColor(0, 0, 0, 1); G.clear(G.COLOR_BUFFER_BIT); G.enable(G.BLEND); G.blendFunc(G.SRC_ALPHA, G.ONE_MINUS_SRC_ALPHA); put((f ? a : b).view, 1, f ? la : lb, soft(0, 1, Math.abs(2 * p - 1)), rest(f ? A1 : B1)); G.disable(G.BLEND); return } // the volume is not there yet: the change goes through black, never two brains at once
    const key = `${a.view}-${b.view}`, back = `${b.view}-${a.view}`, va = I.views[a.view], vb = I.views[b.view], T = turns[key] ??= between(va, vb), way = I.ways[key] ?? (I.ways[back] ? I.ways[back].toReversed() : [point(a.view), point(b.view)]), i = p * (way.length - 1), j = Math.min(way.length - 2, i | 0)
    if (big && !same) {
      const r = CLOSE ? p : 1 - p, t = ease(clamp(r / TURNED)), z = ease(clamp((r - START) / (1 - START))), far = CLOSE ? A1 : B1, close = CLOSE ? B1 : A1, f = CLOSE ? va : vb, view = t < 0.5 ? far : close, w = CLOSE ? way : way.toReversed(), i = t * (w.length - 1), j = Math.min(w.length - 2, i | 0), T2 = CLOSE ? T : (turns[back] ??= between(vb, va)), k = far.k * (close.k / far.k) ** z
      const off = (s, o) => point(s.view, s.at).map((v, d) => v - o[d]), C = plus(plus(mix(w[j], w[j + 1], i - j), off(far, w[0]), 1 - t), off(close, w.at(-1)), 1 - (1 - z) * far.k / k)
      return put(view.view, t < 0.5 ? 0 : soft(SHARP[0], SHARP[1], t), (t < 0.5) === CLOSE ? la : lb, 1, { of: view, too: (t < 0.5 ? close : far).view, fade: close.fade ? edge(close, z) : [0, 0, 0], C, U: turned(f.u, T2, t), V: turned(f.v, T2, t), x: far.x + (close.x - far.x) * z, y: far.y + (close.y - far.y) * z, k })
    }
    const C = plus(plus(mix(way[j], way[j + 1], i - j), point(a.view, A1.at).map((w, d) => w - way[0][d]), 1 - p), point(b.view, B1.at).map((w, d) => w - way.at(-1)[d]), p), near = p < 0.5 ? a : b
    put(near.view, same ? 1 : 0, p < 0.5 ? la : lb, 1, { of: near === a ? A1 : B1, too: same ? "" : (near === a ? b : a).view, fade: A1.fade && B1.fade ? edge(near === a ? A1 : B1, 1) : A1.fade ? edge(A1, 1 - p) : edge(B1, p), C, U: turned(va.u, T, p), V: turned(va.v, T, p), x: A1.x + (B1.x - A1.x) * p, y: A1.y + (B1.y - A1.y) * p, k: A1.k * (B1.k / A1.k) ** p })
  }
  return S
}
