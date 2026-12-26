// A phone held sideways: words on one side, the picture on the other. Every screen gets a unit of its own here, so that its picture fills the room its words leave; the words themselves stand in stage.css, last block.
const query = matchMedia("(min-aspect-ratio: 1/1) and (min-width: 481px) and (max-height: 480px)")
const HEAD = 58, FOOT = 12, GAP = 24 // px: under the header, above the lower edge, between words and picture
/** phone: the screen draws its phone picture, for there the letters are large enough. area: the part of it that has to be seen [x, y, w, h]; words: the side they are on; down: the picture may run out of the window below
 *  ends: from where to where the picture itself goes, and how many px the name on each side of it needs
 *  brain: where the stage's brain lies, null: none. like: the same place counted in units of the other kind of picture, for a neighbour that draws on with it */
const PLACES = {
  concept: { area: [340, 170, 1060, 662], words: "right", brain: { x: 582, y: 362, k: 0.315 }, like: (f) => ({ u: f.u / 0.6, left: f.left + 848 * f.u - 28 * f.u / 0.6, top: f.top + 424 * f.u - 322 * f.u / 0.6 }) },
  analysis: { phone: true, area: [17, 349, 356, 212], words: "right", brain: null },
  design: { phone: true, area: [2, 243, 370, 319], words: "right", brain: null },
  engineering: { phone: true, area: [2, 243, 370, 319], words: "right", brain: null },
  product: { phone: true, area: [17, 107, 356, 318], words: "left" },
  infrastructure: { area: [500, 104, 900, 752], words: "left" },
  minds: { area: [185, 180, 1120, 768], words: "left", ends: [415, 1075, 76] },
}
export const low = {
  query, get on() { return query.matches },
  /** the unit and the corner of one screen, in px. f: the field of the stage; room: from where to where the picture may go, in px of the window */
  field(name, words, f) {
    const p = PLACES[name]; if (!p || !words) return f
    const [x, y, w, h] = p.area, side = document.querySelector(".top").offsetLeft, a = words.offsetLeft, b = a + words.offsetWidth, x0 = p.words === "right" ? side : b + GAP, x1 = p.words === "right" ? a - GAP : f.w - side, [e0, e1, n] = p.ends ?? [], u = Math.max(0.05, Math.min(e1 ? (x1 - x0 + GAP / 2 - 2 * n) / (e1 - e0) : (x1 - x0) / w, (f.h - HEAD - FOOT) / h)) 
    return { ...f, u, room: [x0, x1], phone: !!p.phone, left: e1 ? Math.min(x1 - (x + w) * u, x1 - n - e1 * u) : x1 - (x + w) * u, top: HEAD + ((f.h - HEAD - FOOT) - h * u) / 2 - y * u }
  },
  /** the brain of a screen, brought from its own units into those of the stage */
  brain(name, own, g, f) {
    const p = PLACES[name]; if (!own || !p || p.brain === null) return p ? null : own
    const s = { ...own, ...(g.phone ? own.phone : {}) }, b = { ...s, ...p.brain }, q = b.k / s.k, r = g.u / f.u, X = (x) => (g.left + x * g.u - f.left) / f.u, Y = (y) => (g.top + y * g.u - f.top) / f.u, c = s.cells, at = ([x, y]) => [X(b.x + (x - s.x) * q), Y(b.y + (y - s.y) * q)]
    return { ...b, phone: undefined, x: X(b.x), y: Y(b.y), k: b.k * r, cells: c && { from: at(c.from), to: at(c.to), size: c.size * r } }
  },
  /** two neighbours: the field of the earlier one, counted as the later one counts. null: their pictures have nothing in common, the change goes through black */
  link(a, b) { const p = PLACES[a.name], q = PLACES[b.name]; if (!p || !q) return undefined; return !!p.phone === !!q.phone ? a.field : p.like?.(a.field) ?? null },
}
