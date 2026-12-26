// A phone with a low window: the header, always the same number of pixels, covers more units of the stage there. The brain of a screen then stands whole below it: its lower edge stays where it is, the rest becomes as much smaller as it has to.
import { low } from "./low.js"
const AIR = 9 // px between the header and the brain
let line = null // the first free unit below the header, once for every size of the window
addEventListener("resize", () => (line = null), true); low.query.addEventListener("change", () => (line = null))
const free = () => line ??= (() => { const s = document.querySelector(".stage"), t = document.querySelector(".top"), w = s?.clientWidth, h = s?.clientHeight; if (!h || !t) return null; const u = Math.min(w / 390, h / 844); return (t.offsetHeight + AIR - h / 2) / u + 422 })()
/** place: { x, y, k } on a phone; up, down: from its middle to the upper and the lower edge of the tissue, in pixels of its picture. Without a low window it is the same place */
export const under = (place, up, down) => {
  const top = low.on ? null : free(), foot = place.y + down * place.k; if (top === null || place.y - up * place.k >= top) return place
  const k = (foot - top) / (up + down); return { ...place, k, y: foot - down * k }
}
/** the left and the right edge of the row under the brain, in units of a phone's field. A low window leaves room at both sides of the field: there the row is as wide as the text below it */
export const edges = (f) => { if (!f.phone || low.on || f.u >= 0.917) return [20, 370]; const half = Math.min(f.w / 2 - (document.querySelector(".top")?.offsetLeft ?? 20), 210); return [f.w / 2 - half, f.w / 2 + half].map((x) => (x - f.left) / f.u) }
/** what lies on the brain goes with it: a point of the place in the file, on the place now */
export const along = (was, now) => ([x, y]) => [now.x + (x - was.x) * now.k / was.k, now.y + (y - was.y) * now.k / was.k]
