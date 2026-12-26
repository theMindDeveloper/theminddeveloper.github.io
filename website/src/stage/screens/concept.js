// Concept. The brain from the side; at its front, where the thought starts, the tissue turns into cells. Some of them come loose, travel and settle; there the pen begins: a wireframe, drawn by hand. Nothing links the two at rest.
import { paper, strokes, pen, flight, places } from "./draw.js"
import { soft, clamp } from "../stage.js"
import { under, along } from "../under.js"
/** where the wireframe lies (552 x 400) and how thick the pen is */
export const SKETCH = { desk: { x: 848, y: 424, k: 1, wide: 1 }, phone: { x: 28, y: 322, k: 0.6, wide: 0.8 } }
export const LONG = 1.9, FLY = 0.85, PEN = { frame: [0.65, 1.2], text: [1.05, 1.4], button: [1.3, 1.6], picture: [1.35, 1.9] } // seconds
/** the wireframe at a moment of Concept; the next screen draws it further */
export const wireframe = (C, S, time, { only, ...at } = {}) => { for (const n of only ?? Object.keys(PEN)) pen(C, S[n], { ...at, t: clamp((time - PEN[n][0]) / (PEN[n][1] - PEN[n][0])) }) }
/** the brain on a phone, and the front where its tissue turns into cells */
const PHONE = { x: 195, y: 190, k: 0.217 }, now = () => { const b = under(PHONE, 570, 572), on = along(PHONE, b); return { ...b, cells: { from: on([195, 158]), to: on([325, 203]), size: 5 } } }
const FROM = { desk: places(664, 520, 88, 88, 8), phone: places(320, 216, 45, 45, 5) }
export default {
  brain: { view: "side", x: 400, y: 464, k: 0.442, light: false, cells: { from: [400, 400], to: [665, 490], size: 8 }, get phone() { return now() } },
  length: LONG,
  async load({ layer }) {
    const page = paper(layer), S = await strokes(); let at, cells
    return {
      keep: page.keep,
      size(f) {
        const d = f.phone ? "phone" : "desk"; at = SKETCH[d]; page.size(f); const s = f.phone ? 4 : 6.5, first = ["text", "button", "picture"].flatMap((n) => S[n].map((l) => l[0])), frame = S.frame[0].filter((_, i, l) => i % Math.floor(l.length / 26) === 0)
        const b = f.phone && now(), on = b && along(PHONE, b); cells = flight(on ? FROM[d].map(([x, y, ...o]) => [...on([x, y]), ...o]) : FROM[d], [...frame, ...first].map(([x, y]) => [at.x + x * at.k, at.y + y * at.k, s]), { size: f.phone ? 4.2 : 6.6 }) // they settle where the strokes will begin, and along the frame
      },
      show({ near, time, other }) {
        const C = page.clear(); if (other && other !== "start") return // on the way to the next screen that one draws the sketch
        const alpha = other ? soft(0.88, 0.99, near) : 1; wireframe(C, S, time, { ...at, alpha }); cells.draw(C, time / FLY, { alpha, stay: 1 - soft(1.05, 1.6, time) })
      },
    }
  },
}
