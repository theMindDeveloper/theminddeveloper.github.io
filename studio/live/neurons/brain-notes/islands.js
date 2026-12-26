// Where the pages stand: calmly round their category, in even steps, seen from the side from which one sees the whole brain first.
// The way to the index takes one of the steps, so an island with one page is a straight line, with two a Y, with three a cross. Pages that belong together stand beside each other, so no line crosses another where that can be avoided.
// A category itself stays in its part of the brain: it takes that one of the places the data give for the part where it has the most room. arrange(data) gives every page its x, y, z; the same data give the same picture.
const YAW = -0.38, PITCH = 0.3, BODY = [79, 53, 58], MID = [-2, -4, 0] // the first view (camera.js); the brain as a round body, a little smaller than it is
const cy = Math.cos(YAW), sy = Math.sin(YAW), cp = Math.cos(PITCH), sp = Math.sin(PITCH), RIGHT = [cy, 0, -sy], UP = [-sy * sp, cp, -cy * sp], BACK = [sy * cp, sp, cy * cp]
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], flat = (p) => [dot(p, RIGHT), dot(p, UP)]
const away = (p, a, b) => { const d = [b[0] - a[0], b[1] - a[1]], t = Math.max(0, Math.min(1, ((p[0] - a[0]) * d[0] + (p[1] - a[1]) * d[1]) / (d[0] * d[0] + d[1] * d[1] || 1))); return Math.hypot(p[0] - a[0] - d[0] * t, p[1] - a[1] - d[1] * t) }
const side = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]), crosses = (a, b, c, d) => side(a, b, c) * side(a, b, d) < 0 && side(c, d, a) * side(c, d, b) < 0
const RING = 8 // so many pages stand in one ring; more make a second and third one outside it

/** the places round a category: [angle, how far, how deep], n of them; start: the angle of the way to the index */
function places(n, start, turn) {
  const out = []; for (let k = 0, left = n; left > 0; k++) { const m = Math.min(left, RING + k * 6), last = left <= RING + (k + 1) * 6 && n > RING, step = (2 * Math.PI) / (m + 1); left -= m
    for (let i = 1; i <= m; i++) out.push([start + turn + i * step + (k % 2 ? step / 2 : 0), (n < 3 ? 10.5 : n < 5 ? 11.5 : 12.5) + k * 7 + (n > 5 && n <= RING && i % 2 ? 1.6 : 0), (i % 2 ? 1 : -1) * 3.2]) } return out }

export function arrange(data) {
  const all = data.notes.map((n) => [n.topic, [n.x, n.y, n.z]]), rooms = data.topics.map((t) => [t.at, ...all.filter((q) => q[0] === t.id).map((q) => q[1])])
  for (let k = 0; k < 4; k++) data.topics.forEach((t, i) => { let least = 1e9, at = t.at; for (const p of rooms[i]) { const q = flat(p); let c = Math.hypot(...p.map((v, j) => v - rooms[i][0][j])) * 0.5 + 60 * Math.max(0, Math.hypot(...p.map((v, j) => (v - MID[j]) / BODY[j])) - 0.8); for (const o of [data.index, ...data.topics]) if (o !== t) { const f = flat(o.at), d = Math.hypot(q[0] - f[0], q[1] - f[1]); if (d < 32) c += (32 - d) ** 2 * 0.06 } if (c < least - 1e-6) { least = c; at = p } } t.at = at })
  const heart = data.index.at, hubs = new Map(data.topics.map((t) => [t.id, t])), on = new Map(data.topics.map((t) => [t.id, data.notes.filter((n) => n.topic === t.id)])), spot = new Map()
  const root = (t) => hubs.get(t.parent)?.at ?? heart, spokes = data.topics.map((t) => [t.id, flat(t.at), flat(root(t))]), joined = new Set(data.notes.flatMap((n) => (n.links ?? []).flatMap((l) => [n.id + " " + l, l + " " + n.id])))
  const put = (t, [a, r, d]) => { for (let s = 1; ; s -= 0.08) { const x = Math.cos(a) * r * s, y = Math.sin(a) * r * s, p = t.at.map((v, i) => v + RIGHT[i] * x + UP[i] * y + BACK[i] * d); if (s < 0.6 || Math.hypot(...p.map((v, i) => (v - MID[i]) / BODY[i])) < 1) return [p, 1 - s] } } // never outside the brain: there it comes closer to its category
  function cost(t, notes, P) { const hub = flat(t.at), Q = P.map(([p]) => flat(p)); let c = P.reduce((s, [, less]) => s + less * 14, 0)
    for (let i = 0; i < Q.length; i++) {
      for (let j = 0; j < i; j++) { const d = Math.hypot(Q[i][0] - Q[j][0], Q[i][1] - Q[j][1]); if (d < 8) c += (8 - d) * 0.8; if (joined.has(notes[i].id + " " + notes[j].id)) { c += d * 0.05; for (let k = 0; k < Q.length; k++) if (k !== i && k !== j && (crosses(Q[i], Q[j], hub, Q[k]) || away(Q[k], Q[i], Q[j]) < 2.5)) c += 2; if (away(hub, Q[i], Q[j]) < 3) c += 6; for (let k = 0; k < Q.length; k++) for (let l = 0; l < k; l++) if (new Set([i, j, k, l]).size === 4 && joined.has(notes[k].id + " " + notes[l].id) && crosses(Q[i], Q[j], Q[k], Q[l])) c += 1 } }
      for (const [id, a, b] of spokes) { if (id !== t.id) { const d = away(Q[i], a, b); if (d < 6) c += (6 - d) * 0.6; if (crosses(hub, Q[i], a, b)) c += 3 } const m = Math.hypot(Q[i][0] - a[0], Q[i][1] - a[1]); if (id !== t.id && m < 11) c += (11 - m) * 0.8 }
      for (const [id, p] of spot) if (hubs.get(t.id) && !notes.some((n) => n.id === id)) { const d = Math.hypot(Q[i][0] - p[0], Q[i][1] - p[1]); if (d < 8) c += (8 - d) * 0.6 }
      for (const l of notes[i].links ?? []) { const p = spot.get(l); if (p && !notes.some((n) => n.id === l)) c += Math.hypot(Q[i][0] - p[0], Q[i][1] - p[1]) * 0.006 } } // a page looks towards those it is joined to
    return c }
  const best = new Map()
  for (let round = 0; round < 3; round++) for (const t of data.topics) { const notes = on.get(t.id), n = notes.length; if (!n) continue; const a = flat(t.at), b = flat(root(t)), start = Math.atan2(b[1] - a[1], b[0] - a[0]); let least = 1e9, found
    for (const turn of [0, 0.12, -0.12, 0.24, -0.24, 0.36, -0.36]) { const P = places(n, start, turn).map((q) => put(t, q)), who = notes.slice(); let c = cost(t, who, P) + Math.abs(turn) * 1.5
      if (n < 26) for (let better = true, k = 0; better && k < 6; k++) { better = false; for (let i = 0; i < n; i++) for (let j = 0; j < i; j++) { [who[i], who[j]] = [who[j], who[i]]; const d = cost(t, who, P) + Math.abs(turn) * 1.5; if (d < c - 1e-6) { c = d; better = true } else [who[i], who[j]] = [who[j], who[i]] } } // two change places as long as it gets better
      if (c < least - 1e-6) { least = c; found = who.map((m, i) => [m, P[i][0]]) } }
    best.set(t.id, least); for (const [m, p] of found) { [m.x, m.y, m.z] = p; spot.set(m.id, flat(p)) } }
  // where the real brain ends sooner than the round body: under the forehead, at the stem, above at its far side. There a page comes closer to its category, and nothing else changes
  const outside = ([x, y, z]) => (x > 30 ? y < -28 : x > -28 && x < 10 ? y < -44 : false) || (z < -24 && y > 32.5)
  for (const t of data.topics) for (const n of on.get(t.id)) for (let k = 0; k < 8 && outside([n.x, n.y, n.z]); k++) { [n.x, n.y, n.z] = [n.x, n.y, n.z].map((v, i) => v + (t.at[i] - v) * 0.08); spot.set(n.id, flat([n.x, n.y, n.z])) }
  // a connection that would cross another line of its island, or lie on a box, stays away until one points at one of its ends: "a b"
  data.hidden = new Set(); for (const t of data.topics) { const hub = flat(t.at), notes = on.get(t.id), kept = []; for (let i = 0; i < notes.length; i++) for (let j = 0; j < i; j++) { const [a, b] = [notes[i].id, notes[j].id]; if (!joined.has(a + " " + b)) continue; const p = spot.get(a), q = spot.get(b)
    if (away(hub, p, q) < 3 || notes.some((m) => m.id !== a && m.id !== b && (crosses(p, q, hub, spot.get(m.id)) || away(spot.get(m.id), p, q) < 2.5)) || kept.some(([c, d]) => crosses(p, q, c, d))) { data.hidden.add(a + " " + b); data.hidden.add(b + " " + a) } else kept.push([p, q]) } }
  return best
}
