// The real brain as a see-through volume. No library. Only the scan's own brightness decides what is seen: no light, no surface, no shadow.
// const brain = createBrain(gl, { url }); await brain.all; brain.draw({ view, proj, eye, graphColour, graphDepth, focus, quality, size })
// Every value can be changed at any time: brain.look.rim = .5, or for one picture: draw({ look: { rim: .5 } }).
const LOOK = {
  low: .4, high: .8, power: 1.5, density: .03,      // cortex: from which brightness on it is dense, and how dense per mm
  grey: .05, gamma: 7, gain: 4,                     // grey tissue swallows (per mm) but hardly shines, so what lies deeper is darker
  rim: .1, rimTone: .8,                            // edges, where the scan changes fast: how dense, how bright
  clear: 14, ramp: .3,                              // tissue nearer to the eye than this (mm) thins out; ramp 0 to 1: how sharply
  black: .3, white: .85,                            // window, as on a scanner's screen: what is black, what is white
  veil: .85,                                        // the most that tissue may hide of a note
  wall: .65, wallTone: .5,                         // round an open island (focus) the scan's own slice stands as the wall of a room: how solid, how bright
  cut: null,                                        // [nx, ny, nz, d]: tissue with n . world > d is taken away, the real slice shows on the cut
  slab: 0, gap: 0, axis: 2, face: 1, faceTone: 1, outer: 1, outerPower: 1, crisp: 0,
  room: 1,                                          // inside: 1 the scan's slice stands behind the place, 0 the tissue only clears round it
  skin: 0, skinDeep: 5,                             // the first mm of tissue on the way count more: how much more, and how deep (mm)
  slice: .5, sliceBack: .7, sliceFar: .45, behindSlice: .6,          // inside: the scan's own slice stands behind the chosen place. Its brightness, how far behind (share of the radius), its brightness far from the place, how much of the see-through brain stays visible behind it, in its openings
             // slab > 0: opened into slices this thick (mm) with this gap, along 0 forehead, 1 up, 2 side
}
// open 0 to 1 (draw({ open })) moves the cut from outside the brain to its place. isOpen(point, open) says whether a point lies in the part taken away.
// Finished looks. draw({ look: LOOKS.cut }) or createBrain(gl, { look: LOOKS.grey })
const grey = { gamma: 2.6, gain: 1.35, density: .07, grey: .05, rim: .04, rimTone: .5, black: .14, white: .8, low: .35 }
export const LOOKS = {
  // url: the scan with a point every 1/3 mm. small: every 1/2 mm, for telephones and for "save data". Both come from the sharp 0.1 mm slices (assets/src/brain-notes/clean-scan.py)
  confirmed: { url: "/brain/scan-626c702c/brain-033.vol", small: "/brain/scan-626c702c/brain-050.vol", black: 0, white: 1, wall: 0, veil: 1, rim: .07, rimTone: .3, grey: .016, room: 0, density: .02, gain: 3.65 /* soft and see-through, no hard skin: the numbers of the early versions; gain was 3.2, the sharper scan is a little darker */ },
  clear: { url: "/brain/scan-626c702c/brain-whole.vol", black: 0, white: 1, wall: 0, veil: 1, rim: .07, rimTone: .3, density: .02, grey: .016, gain: 3.2, skin: 3.5, outer: .85, outerPower: 1.25, slice: .44 },
}
const VERT = `#version 300 es
out vec2 p; void main() { p = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2.; gl_Position = vec4(p * 2. - 1., 0, 1); }`
const HEAD = `#version 300 es
precision highp float; precision highp sampler3D; in vec2 p;
float GREY(float v) { return .17 * smoothstep(.2, .48, v) + .85 * pow(smoothstep(.42, .96, v), 1.1); }`      // the scan's grey on a cut: white matter dark, cortex bright, clefts black
// the scan on a finer grid, read with a smooth cubic curve: without it the voxel rows show as fine stripes
// second channel: how much the brightness changes across 1.2 mm
// FINE: the smooth curve, for movement. EXACT: a curve that passes through every measured value, on a grid three times as dense, for the picture at rest
const FINE = HEAD + `uniform sampler3D vol; uniform float layer, vox; uniform vec3 size, fine; out vec4 o;
float at(vec3 c) { vec3 i = floor(c), f = c - i, g = 1. - f; vec3 w0 = g * g * g / 6., w1 = 2. / 3. - f * f * (2. - f) * .5, w3 = f * f * f / 6., w2 = 1. - w0 - w1 - w3, a = w0 + w1, b = w2 + w3;
  vec3 pa = (i - .5 + w1 / a) / size, pb = (i + 1.5 + w3 / b) / size; float s = 0.;
  for (int k = 0; k < 8; k++) { vec3 m = vec3(k & 1, k >> 1 & 1, k >> 2); vec3 w = mix(a, b, m); s += w.x * w.y * w.z * texture(vol, mix(pa, pb, m)).r; } return s; }
float exact(vec3 c) { vec3 i = floor(c), f = c - i, a = f * (-.5 + f * (1. - .5 * f)), e = f * f * (-.5 + .5 * f), m = 1. - a - e, t = f * (.5 + f * (2. - 1.5 * f)) / m; vec3 P[3] = vec3[3]((i - .5) / size, (i + .5 + t) / size, (i + 2.5) / size), W[3] = vec3[3](a, m, e); float s = 0.;
  for (int k = 0; k < 27; k++) { int x = k % 3, y = k / 3 % 3, z = k / 9; s += W[x].x * W[y].y * W[z].z * texture(vol, vec3(P[x].x, P[y].y, P[z].z)).r; } return clamp(s, 0., 1.); }
float by(vec3 c) { return texture(vol, (c + .5) / size).r; }
void main() { vec3 c = vec3(gl_FragCoord.xy, layer + .5) / fine * size - .5; vec2 e = vec2(.6 / vox, 0);
  o = vec4(mix(at(c), exact(c), .3), length(vec3(by(c + e.xyy) - by(c - e.xyy), by(c + e.yxy) - by(c - e.yxy), by(c + e.yyx) - by(c - e.yyx))), 0, 1); }`
const EXACT = HEAD + `uniform sampler3D vol; uniform float layer, vox; uniform vec3 size, fine; out vec4 o;
float at(vec3 c) { vec3 i = floor(c), f = c - i, a = f * (-.5 + f * (1. - .5 * f)), e = f * f * (-.5 + .5 * f), m = 1. - a - e, t = f * (.5 + f * (2. - 1.5 * f)) / m; vec3 P[3] = vec3[3]((i - .5) / size, (i + .5 + t) / size, (i + 2.5) / size), W[3] = vec3[3](a, m, e); float s = 0.;
  for (int k = 0; k < 27; k++) { int x = k % 3, y = k / 3 % 3, z = k / 9; s += W[x].x * W[y].y * W[z].z * texture(vol, vec3(P[x].x, P[y].y, P[z].z)).r; } return clamp(s, 0., 1.); }
float by(vec3 c) { return texture(vol, (c + .5) / size).r; }
void main() { vec3 c = vec3(gl_FragCoord.xy, layer + .5) / fine * size - .5; vec2 e = vec2(.6 / vox, 0);
  o = vec4(at(c), length(vec3(by(c + e.xyy) - by(c - e.xyy), by(c + e.yxy) - by(c - e.yxy), by(c + e.yyx) - by(c - e.yyx))), 0, 1); }`
// coarse map, 8 voxels a cell: is there anything here at all?
const FULL = HEAD + `uniform sampler3D vol; uniform float layer; uniform vec3 size; out vec4 o;
void main() { ivec3 c = ivec3(gl_FragCoord.xy, layer) * 8, n = ivec3(size) - 1; float m = 0.;
  for (int z = -1; z < 9; z++) for (int y = -1; y < 9; y++) for (int x = -1; x < 9; x++) m = max(m, texelFetch(vol, clamp(c + ivec3(x, y, z), ivec3(0), n), 0).r); o = vec4(m, 0, 0, 1); }`
const MARCH = HEAD + `const float LIFT = .25;
uniform sampler3D vol, full; uniform highp sampler2D gDepth; uniform mat4 inv; uniform vec3 eye, first, step_, size, cells; uniform vec4 focus, plane; uniform float focusOn, behindSlice, hasGraph, dt, seed, long_, enough; uniform vec2 nudge;
uniform float low, high, power, density, grey, gamma, gain, rim, rimTone, clear_, ramp, slab, gap, face, faceTone, black, white, wall, wallTone, skin, skinDeep, room_; uniform int axis; out vec4 o;
void main() {
  vec4 h = inv * vec4((p + nudge) * 2. - 1., 1, 1); vec3 dir = normalize(h.xyz / h.w - eye), one = vec3(axis == 0, axis == 1, axis == 2);
  vec3 c0 = first - .5 * step_, c1 = first + (size - .5) * step_, open = one * (slab > 0. ? gap / slab : 0.) + 1.;
  vec3 a = (min(c0, c1) * open - eye) / dir, b = (max(c0, c1) * open - eye) / dir, lo = min(a, b), hi = max(a, b);
  float t = max(0., max(lo.x, max(lo.y, lo.z))), end = min(hi.x, min(hi.y, hi.z)); bool onCut = false; o = vec4(0);
  if (clear_ > 0.) t = max(t, clear_ * ramp);                                                    // nearer than this nothing is shown
  if (end <= t) return;
  float stop = 1e9; if (hasGraph > .5) { float d = texture(gDepth, p + nudge).r; if (d < 1.) { vec4 w = inv * vec4(vec3(p + nudge, d) * 2. - 1., 1); stop = length(w.xyz / w.w - eye); } }
  float vox = abs(step_.x), ds = dt * vox, t0 = ds, along1 = dot(dir, one), pitch = slab + gap; if (!onCut) t += t0 * fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715))) + seed);
  t0 = t; vec3 qd = dir / step_, inv_ = 1. / qd; vec2 F = vec2(0), A = vec2(0); bool behind = false, gone = false; float deep = 0.; float n = dot(plane.xyz, dir), wallAt = focusOn > 0. && n < 0. ? (plane.w - dot(plane.xyz, eye)) / n : 1e9; bool past = false;
  if (focusOn > .97 && wallAt < 1e8) { t = max(t, wallAt); if (face > .99 && t < end && wallAt >= t) { vec3 u = ((eye + dir * t - first) / step_ + .5) / size; if (texture(vol, u).r > .46) return; } } if (end <= t) return;        // solid slice: nothing behind it can be seen
  float back = -1., last = 1e9; if (room_ < .5 && focusOn > 0.) { vec3 m = eye - focus.xyz; float b = dot(m, dir), h = b * b - dot(m, m) + focus.w * focus.w; if (h > 0.) back = sqrt(h) - b; if (back <= t) back = -1.; else last = back + 45. + 160. * (1. - smoothstep(.05, .7, sqrt(h) / focus.w)); }
  for (int i = 0; i < 1600; i++) {
    if (!behind && t >= stop) { F = A; A = vec2(0); behind = true; }
    if (t > min(end, last) || A.y > enough) break;                                                    // the confirmed look ends 45 mm behind the cleared place, softly and without a rim
    vec3 w = eye + dir * t; float room = 1e9;
    if (slab > 0.) { float x = dot(w, one), c = floor(x / pitch + .5), m = x - c * pitch;             // pushed-apart slices: where does this point come from?
      if (abs(m) > slab * .5) { float g = along1 > 0. ? (m > 0. ? pitch - slab * .5 : -slab * .5) - m : m - (m > 0. ? slab * .5 : slab * .5 - pitch); t += max(g / max(abs(along1), 1e-4), 0.) + .02 * vox; gone = true; continue; }
      if (gone) onCut = true; gone = false; room = ((along1 > 0. ? slab * .5 - m : m + slab * .5)) / max(abs(along1), 1e-4) + .02 * vox; w -= one * c * gap; }
    vec3 q = (w - first) / step_ + .5, c = floor(q / 8.);
    if (texelFetch(full, ivec3(clamp(c, vec3(0), cells - 1.)), 0).r < .03) {                       // empty cell: jump to its far side
      vec3 e = ((c + step(vec3(0), qd)) * 8. - q) * inv_; float to = max(ds, min(e.x, min(e.y, e.z)) + .02 * vox); if (slab <= 0.) { float g = dt * vox; to = t0 + ceil((t + to - t0) / g) * g - t; } t += min(room, to); onCut = false; continue; }  // it lands on the ray's own steps again: otherwise all rays start on the wall of the cell, and stripes show
    vec2 s = texture(vol, q / size).rg; float v = s.x;
    float body = pow(smoothstep(low, high, v), power) * density + grey * smoothstep(.22, .36, v), edge = min(1., 3. * s.y); edge *= edge * rim * smoothstep(.26, .5, v);
    body *= 1. + skin * exp(-deep / skinDeep); deep += ds * smoothstep(.25, .45, v); float k = body + edge, tone = (body * pow(v + LIFT * s.y * (1. - smoothstep(.4, .7, v)), gamma) * gain + edge * rimTone * v * 1.3) / max(k, 1e-5);
    float thin = clear_ > 0. ? smoothstep(clear_ * ramp, clear_, t) : 1.;
    if (room_ < .5) { if (focusOn > 0.) { vec3 to = focus.xyz - eye; float lf = max(length(to), 1e-3); to /= lf; float al = dot(w - eye, to); vec3 off = al < lf ? w - eye - to * al : w - focus.xyz;      // the confirmed look: clear round the point and on the way to it
      thin *= 1. - focusOn * (1. - smoothstep(.55, 1., length(off) / (focus.w * (al < lf ? mix(.6, 1., clamp(al / lf, 0., 1.)) : 1.)))); } }
    else { if (!past && t >= wallAt) past = true; } if (room_ > .5) thin *= past ? mix(1., behindSlice * smoothstep(0., 3., t - wallAt), focusOn) : 1. - focusOn;                                                                               // inside: the slice takes over from the see-through tissue
    if (last < 1e8) thin *= 1. - smoothstep(last - 18., last, t);
    if (thin < .06 && t + 5. * ds < stop) { t += min(room, ds); onCut = false; continue; }               // cleared tissue: longer steps
    ds = dt * vox * (1. + long_ * smoothstep(6., 30., deep));                                             // deep inside, longer steps: there only the soft veil is left
    float alpha = 1. - exp(-k * thin * ds);
    if (onCut) { alpha = face * thin * smoothstep(.27, .43, v); tone = black + (white - black) * faceTone * GREY(v); onCut = false; }       // the cut face is the scan's real slice
    A += (1. - A.y) * alpha * vec2(tone, 1); t += min(ds, room); }
  vec2 T = behind ? F + (1. - F.y) * A : A; if (!behind) F = A;                                  // F: the tissue in front of the graph, T: all of it. T has no edge along a line, so none can show there when the picture is enlarged
  F.x = max(0., F.x - black * F.y) / (white - black); T.x = max(0., T.x - black * T.y) / (white - black); o = vec4(F, T); }`
// the cut in its own picture: while moving in fewer points than the screen has, at rest in all of them
const FACE = HEAD + `uniform sampler3D vol; uniform mat4 inv; uniform vec3 eye, first, step_, size; uniform vec4 cut, focus; uniform vec2 pixel; uniform int points; uniform float focusOn, faceTone, face, sliceFar, dark, warp, match; uniform sampler2D map, still; uniform vec4 place; uniform vec3 across, down; uniform float front; out vec4 o; // front: the slice is the front cut, across and down lead from y, z in mm to its picture. place: the pixel of the sharp slice at 0, 0 mm, and its size (0: there is none)
float at(vec3 c) { vec3 i = floor(c), f = c - i, g = 1. - f; vec3 w0 = g * g * g / 6., w1 = 2. / 3. - f * f * (2. - f) * .5, w3 = f * f * f / 6., w2 = 1. - w0 - w1 - w3, a = w0 + w1, b = w2 + w3, n = vec3(textureSize(vol, 0));
  vec3 pa = (i - .5 + w1 / a) / n, pb = (i + 1.5 + w3 / b) / n; float s = 0.;
  for (int k = 0; k < 8; k++) { vec3 m = vec3(k & 1, k >> 1 & 1, k >> 2); vec3 w = mix(a, b, m); s += w.x * w.y * w.z * texture(vol, mix(pa, pb, m)).r; } return s; }
float R(vec3 u) { return texture(vol, u).r; }
void main() {
  vec4 h0 = inv * vec4(p * 2. - 1., 1, 1); vec3 d0 = normalize(h0.xyz / h0.w - eye); vec3 w0 = eye + d0 * (cut.w - dot(cut.xyz, eye)) / dot(cut.xyz, d0); vec2 q0 = (front > .5 ? w0.zy : w0.xy) * 10.; float lod = log2(max(length(dFdx(q0)), 1e-3)) - .6;
  vec2 F = vec2(0); float shut = -1.;                                                           // the cut: an exact plane, four points a pixel, read smoothly (one or two on sharp screens and while moving)
  for (int k = 0; k < points; k++) { vec4 h = inv * vec4((p + (points > 2 ? vec2(k & 1, k >> 1) - .5 : points > 1 ? vec2(k) - .5 : vec2(0)) * .5 * pixel) * 2. - 1., 1, 1); vec3 d = normalize(h.xyz / h.w - eye); float n = dot(cut.xyz, d), q = (cut.w - dot(cut.xyz, eye)) / n; if (n >= 0. || q <= 0.) continue;
    vec3 w = eye + d * q; vec4 m = texture(map, (w.xy + vec2(100.5, 80.5)) / vec2(201, 161)); vec4 seen = vec4(0); if (front > .5) { vec2 s = vec2(dot(across, vec3(w.yz, 1)), dot(down, vec3(w.yz, 1))); if (all(greaterThan(s, vec2(0))) && all(lessThan(s, vec2(1)))) seen = textureLod(still, s, lod); m = vec4(0, 0, seen.a, 0); } w.xy += m.rg * warp;            // bent onto the drawn brain of the page (head.js)
    vec3 u = ((w - first) / step_ + .5) / size; if (any(lessThan(u, vec3(0))) || any(greaterThan(u, vec3(1)))) continue;
    float v = at(u * vec3(textureSize(vol, 0)) - .5), a = smoothstep(.27, .43, v);
    if (shut < 0.) { shut = 0.; vec3 e1 = normalize(cross(cut.xyz, vec3(0, 1, .01))), e2 = cross(cut.xyz, e1);     // a cleft with tissue on both sides stays black, as on the scan; wide openings show the brain behind
      float sum = 0.; if (v < .5) for (int m = 0; m < 6; m++) { float c = float(m) * .5236; vec3 x = (e1 * cos(c) + e2 * sin(c)) / step_ / size; float c2 = 0.; for (float l = .9; l < 2.; l += .9) c2 = max(c2, smoothstep(.2, .45, min(R(u + x * l), R(u - x * l)))); sum += c2; } shut = smoothstep(.4, 2.6, sum); }
    a = max(a, shut) * face; a = max(a * mix(1., m.b, warp), match * warp * m.b); float far = length(eye + d * q - focus.xyz) / focus.w; float lit = mix(1., sliceFar, smoothstep(1., 3.2, far));
    if (a <= 0.) continue;
    float own = lit * (faceTone * GREY(mix(max(v, .33), v, shut)) + dark * smoothstep(.2, .45, v) * (1. - smoothstep(.45, .7, v))), like = mix(.1, mix(.32, .5, smoothstep(.45, .85, v)), smoothstep(.17, .4, v)) * pow(max(m.a, .02) / .4, .75); if (front > .5) like = seen.r / max(seen.a, .01); else if (place.z > 0.) like = textureLod(still, (place.xy + w.xy * vec2(10, -10)) / place.zw, lod).r;      // like: the light of the drawing, the folds of the scan
    F += a / float(points) * vec2(mix(own, like, match), 1); }
  o = vec4(F, 0, 1); }`
// the graph lies between the tissue in front of it and the tissue behind it, at the full size of the screen
const JOIN = HEAD + `uniform sampler2D tissue, face, tissue2, face2, graph, gDepth; uniform mat4 inv; uniform vec4 cut; uniform float sharp, hasGraph, veil, outer, outerPower, inside, crisp; uniform vec2 unit; uniform float quiet, lightness, edge, exact; uniform vec2 grain; out vec4 o;
vec4 T(vec2 q) { return sharp <= 0. ? texture(tissue, q) : sharp >= 1. ? texture(tissue2, q) : mix(texture(tissue, q), texture(tissue2, q), sharp); }
vec2 curve(sampler2D s) { vec2 n = vec2(textureSize(s, 0)), x = p * n, c = floor(x - .5) + .5, f = x - c;                 // enlarged with a smooth curve that keeps edges crisp
  vec2 a = f * (-.5 + f * (1. - .5 * f)), b = 1. + f * f * (-2.5 + 1.5 * f), d = f * (.5 + f * (2. - 1.5 * f)), e = f * f * (-.5 + .5 * f), m = b + d; vec2 q[3] = vec2[3]((c - 1.) / n, (c + d / m) / n, (c + 2.) / n), w[3] = vec2[3](a, m, e);
  vec2 sum = vec2(0); for (int j = 0; j < 3; j++) for (int i = 0; i < 3; i++) if (i == 1 || j == 1) sum += w[i].x * w[j].y * texture(s, vec2(q[i].x, q[j].y)).rg; float total = a.x * m.y + e.x * m.y + m.x * (a.y + m.y + e.y); return clamp(sum / total, 0., 1.); }
void main() { vec4 t = vec4(0); vec2 F = vec2(0); if (sharp < 1.) { t = texture(tissue, p); F = curve(face); } if (sharp > 0.) { t = mix(t, texture(tissue2, p), sharp); F = mix(F, texture(face2, p).rg, sharp); }
  if (sharp < 1.) { vec2 e = 1. / vec2(textureSize(tissue, 0)); vec4 s = vec4(0); for (int i = 0; i < 9; i++) { ivec2 k = ivec2(i % 3, i / 3) - 1; s += (k.x == 0 ? .5 : .25) * (k.y == 0 ? .5 : .25) * texture(tissue, p + vec2(k) * e); } t = mix(s, t, sharp); }   // no grain while it moves: its pattern is even over three by three points
  if (sharp > 0.) { vec4 s = vec4(0); for (int i = 0; i < 9; i++) { ivec2 k = ivec2(i % 3, i / 3) - 1; s += (k.x == 0 ? .54 : .23) * (k.y == 0 ? .54 : .23) * T(p + vec2(k) * grain * mix(1., .6, exact)); } t = s; }        // over a fifth of a millimetre: the rows of the scan's grid would show as fine stripes
  { vec2 s = vec2(0), e = max(grain * 2.6, sharp < 1. ? 1.7 / vec2(textureSize(tissue, 0)) : vec2(0)); for (int i = 0; i < 8; i++) { float w = float(i) * .7854; s += T(p + vec2(cos(w), sin(w)) * e).zw / 8.; }              // what the smooth reading of the scan takes from an edge comes back: against the half millimetre round it
    float z = clamp(t.z + edge * (t.z - s.x), 0., max(t.w, t.z)); t.x *= z / max(t.z, 1e-3); t.z = z; }
  if (crisp > 0.) { vec4 a = vec4(0), b = vec4(0); for (int i = 0; i < 6; i++) { float w = float(i) * 1.0472; vec2 u = vec2(cos(w), sin(w)) * unit; a += T(p + u * 5.); b += T(p + u.yx * 17.); }              // inside, close to the eye the scan is soft: its folds are drawn clearer against what lies round them
    float z = clamp(t.z + crisp * (1.1 * (t.z - a.z / 6.) + .9 * (t.z - b.z / 6.)), 0., max(t.w, t.z)); t.x *= z / max(t.z, 1e-3); t.z = z; }                    // only the sum of all tissue: it has no edge along a line
  vec2 full = max(t.yw, 1e-4); t.xz = full * pow(max(t.xz / full, 0.), vec2(outerPower)) * outer; t.xz /= 1. + .333 * t.xz * t.xz;      // bright edges are held back, as on film. The outside, darker and quieter than the slice
  t.zw = max(t.zw - t.xy, 0.); t.z = min(t.z / max(1. - t.y, .02), 1.);                               // from here on z is the tissue behind the graph alone
  F *= inside; vec4 g = hasGraph > .5 ? texture(graph, p) : vec4(0); float D = hasGraph > .5 ? texture(gDepth, p).r : 1.;
  if (quiet > 0.) { float S = T(p).z, wide = 0.; for (int i = 0; i < 12; i++) { float w = float(i) * .5236; wide += T(p + vec2(cos(w), sin(w)) * (i % 2 == 0 ? 24. : 13.) * unit).z / 12.; }        // the net has come: the tissue becomes even and quiet, so that the net is the brightest. Light and dark parts come closer together, the folds stay as clear as they are
    float r = S / max(wide, .02), want = lightness * pow(wide, .42) * max(0., 1. + (min(r, 2.1) - 1.) * .8), k = mix(1., want / max(S, .02), quiet); t.xz *= k; F.x *= mix(k, 1., inside); }
  bool before = false; if (D < 1. && g.a > 0.) { vec4 w = inv * vec4(vec3(p, D) * 2. - 1., 1); before = dot(cut.xyz, cut.xyz) > 0. && dot(cut.xyz, w.xyz / w.w) > cut.w; }
  if (before) { o = vec4(t.x + (1. - t.y) * (g.rgb + (1. - g.a) * (F.x + (1. - F.y) * t.z)), 1); return; }           // in the opened part nothing veils a note
  float all = 1. - (1. - F.y) * (1. - t.y), less = g.a > .004 && all > veil ? veil / all : 1.;
  o = vec4(vec3((F.x + (1. - F.y) * t.x) * less) + (1. - all * less) * (g.rgb + (1. - g.a) * t.z), 1); }`

const invert = (m) => { const o = new Float32Array(16), a = [...m], b = [1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]; for (let c = 0; c < 4; c++) { let r = c; for (let i = c; i < 4; i++) if (Math.abs(a[i * 4 + c]) > Math.abs(a[r * 4 + c])) r = i
  for (let k = 0; k < 4; k++) { [a[c * 4 + k], a[r * 4 + k]] = [a[r * 4 + k], a[c * 4 + k]]; [b[c * 4 + k], b[r * 4 + k]] = [b[r * 4 + k], b[c * 4 + k]] } const d = a[c * 4 + c]; for (let k = 0; k < 4; k++) { a[c * 4 + k] /= d; b[c * 4 + k] /= d }
  for (let i = 0; i < 4; i++) if (i !== c) { const f = a[i * 4 + c]; for (let k = 0; k < 4; k++) { a[i * 4 + k] -= f * a[c * 4 + k]; b[i * 4 + k] -= f * b[c * 4 + k] } } } o.set(b); return o }
const mul = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) o[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k]; return o }

const mix_ = (a, b, t) => a + (b - a) * t, TILES = [6, 8], PASSES = 3
const ALL = TILES[0] * TILES[1], halton = (i, b) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b) } return r }
export function createBrain(gl, { url = "/brain/scan-626c702c/brain-033.vol", look = {}, small = false, exact = !small && (navigator.deviceMemory ?? 8) >= 8 } = {}) {
  url = look.url ? new URL((small && look.small) || look.url, import.meta.url).href : url; const L = { ...LOOK, ...look }; if (small) L.gain *= 1.2 /* the small scan has lower peaks: the same brightness as the large one */; const G = gl, vao = G.createVertexArray(); let vol, full, raw, dense, info; const arrives = fetch(url); arrives.catch(() => {}); let got = 0, total = 0; const pics = {}, keys = {}; let many = 2, paced = 0; const pace = (t) => { const gap = t - paced; paced = t; if (gap < 100) many = Math.max(1, Math.min(12, gap < 21 ? many + 1 : gap > 34 ? many / 2 : many)) }; let part = 0, moved = false, sharp = 1, since = 0
  // All programs are compiled at the same time, beside the page where the browser can do that; nobody asks for one before it is done, because the question would hold everything up
  const beside = G.getExtension("KHR_parallel_shader_compile"), making = []
  const program = (f) => { const p = G.createProgram(), parts = [[G.VERTEX_SHADER, VERT], [G.FRAGMENT_SHADER, f]].map(([t, s]) => { const h = G.createShader(t); G.shaderSource(h, s); G.compileShader(h); G.attachShader(p, h); return h }); G.linkProgram(p); const o = { p, u: {}, parts }; making.push(o); return o }
  const made = async () => { while (beside && !G.isContextLost() && making.some((o) => !G.getProgramParameter(o.p, beside.COMPLETION_STATUS_KHR))) await new Promise((ok) => setTimeout(ok, 8))
    for (const o of making) { if (!G.getProgramParameter(o.p, G.LINK_STATUS)) throw Error(o.parts.map((h) => G.getShaderInfoLog(h)).join(" ") || G.getProgramInfoLog(o.p) || "program"); for (let i = 0, n = G.getProgramParameter(o.p, G.ACTIVE_UNIFORMS); i < n; i++) { const a = G.getActiveUniform(o.p, i).name; o.u[a] = G.getUniformLocation(o.p, a) } } }
  const bind = (unit, kind, t, loc) => { G.activeTexture(G.TEXTURE0 + unit); G.bindTexture(kind, t); G.uniform1i(loc, unit) }
  const volume = (fmt, x, y, z, filter) => { const t = G.createTexture(); G.activeTexture(G.TEXTURE0); G.bindTexture(G.TEXTURE_3D, t); G.texStorage3D(G.TEXTURE_3D, 1, fmt, x, y, z); for (const k of [G.TEXTURE_WRAP_S, G.TEXTURE_WRAP_T, G.TEXTURE_WRAP_R]) G.texParameteri(G.TEXTURE_3D, k, G.CLAMP_TO_EDGE); G.texParameteri(G.TEXTURE_3D, G.TEXTURE_MIN_FILTER, filter); G.texParameteri(G.TEXTURE_3D, G.TEXTURE_MAG_FILTER, filter); return t }
  const flat = () => { G.disable(G.DEPTH_TEST); G.disable(G.BLEND); G.disable(G.CULL_FACE); G.disable(G.SCISSOR_TEST); G.bindVertexArray(vao) }
  const march = program(MARCH), cutting = program(FACE), join = program(JOIN), prs = [program(small ? FINE.replace("exact(c), .3)", "exact(c), .6)") : FINE) /* the small scan is read firmer: there this grid is also the one for the picture at rest */, program(FULL), program(EXACT)], programs = made(); programs.catch(() => {})
  const float = G.getExtension("EXT_color_buffer_float") || G.getExtension("EXT_color_buffer_half_float") // with it the still picture is the mean of several, each looked at from slightly other places: no grain is left
  const picture = (name, w, h, format = G.RGBA8) => { w = Math.max(1, Math.round(w)); h = Math.max(1, Math.round(h)); let q = pics[name]; if (q && q.w === w && q.h === h) return q; if (q) { G.deleteTexture(q.t); G.deleteFramebuffer(q.f) } keys[name] = null
    const t = G.createTexture(), f = G.createFramebuffer(); G.activeTexture(G.TEXTURE0); G.bindTexture(G.TEXTURE_2D, t); G.texStorage2D(G.TEXTURE_2D, 1, format, w, h); for (const [k, v] of [[G.TEXTURE_MIN_FILTER, G.LINEAR], [G.TEXTURE_MAG_FILTER, G.LINEAR], [G.TEXTURE_WRAP_S, G.CLAMP_TO_EDGE], [G.TEXTURE_WRAP_T, G.CLAMP_TO_EDGE]]) G.texParameteri(G.TEXTURE_2D, k, v)
    G.bindFramebuffer(G.FRAMEBUFFER, f); G.framebufferTexture2D(G.FRAMEBUFFER, G.COLOR_ATTACHMENT0, G.TEXTURE_2D, t, 0); return pics[name] = { t, f, w, h } }

  // ---------- the scan comes in ----------
  // Its slices lie in the file from the inside out (info.from): first the one the way in begins on and all behind it, then what lies in front. Every slice is unpacked beside the page as soon as it is there (unpack.js),
  // goes to the graphics card in small pieces, one for each frame, and there onto the finer grid. So the picture can move while the rest arrives.
  const has = { near: false, behind: false, all: false, exact: false }, REACH = 4 // near: the slice of the start. REACH: so many slices on each side a layer of the finer grid reads
  let arrived = null, busy = () => false, tellBegun, tellSoon, tellFirst, tellAll, no; const begun = new Promise((ok) => (tellBegun = ok)), soon = new Promise((ok) => (tellSoon = ok)), first = new Promise((ok) => (tellFirst = ok)), all = new Promise((ok, bad) => { tellAll = ok; no = bad }); all.catch(() => {})
  const range = (a, b, by = 1) => Array.from({ length: Math.max(0, Math.ceil((b - a) / by)) }, (_, i) => a + i * by)
  async function read() {
    const r = await arrives; if (!r.ok) throw Error("volume " + r.status); const from = r.body.getReader(), t0 = performance.now(); let buf = new Uint8Array(5e6), begin = 0, next = 0, order, at, take
    for (;;) { const { done, value } = await from.read(); if (done) break
      if (got + value.length > buf.length) { const more = new Uint8Array(Math.max(buf.length * 2, got + value.length)); more.set(buf.subarray(0, got)); buf = more } buf.set(value, got); got += value.length
      if (!info && got > 8) { const n = new DataView(buf.buffer).getUint32(4, true); if (got < 8 + n) continue; await programs; const i = JSON.parse(new TextDecoder().decode(buf.subarray(8, 8 + n))); begin = at = 8 + n; total = begin + i.bytes.reduce((a, b) => a + b, 0); const Z = i.size[2], f = i.from ?? 0; order = [...range(f, Z), ...range(0, f).reverse()]; take = room(i, order) }
      if (!info) continue
      while (next < order.length && at + info.bytes[order[next]] <= got) { const z = order[next++]; take(z, buf.slice(at, (at += info.bytes[z]))) }
      const past = performance.now() - t0, rest = ((total - got) / got) * past; if (got === total || (past > 150 && got > total / 4 && rest < 800)) tellSoon() }
    if (!info || next < order.length) throw Error("volume cut off")
  }
  /** room for the whole scan on the graphics card. Gives back what takes in one slice */
  function room(i, order) {
    info = i; const [X, Y, Z] = info.size, size = info.size.map((s, k) => Math.round(s * Math.abs(info.step[k]) / .4)), most = info.size.map((s) => Math.round(s * 1.12)), first = info.from ?? 0; info.cells = info.size.map((s) => Math.ceil(s / 8))
    const end = info.size.map((s, k) => info.first[k] + (s - 1) * info.step[k]); info.min = end.map((e, k) => Math.min(e, info.first[k])); info.max = end.map((e, k) => Math.max(e, info.first[k]))
    raw = volume(G.R8, X, Y, Z, G.LINEAR); vol = volume(G.RG8, ...size, G.LINEAR); full = volume(G.R8, ...info.cells, G.NEAREST)
    // the layers of the finer grid and of the coarse map, in the order in which their slices come. One of the coarse map comes early: each program costs a moment when it is first used, and that must not fall into the way in
    const have = new Uint8Array(Z), clip = (v) => Math.max(0, Math.min(Z - 1, v)), plan = (kind, n, reach) => { const l = range(0, n).map((k) => { const [a, b] = reach(k); return { kind, k, a: clip(a), b: clip(b) } }); return [l.filter((q) => q.a >= first), l.filter((q) => q.a < first).reverse()] }
    const over = (n) => (k) => { const c = ((k + 0.5) / n) * Z - 0.5; return [Math.floor(c) - REACH, Math.ceil(c) + REACH] }, [f1, f2] = plan(0, size[2], over(size[2])), [c1, c2] = plan(1, info.cells[2], (z) => [8 * z - 1, 8 * z + 8]), jobs = [...f1.slice(0, 12), ...c1.slice(0, 1), ...f1.slice(12), ...c1.slice(1), ...c2, ...f2], whole = jobs.length // up to here everything one needs; the dense grid for the picture at rest follows when nothing waits for it
    if (exact) for (const l of plan(2, most[2], over(most[2]))) jobs.push(...l)
    const near = 13, behind = c1.length + f1.length, to = [[vol, size[0], size[1]], [full, info.cells[0], info.cells[1]], [null, most[0], most[1]]], fb = G.createFramebuffer(), come = []; let next = 0, n = 12, last = 0, running = false
    const some = (t) => {
      running = false; if (G.isContextLost()) return; if (next >= whole && busy()) return void setTimeout(go, 150); const gap = last ? t - last : 17; last = t; n = Math.round(Math.max(4, Math.min(64, gap < 20 ? n * 1.4 : gap > 34 ? n / 2 : n))) // as much in one frame as this machine can do without holding up the picture
      if (come.length) { G.activeTexture(G.TEXTURE0); G.bindTexture(G.TEXTURE_3D, raw); G.bindBuffer(G.PIXEL_UNPACK_BUFFER, null); G.pixelStorei(G.UNPACK_ALIGNMENT, 1); G.pixelStorei(G.UNPACK_FLIP_Y_WEBGL, false); G.pixelStorei(G.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); G.pixelStorei(G.UNPACK_COLORSPACE_CONVERSION_WEBGL, G.NONE)
        for (const [z, d] of come.splice(0, n)) { G.texSubImage3D(G.TEXTURE_3D, 0, 0, 0, z, X, Y, 1, G.RED, G.UNSIGNED_BYTE, d); d.close?.(); have[z] = 1 } G.pixelStorei(G.UNPACK_ALIGNMENT, 4) }
      let did = 0, kind = -1; flat(); G.bindFramebuffer(G.FRAMEBUFFER, fb)
      for (; next < jobs.length && did < n; next++, did++) { const j = jobs[next]; if (next === whole && did) break; if (j.kind === 2 && !dense) to[2][0] = dense = volume(G.RG8, ...most, G.LINEAR); let ok = true; for (let z = j.a; z <= j.b; z++) if (!have[z]) ok = false; if (!ok) break
        const [target, w, h] = to[j.kind], pr = prs[j.kind]; if (j.kind !== kind) { kind = j.kind; G.useProgram(pr.p); G.viewport(0, 0, w, h); bind(0, G.TEXTURE_3D, raw, pr.u.vol); G.uniform3fv(pr.u.size, info.size); if (pr.u.fine) { G.uniform3f(pr.u.fine, ...(j.kind ? most : size)); G.uniform1f(pr.u.vox, Math.abs(info.step[0])) } }
        G.framebufferTextureLayer(G.FRAMEBUFFER, G.COLOR_ATTACHMENT0, target, 0, j.k); G.uniform1f(pr.u.layer, j.k); G.drawArrays(G.TRIANGLES, 0, 3) }
      G.bindFramebuffer(G.FRAMEBUFFER, null); G.bindVertexArray(null); has.near = next >= near; if (has.near) tellFirst(); has.behind = next >= behind
      if (next >= whole && !has.all) { has.all = true; stop(); tellSoon(); tellAll(info) } if (next === jobs.length) { if (dense) { has.exact = true; G.deleteTexture(raw); raw = null } G.deleteFramebuffer(fb); for (const o of prs) G.deleteProgram(o.p); return arrived?.() } if (come.length || did) go()
    }
    const go = () => { if (!running) { running = true; requestAnimationFrame(some) } }, put = (z, d) => { come.push([z, d]); go() }
    // the helpers. Where there are none, the page unpacks the slices itself, one after the other
    const wait = new Map(); let help = [], turn = 0, own = Promise.resolve(); const stop = () => { for (const w of help) w.terminate(); help = [] }
    const self_ = (z, bytes) => { own = own.then(async () => put(z, await createImageBitmap(new Blob([bytes], { type: "image/webp" }), { colorSpaceConversion: "none", premultiplyAlpha: "none" }))).catch(no) }
    const alone = () => { stop(); for (const [z, b] of wait) self_(z, b); wait.clear() }
    if (globalThis.OffscreenCanvas) try { for (let k = Math.max(2, Math.min(4, (navigator.hardwareConcurrency || 4) - 2)); k > 0; k--) { const w = new Worker(new URL("./unpack.js", import.meta.url)); w.onmessage = ({ data: [z, d] }) => { if (!d) return alone(); if (wait.delete(z)) put(z, d) }; w.onerror = alone; help.push(w) } } catch { stop() }
    tellBegun(info); return (z, bytes) => { if (!help.length) return self_(z, bytes); wait.set(z, bytes); help[turn++ % help.length].postMessage([z, bytes, X, Y]) }
  }
  read().catch(no)
  return {
    look: L, get info() { return info }, get loading() { return total ? got / total : 0 },
    /** begun: the picture can be drawn, still without tissue. first: the slice of the start is there. soon: what is missing arrives while the way in plays. all: the whole brain is there */
    begun, first, soon, all, has, get state() { return [sharp, part, keys.tissue2 ? 1 : 0] }, /** called when the dense grid is there: draw again then */ set onExact(f) { arrived = f }, /** says whether something moves: the dense grid waits for a quiet moment */ set busy(f) { busy = f },
    // quality below 1: in movement. Tissue and cut are then calculated in fewer points than the screen has and enlarged; the graph stays sharp. quality 1: at rest, full sharpness, blended in over 140 ms.
    // Returns true while the blend is running: draw again then. A picture that did not change is not calculated again; with a graph that moves, tell so with a new graphKey.
    // dpr: screen pixels per page point. target: framebuffer to draw into (default the screen). size: its pixels.
    draw({ view, proj, eye, graphColour = null, graphDepth = null, graphKey = null, focus = null, quality = 1, dpr = globalThis.devicePixelRatio || 1, size = [G.drawingBufferWidth, G.drawingBufferHeight], target = null, seed = 0, look = null, slice: sweep = null, dark = 0, quiet = 0, rush = false, flat: bent = null }) {   // slice: [nx, ny, nz, d], the scan's slice on its way through the closed brain: what lies in front of it is not there yet; dark: how pale the white matter on it is
     
      if (!full || (!target && globalThis.document?.hidden)) return false;   // nothing is drawn while the page is hidden
      const K = { ...L, ...look, ...(sweep && { behindSlice: bent?.behind ?? 1, sliceFar: 1, room: 1 }) }, on_ = Math.min(1, Math.max(0, (focus?.strength ?? 0) / .85)), inside = sweep ? 1 : K.room ? on_ * on_ * (3 - 2 * on_) : 0, to = focus ? focus.point.map((v, i) => v - eye[i]) : [0, 0, 1], way = Math.hypot(...to) || 1, nn = to.map((v) => -v / way), wallAt = way + (focus?.radius ?? 1) * K.sliceBack, cut = sweep ?? (inside > 0 ? [...nn, nn[0] * eye[0] + nn[1] * eye[1] + nn[2] * eye[2] - wallAt] : null), plane = cut ?? [0, 0, 0, 0], inv = invert(mul(proj, view)), on = graphColour && graphDepth ? 1 : 0, moving = quality < 1, now = performance.now(), d = Math.max(1, dpr)
      const F = [...(focus?.point ?? [0, 0, 0]), focus?.radius ?? 1], common = (u) => { G.uniformMatrix4fv(u.inv, false, inv); G.uniform3fv(u.eye, eye); G.uniform3fv(u.first, info.first); G.uniform3fv(u.step_, info.step); G.uniform3fv(u.size, info.size); G.uniform4f(u.focus, ...F); G.uniform1f(u.focusOn, K.room ? inside : focus?.strength ?? 0); G.uniform4f(u.cut, ...plane) }
      const FINE_ = Math.min(1, (small ? 2.5 : 2) / d), still = () => picture("tissue2", size[0] * FINE_, size[1] * FINE_, float ? G.RGBA16F : G.RGBA8)
      const tissue = (name, scale, q, tile = null) => { const o = name === "tissue2" ? still() : picture(name, size[0] * scale, size[1] * scale), pass = tile === null ? 0 : (tile / (TILES[0] * TILES[1])) | 0, u = march.u; flat(); G.useProgram(march.p); G.bindFramebuffer(G.FRAMEBUFFER, o.f); G.viewport(0, 0, o.w, o.h); bind(0, G.TEXTURE_3D, name === "tissue2" && has.exact ? dense : vol, u.vol); bind(1, G.TEXTURE_3D, full, u.full); bind(2, G.TEXTURE_2D, on ? graphDepth : null, u.gDepth); common(u)
        G.uniform3fv(u.cells, info.cells); G.uniform4f(u.plane, ...plane); G.uniform1f(u.hasGraph, on); G.uniform1f(u.seed, (seed + pass * .618034) % 1); G.uniform2f(u.nudge, pass ? (halton(pass, 2) - .5) / o.w : 0, pass ? (halton(pass, 3) - .5) / o.h : 0); G.uniform1f(u.dt, (q === 1 ? .26 : .8) / Math.abs(info.step[0])); G.uniform1f(u.long_, q === 1 ? .8 : 2.5); G.uniform1f(u.enough, q === 1 ? .97 : .93); for (const k of ["low", "high", "power", "density", "grey", "gamma", "gain", "rim", "rimTone", "ramp", "slab", "gap", "face", "faceTone", "black", "white", "wall", "wallTone", "skin", "skinDeep", "behindSlice"]) G.uniform1f(u[k], K[k]); G.uniform1f(u.clear_, K.clear); if (exact && name === "tissue") G.uniform1f(u.gain, K.gain * 1.1); /* the smoother grid of the movement has lower peaks: the same brightness as at rest */ G.uniform1f(u.room_, K.room); G.uniform1i(u.axis, K.axis)
        if (tile !== null) { const x = tile % TILES[0], y = ((tile / TILES[0]) | 0) % TILES[1], a = [Math.floor((o.w * x) / TILES[0]), Math.floor((o.h * y) / TILES[1])]; if (pass) { G.enable(G.BLEND); G.blendColor(0, 0, 0, 1 / (pass + 1)); G.blendFunc(G.CONSTANT_ALPHA, G.ONE_MINUS_CONSTANT_ALPHA) } G.enable(G.SCISSOR_TEST); G.scissor(...a, Math.floor((o.w * (x + 1)) / TILES[0]) - a[0], Math.floor((o.h * (y + 1)) / TILES[1]) - a[1]) } G.drawArrays(G.TRIANGLES, 0, 3); G.disable(G.SCISSOR_TEST); G.disable(G.BLEND) }
      const slice = (name, scale, points) => { const o = picture(name, size[0] * scale, size[1] * scale), u = cutting.u; flat(); G.bindFramebuffer(G.FRAMEBUFFER, o.f); G.viewport(0, 0, o.w, o.h); if (!cut) { G.clearColor(0, 0, 0, 0); G.clear(G.COLOR_BUFFER_BIT); return }
        G.useProgram(cutting.p); bind(0, G.TEXTURE_3D, raw ?? dense, u.vol); common(u); G.uniform2f(u.pixel, 1 / o.w, 1 / o.h); G.uniform1i(u.points, points); G.uniform1f(u.faceTone, K.slice); G.uniform1f(u.face, K.face); G.uniform1f(u.sliceFar, K.sliceFar); G.uniform1f(u.dark, dark); bind(1, G.TEXTURE_2D, bent?.map ?? null, u.map); bind(2, G.TEXTURE_2D, bent?.still ?? null, u.still); G.uniform4f(u.place, ...(bent?.still ? bent.place : [0, 0, 0, 0])); G.uniform1f(u.front, bent?.sheet ? 1 : 0); G.uniform3f(u.across, ...(bent?.sheet?.[0] ?? [0, 0, 0])); G.uniform3f(u.down, ...(bent?.sheet?.[1] ?? [0, 0, 0])); G.uniform1f(u.warp, bent?.map ? bent.warp : 0); G.uniform1f(u.match, bent?.map ? bent.match : 0); G.drawArrays(G.TRIANGLES, 0, 3) }
      const quick = (q) => { tissue("tissue", Math.min(1, (sweep ? Math.min(q, .5) : q) * 1.25 / d), Math.min(q, .99)); if (cut) slice("face", Math.min(1, (q < .5 ? 1.1 : sweep ? 1.5 : 2) / d), 1); else slice("face", .05, 1) }
      if (moving) { quick(quality); moved = quality; sharp = 0; keys.tissue2 = keys.face2 = keys.part = null }
      else { const wait = exact && !has.exact, key = JSON.stringify([...view, ...proj, ...eye, ...plane, ...F, focus?.strength, ...size, K, bent?.warp, bent?.match]), key2 = key + (on ? graphKey ?? now : ""); still(); picture("face2", ...size)
        const first = moved !== false; if (first) { quick(moved); moved = false; sharp = 0; since = now }                          // the same view once more, coarse: the blend then never mixes two different views
        if (keys.face2 !== key) { slice("face2", 1, d > 1.4 ? 2 : 4); keys.face2 = key } if (wait) { sharp = 0; keys.part = null } else if (keys.tissue2 !== key2) { if (!on || graphKey === null) { tissue("tissue2", 0, 1); keys.tissue2 = key2; part = 1e9 }
          else { if (keys.part !== key2) { keys.part = key2; part = 0 } if (!first) { pace(now); for (let k = Math.round(many); k > 0 && part < ALL; k--) tissue("tissue2", 0, 1, part++) } since = now; if (part === ALL) keys.tissue2 = key2 } }
        else if (part < ALL * (float ? PASSES : 1) && sharp >= 1) { pace(now); for (let k = Math.min(3, Math.round(many)); k > 0 && part % ALL !== ALL - 1; k--) tissue("tissue2", 0, 1, part++); tissue("tissue2", 0, 1, part++) } // the sharp picture is calculated in pieces, as many in one frame as this machine can do: all at once it held everything up for 50 to 170 ms
        if (wait || keys.tissue2 !== key2) sharp = 0; else if (sharp < 1) sharp = Math.min(1, (now - since) / 140) }
      const j = join.u, by = 1; flat(); G.bindFramebuffer(G.FRAMEBUFFER, target); G.viewport(0, 0, ...size); G.useProgram(join.p); ["tissue", "face", "tissue2", "face2"].forEach((k, i) => bind(i, G.TEXTURE_2D, pics[k]?.t ?? null, j[k])); bind(4, G.TEXTURE_2D, on ? graphColour : null, j.graph); bind(5, G.TEXTURE_2D, on ? graphDepth : null, j.gDepth)
      G.uniformMatrix4fv(j.inv, false, inv); G.uniform4f(j.cut, ...plane); G.uniform1f(j.sharp, sharp); G.uniform1f(j.hasGraph, on); G.uniform1f(j.veil, K.veil); G.uniform1f(j.crisp, K.crisp); { const mm = (.2 * proj[5] * size[1]) / 2 / Math.max(25, focus ? way : Math.hypot(...eye) - 35); G.uniform2f(j.grain, mm / size[0], mm / size[1]); G.uniform1f(j.edge, (sharp < 1 && exact ? mix_(.9, .55, sharp) : .55) / (1 + Math.max(0, mm / d / 1.4 - 1))) ; G.uniform1f(j.exact, has.exact ? 1 : 0)/* close to the eye the scan is wider than the edge */ } G.uniform2f(j.unit, d / size[0], d / size[1]); G.uniform1f(j.inside, inside); G.uniform1f(j.quiet, quiet); G.uniform1f(j.lightness, small ? .29 : .33); G.uniform1f(j.outer, 1 + (K.outer - 1) * by); G.uniform1f(j.outerPower, 1 + (K.outerPower - 1) * by); G.drawArrays(G.TRIANGLES, 0, 3); G.bindVertexArray(null); return sharp < 1 || (!moving && part < ALL * (float ? PASSES : 1))
    },
    destroy() { for (const t of [vol, full, raw, dense]) if (t) G.deleteTexture(t); for (const q of Object.values(pics)) { G.deleteTexture(q.t); G.deleteFramebuffer(q.f) } G.deleteVertexArray(vao); G.deleteProgram(march.p); G.deleteProgram(cutting.p); G.deleteProgram(join.p) },
  }
}
