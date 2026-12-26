// How the drawn brain in the head of the page and the slice of the real scan fit together at the moment one becomes the other.
// A smooth sheet through pairs of the same places (outline, arch, cerebellum, stem) bends the slice onto the drawing; brain.js lets go of it again during the turn.
// Everything is measured in mm on the slice where the way in begins (LAST in coming-in.js): x to the forehead, y up.
let FIT = { wide: 2480, high: 2360, x: 1204, y: 765.6, k: 10.0045, roll: 0.2151 } // where the scan lies on the drawn picture: its middle in px, px for one mm, tilt. The same numbers as in open.js. A page whose head already holds this very scan says so and gives its own (more.fit, more.mask, more.still in take): then nothing is bent
/** the same places: on the scan -> on the drawn brain */
const PAIRS = [[-78, 8, -84, 9], [-77, 1, -87.5, -5], [-68, -5, -81, -20.5], [-55, 0, -62, -9], [-47, 3, -50, -2], [-30, 1, -33, 1], [-70, 20, -75, 19], [-62, 31, -64, 30], [-53, 40, -53, 39.5], [-44, 49, -42, 48], [-28, 54, -28, 54], [-10, 57, -10, 58], [8, 53, 8, 58.5], [24, 50, 26, 55.5], [43, 42, 45, 46], [53, 37, 55, 39], [65, 27, 66, 28.5], [72, 14, 72.5, 15], [79, 0, 73.5, 0], [81, -10, 71.5, -11], [78, -22, 67, -24], [68, -33, 59, -29.5], [50, -33.5, 46, -30], [37, -36.5, 33, -28], [24, -32, 24, -23.5], [15, -30, 14, -21.5], // outline of the large brain
  [-26, 5, -30, 5], [-20, -6, -24, 0], [-20, 11, -20, 17], [-10, 13, -10, 19.5], [0, 17, 0, 20.5], [10, 19, 10, 20.5], [20, 17, 20, 18], [30, 12, 30, 12.5], [45, 0, 43, -2], [-10, 5, -14, 10], [0, 9.5, 0, 14], [20, 7, 18, 11], [30, 3, 27, 5], [35, -4, 31.5, -4], [0, 2, 0, 8], [-12, -8, -16, -6], [12, -8, 14, -4], [0, -20, 0, -12], // the arch and what lies under it
  [-38, -4.5, -36, -3], [-60, -12, -62, -15], [-63, -24, -75, -28], [-60, -36, -70, -40], [-58, -46, -56, -51], [-47, -47, -45, -57], [-36, -45, -36, -57], [-24, -17, -21, -16], [-39, -28, -37, -29], [0, -33, 3, -27], [-1, -42, -2, -39], [-7, -47, -13, -48], [-24, -32, -27, -33], [-28, -46, -33, -55], [-14, -47, -18, -54]] // cerebellum and stem
/** the edge of the drawn brain, in its dark gap to the skull */
const EDGE = [[-87.5, -5], [-86, 6], [-78, 17], [-67, 28], [-55, 38.5], [-43, 48], [-30, 54], [-15, 58.5], [0, 59.5], [13, 58.5], [28, 55.5], [42, 49], [55, 39.5], [65, 29.5], [71.5, 18], [74, 5], [72.5, -9], [68, -23], [60, -29.5], [45, -30], [30, -27.5], [20, -23], [12, -21], [4, -24], [4, -30], [-2, -40], [-10, -46], [-17, -51], [-19, -55], [-36, -57], [-45, -56.5], [-56, -50], [-67, -43], [-75, -33], [-79, -26], [-85, -20], [-88, -12]]
const X = 201, Y = 161 // the map: one value each mm, x -100 to 100, y -80 to 80
const step = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
/** a smooth sheet through all pairs (thin plate), so that the picture bends without a fold: place on the drawing -> how far away the same place of the scan lies */
function sheet() {
  const n = PAIRS.length, N = n + 3, U = (d) => (d < 1e-6 ? 0 : d * Math.log(d)), A = Array.from({ length: N }, () => new Float64Array(N + 2))
  PAIRS.forEach(([a, b, x, y], i) => { PAIRS.forEach((p, j) => (A[i][j] = U((x - p[2]) ** 2 + (y - p[3]) ** 2) + (i === j ? 120 : 0))); [1, x, y].forEach((v, k) => { A[i][n + k] = A[n + k][i] = v }); A[i][N] = a - x; A[i][N + 1] = b - y })
  for (let c = 0; c < N; c++) { let r = c; for (let i = c; i < N; i++) if (Math.abs(A[i][c]) > Math.abs(A[r][c])) r = i; [A[c], A[r]] = [A[r], A[c]]; for (let i = 0; i < N; i++) if (i !== c) { const f = A[i][c] / A[c][c]; if (f) for (let k = c; k < N + 2; k++) A[i][k] -= f * A[c][k] } }
  const w = A.map((r, i) => [r[N] / r[i], r[N + 1] / r[i]])
  return (x, y) => [0, 1].map((k) => { let s = w[n][k] + w[n + 1][k] * x + w[n + 2][k] * y; PAIRS.forEach((p, i) => (s += w[i][k] * U((x - p[2]) ** 2 + (y - p[3]) ** 2))); return s })
}
/** how much a place belongs to the drawn brain, 0 to 1: soft along its edge, and softer where the stem goes on into the neck */
function brain(x, y) { let d = 1e9, on = false; EDGE.forEach(([ax, ay], i) => { const [bx, by] = EDGE[(i + 1) % EDGE.length], t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2))); d = Math.min(d, Math.hypot(x - ax - t * (bx - ax), y - ay - t * (by - ay))); if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) on = !on }); return step(-2, 2, on ? d : -d) * (1 - step(-46, -34, x) * (1 - step(4, 9, x)) * (1 - step(-56, -43, y))) }
let C = Math.cos(FIT.roll), S = Math.sin(FIT.roll)
/** The map for brain.js: a texture with, for every place of the drawing, the way to the scan (2), what belongs to the brain, and how bright the drawing is there */
export function createMap(gl) {
  const G = gl, map = G.createTexture(), data = new Float32Array(X * Y * 4), me = { map, still: null, front: null, place: [0, 0, 0, 0], last: undefined, lit: false, take, shade }; let belongs = null
  /** only for a head that is a drawing: the bent sheet */
  const bend = () => { const move = sheet(); for (let j = 0; j < Y; j++) for (let i = 0; i < X; i++) data.set([...move(i - 100, j - 80), brain(i - 100, j - 80), 0], 4 * (j * X + i)) }
  const put = () => { G.activeTexture(G.TEXTURE0); G.bindTexture(G.TEXTURE_2D, map); for (const [k, v] of [[G.TEXTURE_MIN_FILTER, G.LINEAR], [G.TEXTURE_MAG_FILTER, G.LINEAR], [G.TEXTURE_WRAP_S, G.CLAMP_TO_EDGE], [G.TEXTURE_WRAP_T, G.CLAMP_TO_EDGE]]) G.texParameteri(G.TEXTURE_2D, k, v); G.bindBuffer(G.PIXEL_UNPACK_BUFFER, null); G.pixelStorei(G.UNPACK_ALIGNMENT, 4); G.pixelStorei(G.UNPACK_FLIP_Y_WEBGL, false); G.texImage2D(G.TEXTURE_2D, 0, G.RGBA16F, X, Y, 0, G.RGBA, G.FLOAT, data) }
  /** the head picture of the page: its soft brightness, so that the scan stands in the same light */
  function take(image, more) {
    if (more) { FIT = { ...FIT, ...more.fit }; C = Math.cos(FIT.roll); S = Math.sin(FIT.roll); me.last = FIT.last; me.place = more.place; sheetOf(more.still) }
    const c = document.createElement("canvas"), x = c.getContext("2d", { willReadFrequently: true }); c.width = X; c.height = Y; x.imageSmoothingQuality = "high"; const f = FIT.wide / image.naturalWidth
    if (!more) { bend(); const half = document.createElement("canvas"), y = half.getContext("2d"); half.width = 496; half.height = 472; y.imageSmoothingQuality = "high"; y.drawImage(image, 0, 0, 496, 472) // first a small one, then turned: no grain
    x.setTransform(C / FIT.k, S / FIT.k, -S / FIT.k, C / FIT.k, 100.5, 80.5); x.scale(5, 5); x.drawImage(half, -FIT.x / 5, -FIT.y / 5)
    const p = x.getImageData(0, 0, X, Y).data; let a = new Float32Array(X * Y); for (let j = 0; j < Y; j++) for (let i = 0; i < X; i++) a[j * X + i] = p[4 * ((Y - 1 - j) * X + i)] / 255
    for (const [dx, dy] of [[1, 0], [0, 1], [1, 0], [0, 1]]) { const b = new Float32Array(a.length); for (let j = 0; j < Y; j++) for (let i = 0; i < X; i++) { let s = 0; for (const k of [-1, 0, 1]) s += a[Math.max(0, Math.min(Y - 1, j + k * dy)) * X + Math.max(0, Math.min(X - 1, i + k * dx))]; b[j * X + i] = s / 3 } a = b }
    a.forEach((v, i) => (data[4 * i + 3] = v)) } // the sharp slice of the page (more.still) brings its own light
    if (more) { // the scan is in the picture already: nothing is bent, and what belongs to the brain is known from the recipe of the picture
      x.setTransform(1, 0, 0, 1, 0, 0); x.fillStyle = "#000"; x.fillRect(0, 0, X, Y); x.setTransform(C / FIT.k, S / FIT.k, -S / FIT.k, C / FIT.k, 100.5, 80.5); const s = FIT.wide / more.mask.naturalWidth; x.scale(s, s); x.drawImage(more.mask, -FIT.x / s, -FIT.y / s); const m = x.getImageData(0, 0, X, Y).data
      const at = (i, j) => m[4 * (Math.max(0, Math.min(Y - 1, j)) * X + Math.max(0, Math.min(X - 1, i)))] / 255
      for (let j = 0; j < Y; j++) for (let i = 0; i < X; i++) { let v = 0; for (let b = -1; b < 2; b++) for (let a = -1; a < 2; a++) v = Math.max(v, at(i + a, Y - 1 - j + b)); const o = 4 * (j * X + i); data[o] = data[o + 1] = 0; data[o + 2] = v } // one mm wider than the brain: round it the slice is black
      const w = document.createElement("canvas"), y = w.getContext("2d", { willReadFrequently: true }); w.width = 310; w.height = 295; y.drawImage(more.mask, 0, 0, 310, 295); belongs = y.getImageData(0, 0, 310, 295).data
    }
    put(); me.lit = true
  }
  function sheetOf(image) { const t = me.still = G.createTexture(); G.activeTexture(G.TEXTURE0); G.bindTexture(G.TEXTURE_2D, t); G.bindBuffer(G.PIXEL_UNPACK_BUFFER, null); G.pixelStorei(G.UNPACK_ALIGNMENT, 4); G.pixelStorei(G.UNPACK_FLIP_Y_WEBGL, false); G.pixelStorei(G.UNPACK_COLORSPACE_CONVERSION_WEBGL, G.NONE); G.texImage2D(G.TEXTURE_2D, 0, G.R8, G.RED, G.UNSIGNED_BYTE, image); G.generateMipmap(G.TEXTURE_2D); for (const [k, v] of [[G.TEXTURE_MIN_FILTER, G.LINEAR_MIPMAP_LINEAR], [G.TEXTURE_MAG_FILTER, G.LINEAR], [G.TEXTURE_WRAP_S, G.CLAMP_TO_EDGE], [G.TEXTURE_WRAP_T, G.CLAMP_TO_EDGE]]) G.texParameteri(G.TEXTURE_2D, k, v) }
  /** a small picture that covers all of the head but its brain, in the place of the head picture */
  function shade() { const c = document.createElement("canvas"), w = (c.width = 310), h = (c.height = 295), x = c.getContext("2d"), d = x.createImageData(w, h); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const a = (i + 0.5) * 8 - FIT.x, b = (j + 0.5) * 8 - FIT.y; d.data[4 * (j * w + i) + 3] = belongs ? 255 - belongs[4 * (j * w + i)] : 255 * (1 - brain((a * C - b * S) / FIT.k, (-a * S - b * C) / FIT.k)) } x.putImageData(d, 0, 0); return c }
  /** the front cut of "Minds and machines", with what lies round it as see-through */
  me.takeFront = (image) => { if (me.front?.of === image.src) return; if (me.front) G.deleteTexture(me.front.t); const t = G.createTexture(); G.activeTexture(G.TEXTURE0); G.bindTexture(G.TEXTURE_2D, t); G.bindBuffer(G.PIXEL_UNPACK_BUFFER, null); G.pixelStorei(G.UNPACK_ALIGNMENT, 4); G.pixelStorei(G.UNPACK_FLIP_Y_WEBGL, false); G.pixelStorei(G.UNPACK_COLORSPACE_CONVERSION_WEBGL, G.NONE); G.pixelStorei(G.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); G.texImage2D(G.TEXTURE_2D, 0, G.RGBA8, G.RGBA, G.UNSIGNED_BYTE, image); G.pixelStorei(G.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); G.generateMipmap(G.TEXTURE_2D); for (const [k, v] of [[G.TEXTURE_MIN_FILTER, G.LINEAR_MIPMAP_LINEAR], [G.TEXTURE_MAG_FILTER, G.LINEAR], [G.TEXTURE_WRAP_S, G.CLAMP_TO_EDGE], [G.TEXTURE_WRAP_T, G.CLAMP_TO_EDGE]]) G.texParameteri(G.TEXTURE_2D, k, v); me.front = { t, of: image.src } }
  put(); return me
}
