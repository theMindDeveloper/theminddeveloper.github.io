// Tissue becomes square cells, for pictures of your own (the brain on the stage does the same by itself: "cells" in stage.js). Same grid, same five signs, same order of flipping.
//   import { cells } from "../cells.js"
//   const c = cells(picture, { width, height, size, from, to })   picture: an <img> that has loaded, or a canvas; it is read once. All numbers in pixels of the canvas you draw on (so times dpr).
//                                                                 from, to: [x, y] in the picture: at "from" everything is tissue, at "to" and beyond it everything is cells. Without them: cells everywhere.
//                                                                 values: instead of a picture, brightnesses 0..1 by rows, with columns (for the 28 x 28 squares the network reads).
//   c.draw(ctx, x, y, run = 1)                                    draws only the cells, over your picture, at x, y (whole pixels). run 0..1: how far the front has come. Call it only while something changes.
//   c.columns, c.rows, c.value(i, j), c.isCell(i, j, run)         for lines that shall start at a cell.
// size: 8 units of the stage (phone 5) looks like the brain; greys only; strong on Concept and Design, quiet elsewhere.
const chance = (x, y) => { const a = Math.imul(x + 4096, 1597334677), b = Math.imul(y + 4096, 3812015801); let n = Math.imul(a ^ b, 1597334677); n ^= n >>> 15; return (Math.imul(n, 2246822519) >>> 8) / 16777216 }
export function cells(picture, { width, height, size = 8, from, to, values, columns: given } = {}) {
  const c = Math.max(4, Math.round(size)), columns = given ?? Math.ceil(width / c), rows = values ? values.length / columns : Math.ceil(height / c), mean = values ?? new Float32Array(columns * rows)
  if (!values) {
    const s = Object.assign(document.createElement("canvas"), { width: columns * c, height: rows * c }), g = s.getContext("2d", { willReadFrequently: true }); g.drawImage(picture, 0, 0, width, height); const { width: w, height: h } = s, d = g.getImageData(0, 0, w, h).data; s.width = s.height = 0 // read once, so its memory goes back at once
    for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i += 4) mean[((y / c) | 0) * columns + ((x / c) | 0)] += (d[i] * 0.299 + d[i + 1] * 0.587 + d[i + 2] * 0.114) * d[i + 3] / 65025 / c / c
  }
  const way = from && to ? [to[0] - from[0], to[1] - from[1]] : null, l = way ? way[0] ** 2 + way[1] ** 2 : 1, gap = Math.max(1, Math.round(c * 0.14)), line = Math.max(1, Math.round(c / 8.5)), dot = Math.max(1, Math.round(c * 0.18)), core = Math.max(1, Math.round(c * 0.26)), w = c - 2 * gap
  const isCell = (i, j, run = 1) => run > 0 && (way ? (((i + 0.5) * c - from[0]) * way[0] + ((j + 0.5) * c - from[1]) * way[1]) / l - (1 - run) * 1.5 : run) > chance(i, j)
  return {
    columns, rows, value: (i, j) => mean[j * columns + i], isCell,
    draw(ctx, x = 0, y = 0, run = 1) {
      const middle = (px, py, s) => ctx.fillRect(px + Math.round((c - s) / 2), py + Math.round((c - s) / 2), s, s)
      for (let j = 0; j < rows; j++) for (let i = 0; i < columns; i++) {
        if (!isCell(i, j, run)) continue; const v = mean[j * columns + i] * 1.25, px = x + i * c, py = y + j * c; ctx.fillStyle = "#000"; ctx.fillRect(px, py, c, c)
        if (v < 0.1) continue
        if (v < 0.22) { ctx.fillStyle = "#828282"; middle(px, py, dot); continue }
        ctx.fillStyle = v < 0.4 ? "#8f8f8f" : v < 0.56 ? "#ccc" : "#ebebeb"; ctx.fillRect(px + gap, py + gap, w, w)
        if (v < 0.56) { ctx.fillStyle = "#000"; ctx.fillRect(px + gap + line, py + gap + line, w - 2 * line, w - 2 * line); if (v >= 0.4) { ctx.fillStyle = "#ccc"; middle(px, py, core) } }
      }
    },
  }
}
