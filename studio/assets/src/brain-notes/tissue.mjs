// Which places of the brain are real tissue, and how a place looks on the screen at the start. Millimetres. tissue.bin is made by tissue-grid.mjs.
import fs from "node:fs"
export const START = [-82, -58, -64], SIZE = [84, 60, 66], STEP = 2 // where the grid begins, how many places, how far apart
const file = import.meta.dirname + "/tissue.bin", bits = fs.existsSync(file) ? fs.readFileSync(file) : null
/** all places in tissue nearer than r to p, the nearest first */
export function around(p, r) {
  const out = [], from = p.map((v, i) => Math.max(0, Math.floor((v - r - START[i]) / STEP))), to = p.map((v, i) => Math.min(SIZE[i] - 1, Math.ceil((v + r - START[i]) / STEP)))
  for (let z = from[2]; z <= to[2]; z++) for (let y = from[1]; y <= to[1]; y++) for (let x = from[0]; x <= to[0]; x++) { const k = (z * SIZE[1] + y) * SIZE[0] + x; if (!(bits[k >> 3] & (1 << (k & 7)))) continue; const q = [x, y, z].map((v, i) => START[i] + v * STEP), d = far(p, q); if (d <= r) out.push([d, q]) }
  return out.sort((a, b) => a[0] - b[0]).map((o) => o[1])
}
export const far = (a, b) => { const x = a[0] - b[0], y = a[1] - b[1], z = a.length > 2 ? a[2] - b[2] : 0; return Math.sqrt(x * x + y * y + z * z) }
const Y = -0.38, P = 0.3, CY = Math.cos(Y), SY = Math.sin(Y), CP = Math.cos(P), SP = Math.sin(P) // how the camera stands at the start (camera.js)
/** right and up on the screen, in millimetres */
export const seen = (p) => [p[0] * CY - p[2] * SY, -p[0] * SY * SP + p[1] * CP - p[2] * CY * SP]
/** every place in tissue, one for each step (mm) */
export function everywhere(step) { const out = [], s = Math.round(step / STEP); for (let z = 0; z < SIZE[2]; z += s) for (let y = 0; y < SIZE[1]; y += s) for (let x = 0; x < SIZE[0]; x += s) { const k = (z * SIZE[1] + y) * SIZE[0] + x; if (bits[k >> 3] & (1 << (k & 7))) out.push([x, y, z].map((v, i) => START[i] + v * STEP)) } return out }
