// The memory of the brain: where every box stands, under which address, and how its text reads, so that a renamed file is known again. kept.json is written by the note tool and belongs into the repository.
import fs from "node:fs"; import { far, seen, around, everywhere } from "./tissue.mjs"
export const INDEX = [-7.2, 6.5, 1.7] // the middle of the brain as it stands at the start, agreed with the 3D
const FREE = 10 /* mm on the screen: nothing nearer to the index */, hash = (t, s) => { let h = 2166136261 ^ (s * 2654435761); for (let i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 16777619); h ^= h >>> 15; return Math.imul(h, 2246822507) >>> 0 }
/** sixteen numbers that stand for a text: two texts that are nearly the same share most of them */
export function printOf(text) { const w = text.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [], out = Array(16).fill(4294967295); for (let i = 0; i < Math.max(1, w.length - 2); i++) { const t = w.slice(i, i + 3).join(" "); for (let s = 0; s < 16; s++) { const h = hash(t, s + 1); if (h < out[s]) out[s] = h } } return out.map((n) => n.toString(36)).join(" ") }
const alike = (a, b) => { const x = a.split(" "), y = b.split(" "); return x.filter((v, i) => v === y[i]).length / 16 }
export const readKept = (file) => { try { const k = JSON.parse(fs.readFileSync(file, "utf8")); return { topics: {}, notes: {}, moved: {}, ...k } } catch { return { topics: {}, notes: {}, moved: {} } } }

/** files that got another name or another folder since last time -> kept is brought up to date. Gives { path: address } of what is known */
export function follow(kept, { notes, folders }) {
  const shown = notes.filter((n) => !n.empty && !n.draft), paths = new Set(notes.map((n) => n.path)), known = new Map(Object.entries(kept.notes).map(([id, k]) => [k.file, id])), fresh = shown.filter((n) => !known.has(n.path)), lost = Object.entries(kept.notes).filter(([, k]) => !paths.has(k.file)), renamed = new Map()
  for (const n of fresh) n.print = printOf(n.en.body)
  const pairs = lost.flatMap(([id, k]) => fresh.map((n) => ({ id, k, n, v: alike(k.print, n.print) + (k.file.split("/").pop() === n.path.split("/").pop() ? 0.3 : 0) }))).filter((p) => p.v >= 0.45).sort((a, b) => b.v - a.v)
  for (const { id, k, n } of pairs) { if (renamed.has(id) || [...renamed.values()].includes(n)) continue; renamed.set(id, n); k.file = n.path; k.renamed = true }
  // a folder with another name: most of what lay in it lies in a new one now
  const topics = {}; for (const [id, t] of Object.entries(kept.topics)) { if (folders.has(t.folder)) { topics[t.folder] = id; continue } const c = {}; for (const [nid, k] of Object.entries(kept.notes)) if (k.topic === id && paths.has(k.file)) { const d = k.file.split("/").slice(0, -1).join("/"); c[d] = (c[d] ?? 0) + 1 } const to = Object.entries(c).sort((a, b) => b[1] - a[1])[0]?.[0]; if (to && folders.has(to) && !Object.values(kept.topics).some((o) => o.folder === to)) t.folder = to, (t.renamed = true) }
  const seen_ = { notes: {}, topics }; for (const [id, k] of Object.entries(kept.notes)) if (!k.renamed && paths.has(k.file)) seen_.notes[k.file] = id
  return seen_
}

/** gives every topic and note its place: the old one if it has one, else the best free one */
export function givePlaces({ topics, notes }, kept, islands) {
  const boxes = [], index = seen(INDEX), stand = (p) => { boxes.push({ p, s: seen(p) }); return p }, byFolder = new Map(Object.values(kept.topics).map((t) => [t.folder, t])), byFile = new Map(Object.entries(kept.notes).map(([id, k]) => [k.file, { id, ...k }])), t_ = (n) => topics.find((t) => t.id === n.topic)
  const clear = (c, least, own = least) => boxes.every((o) => far(o.p, c.p) >= least && far(o.s, c.s) >= own), best = (all, steps) => { for (const [least, most] of steps) { const c = all.find((o) => o.v <= most && far(o.s, index) >= FREE && clear(o, least)); if (c) return c.p } return null }, rings = new Map(), near = (p, r) => around(p, r).map((q) => ({ p: q, s: seen(q), v: far(p, q) })).sort((a, b) => a.v - b.v)
  // topics: the large boxes stand far apart, so that every island has room
  for (const t of topics) { t.p = t.at ?? kept.topics[t.id]?.at ?? byFolder.get(t.dir)?.at ?? islands[t.id]?.at; if (t.p) stand(t.p) }
  for (const n of notes) { const k = byFile.get(n.path), was = k && (k.topic === n.topic || kept.topics[k.topic]?.folder === n.folder); if (was) n.p = stand(k.at) }
  for (const t of topics) if (!t.p) {
    const large = topics.filter((o) => o.p && o !== t), up = t.parent && topics.find((o) => o.id === t.parent), from = up?.p ? near(up.p, 34).map((c) => ({ ...c, v: Math.abs(c.v - 17) })) : everywhere(4).map((p) => ({ p, s: seen(p), v: far(p, INDEX) })).filter((c) => c.v < 62)
    let good = null, top = -1e9; for (const c of from) { if (far(c.s, index) < 13) continue; const room = Math.min(24, ...boxes.map((o) => Math.min(far(o.s, c.s) * 1.6, far(o.p, c.p)))), wide = Math.min(30, ...large.map((o) => far(seen(o.p), c.s))), v = up?.p ? room - c.v * 0.6 : room + wide - c.v * 0.12; if (v > top) { top = v; good = c.p } } t.p = stand(good ?? INDEX.map((v, i) => v + (i ? 12 : 0)))
  }
  // notes: a free place of the island made for the topic, else the nearest free tissue round its large box
  for (const n of [...notes].filter((n) => !n.p).sort((a, b) => b.near.size - a.near.size || (a.id < b.id ? -1 : 1))) {
    const t = t_(n), free = !t.at && islands[t.id] && far(islands[t.id].at, t.p) < 0.1 && islands[t.id].slots.map((s) => s.slice(0, 3)).find((p) => clear({ p, s: seen(p) }, 3.4)); if (free) { n.p = stand(free); continue }
    const mates = notes.filter((o) => o.p && n.near.has(o.id) && o.topic === n.topic), ring = rings.get(t) ?? rings.set(t, near(t.p, 40).filter((c) => c.v >= 5.5)).get(t), all = !mates.length ? ring : ring.map((c) => ({ ...c, v: c.v + mates.reduce((s, o) => s + Math.abs(far(o.p, c.p) - 7) * 0.2, 0) })).sort((a, b) => a.v - b.v)
    n.p = stand(best(all, [[5, 16], [4.2, 20], [3.4, 26], [2.6, 34], [2, 60], [0.1, 99]]) ?? t.p.map((v) => +(v + 0.9).toFixed(2)))
  }
}

/** what is remembered for next time. A place that nobody uses now stays for the notes that wait (drafts) */
export function newKept(kept, { topics, notes, waiting }) {
  const line = (o) => Object.fromEntries(Object.entries(o).sort(([a], [b]) => (a < b ? -1 : 1))), out = { topics: {}, notes: {}, moved: {} }, now = new Set(notes.map((n) => n.id))
  for (const t of topics) out.topics[t.id] = { at: t.p, folder: t.dir }; for (const [id, t] of Object.entries(kept.topics)) if (!out.topics[id] && !Object.values(out.topics).some((o) => o.folder === t.folder)) out.topics[id] = { at: t.at, folder: t.folder }
  for (const n of notes) out.notes[n.id] = { topic: n.topic, at: n.p, file: n.path, print: n.print ?? printOf(n.en.body) }
  for (const [id, k] of Object.entries(kept.notes)) if (!out.notes[id] && waiting.has(k.file)) out.notes[id] = { topic: k.topic, at: k.at, file: k.file, print: k.print }
  // old addresses lead on: from the last time, and those that changed now
  const byFile = new Map(notes.map((n) => [n.path, n.id])); for (const [id, k] of Object.entries(kept.notes)) { const to = byFile.get(k.file); if (to && to !== id) out.moved[id] = to } for (const [id, to] of Object.entries(kept.moved)) { const next = out.moved[to] ?? to; if (now.has(next)) out.moved[id] = next } for (const n of notes) for (const o of n.old) if (!/\.html$/.test(o)) out.moved[o] = n.id; /* the .html ones are old addresses of the journal */ for (const id of now) delete out.moved[id]
  return { topics: out.topics, notes: line(out.notes), moved: line(out.moved) }
}
export const writeKept = (file, k) => { const block = (o) => "{\n" + Object.entries(o).map(([id, v]) => `    ${JSON.stringify(id)}: ${JSON.stringify(v)}`).join(",\n") + "\n  }"; fs.writeFileSync(file + ".new", "{\n" + Object.entries(k).map(([n, o]) => `  ${JSON.stringify(n)}: ${Object.keys(o).length ? block(o) : "{}"}`).join(",\n") + "\n}\n"); fs.renameSync(file + ".new", file) }
