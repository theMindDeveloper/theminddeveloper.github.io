// The fronts of the machines in the rack: flat filled shapes only, in the greys of DESIGN.md. Drawn once into a picture; the lights are kept apart, because they change.
//   fronts({ rect, box, phone }) → { lights, block }   rect(x, y, w, h, colour, radius) draws in units of the stage. box: { x, right, rows: [[top, bottom], …] }, x: where the contents begin
//   lights: [{ row, x, y, w, on }]   block: the display of the machine on which the product runs; the button of the product turns into it. Its lights carry tile: [x, y, w, h], their share of the button
const HOLE = "#000", RAISED = "#2c2c2c", MUTE = "#6e6e6e", SOFT = "#a8a8a8"
export const ROWS = ["switch", "firewall", "product", "server", "server", "storage", "computers"], HOME = ROWS.indexOf("product")
export function fronts({ rect, box, phone }) {
  const s = phone, L = box.x, E = box.right, light = s ? 4 : 8, lights = [], q = (d, p) => (s ? p : d), R = E - q(40, 18) // R: right edge of the contents; beyond it only the holes for the screws
  const lamp = (row, x, y, on = true, w = light) => lights.push({ row, x, y, w, on }), block = {}
  const holes = (x, y, w, h, c, p) => { const n = Math.floor((w + p - c) / p), m = Math.floor((h + p - c) / p), a = x + (w - (n - 1) * p - c) / 2, b = y + (h - (m - 1) * p - c) / 2; for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) rect(a + i * p, b + j * p, c, c, HOLE) } // air holes: a square grid
  // a socket, with a plug in it if something is connected
  const port = (x, y, a, plug) => { rect(x, y, a, a, RAISED); const k = q(5, 3), u = a - 2 * k; if (plug) rect(x + k, y + k, u, u, SOFT); else { rect(x + k, y + k, u, u, HOLE) } }
  const draw = {
    switch(t, b, r) { const a = q(24, 14), p = q(32, 18), g = q(8, 4), y = (t + b - 2 * a - g) / 2, n = q(12, 9), x0 = L; for (let j = 0; j < 2; j++) for (let i = 0; i < n; i++) port(x0 + i * p + (i >= n / 2 && !s ? 16 : 0), y + j * (a + g), a, [0, 1, 2, 4, 5, 7, 8, 11, 13, 14, 16, 17, 19, 22].includes(j * n + i))
      const x = R - light; for (let j = 0; j < 2; j++) for (let i = 0; i < q(2, 1); i++) lamp(r, x - i * 16, y + j * (a + g) + (a - light) / 2, !(i && j)) },
    // a wall of bricks: what comes from outside has to pass here
    firewall(t, b, r) { const h = q(12, 8), g = q(4, 2), w = q(28, 14), n = q(4, 4), all = 4 * h + 3 * g, y = (t + b - all) / 2, W = n * w + (n - 1) * g; for (let j = 0; j < 4; j++) { let x = L; const cut = j % 2 ? (w - g) / 2 : w; for (let e = L, first = true; e < L + W - 0.1; first = false) { const v = Math.min(first ? cut : w, L + W - e); rect(e, y + j * (h + g), v, h, j === 1 && e > L + w && e < L + 2 * w + g ? "#efefef" : MUTE); e += v + g } }
      const a = q(24, 14), p = q(32, 18), x = L + W + q(40, 14), m = (t + b) / 2; for (let i = 0; i < q(4, 3); i++) { port(x + i * p, m - a / 2 + q(6, 3), a, i !== 2); lamp(r, x + i * p + (a - light) / 2, m - a / 2 - q(10, 5), i !== 2) }
      const h0 = x + q(4, 3) * p + q(24, 8); holes(h0, t + q(12, 8), R - h0, b - t - q(24, 16), q(8, 4), q(16, 8)) },
    server(t, b, r, home) { const w = q(112, 44), h = b - t - q(24, 16), y = t + q(12, 8); if (home) Object.assign(block, { x: L, y, w, h }); { rect(L, y, w, h, HOLE); const c = light, p = q(16, 8), n = q(5, 4), m = q(3, 3), a = L + (w - (n - 1) * p - c) / 2, o = y + (h - (m - 1) * p - c) / 2; for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { lamp(r, a + i * p, o + j * p, home || (i * 7 + j * 5 + r) % 4 !== 0); if (home) lights.at(-1).tile = [L + (i * w) / n, y + (j * h) / m, w / n, h / m] } }
      const x = L + w + q(24, 10), g = q(8, 4), dw = q(96, 62), dh = (h - g) / 2; for (let i = 0; i < q(2, 1); i++) for (let j = 0; j < 2; j++) { const X = x + i * (dw + g), Y = y + j * (dh + g); rect(X, Y, dw, dh, RAISED); rect(X + q(10, 5), Y + dh / 2 - q(3, 1.5), q(44, 28), q(6, 3), MUTE); lamp(r, X + dw - q(18, 9), Y + (dh - light) / 2, !(i && j && r === 4)) }
      const h0 = x + q(2, 1) * (dw + g) + q(16, 6); holes(h0, y, R - h0, h, q(8, 4), q(16, 8)) },
    product(t, b, r) { draw.server(t, b, r, true) },
    storage(t, b, r) { const n = q(12, 8), g = q(8, 4), w = (R - L - (n - 1) * g) / n, y = t + q(12, 8), h = b - t - q(24, 16); for (let i = 0; i < n; i++) { const x = L + i * (w + g); rect(x, y, w, h, RAISED); rect(x + w / 2 - q(3, 1.5), y + h - q(42, 26), q(6, 3), q(32, 20), MUTE); lamp(r, x + (w - light) / 2, y + q(10, 6), i !== n - 3) } },
    computers(t, b, r) { const n = q(4, 3), g = q(12, 6), w = (R - L - (n - 1) * g) / n, y = t + q(12, 8), h = b - t - q(24, 16); for (let i = 0; i < n; i++) { const x = L + i * (w + g), a = q(18, 10), k = q(10, 5); rect(x, y, w, h, RAISED, q(6, 3)); rect(x + k, y + h - k - a, a, a, HOLE); rect(x + k + a + q(6, 3), y + h - k - a, a, a, HOLE); if (!s) rect(x + k + 2 * a + 12, y + h - k - 12, w - 2 * k - 2 * a - 12, 6, HOLE); lamp(r, x + w - k - light, y + k, i !== 2); rect(x + k, y + k + (light - q(6, 3)) / 2, q(40, 18), q(6, 3), MUTE) } },
  }
  box.rows.forEach(([t, b], r) => { draw[ROWS[r]](t, b, r); const c = q(8, 4), x = E - q(20, 10); for (const y of [t + q(12, 8), b - q(12, 8) - c]) rect(x, y, c, c, HOLE) })
  return { lights, block }
}
