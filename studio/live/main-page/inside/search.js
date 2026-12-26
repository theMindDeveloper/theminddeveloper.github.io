// The one search of the site: the brain (list.js) and the journal page use it. It knows nothing about how either looks.
// The notes are in English on every page, so there is one set of texts. It (pinned/search.json) is fetched when somebody goes into the field, not before: { id: "plain text" } or { id: { tags: [...], parts: [{ at: address of a heading, title, text }, ...] } }, the first part without at.

/** letters as they are compared: small, without accents, ä = ae = a */
export const plain = (s) => s.normalize("NFKD").replace(/\p{M}/gu, "").toLowerCase().replace(/ß/g, "ss").replace(/([aou])e/g, "$1")
/** the same letter by letter, with the place where each one stands in the original */
function traced(s) { let raw = "", from = []; for (let i = 0; i < s.length; i++) for (const x of s[i].normalize("NFKD").replace(/\p{M}/gu, "").toLowerCase().replace(/ß/g, "ss")) { raw += x; from.push(i) } let low = ""; const map = []; for (let i = 0; i < raw.length; i++) { low += raw[i]; map.push(from[i]); if (/[aou]/.test(raw[i]) && raw[i + 1] === "e") i++ } map.push(s.length); return { low, map } }
/** the words somebody looks for */
export const wordsOf = (query) => [...new Set(plain(query).split(/[^\p{L}\p{N}]+/u).filter(Boolean))]
const letter = /[\p{L}\p{N}]/u
/** where a word begins in a text; inner: also inside a word (Herz-modell) */
function where(low, w, inner = false, from = 0) { for (let i = low.indexOf(w, from); i >= 0; i = low.indexOf(w, i + 1)) if (inner || !i || !letter.test(low[i - 1])) return i; return -1 }
const all = (low, q, inner) => q.every((w) => where(low, w, inner && w.length > 3) >= 0)
/** a text in pieces, the found words apart: [[piece, found], ...] */
export function pieces(text, q, inner = true) {
  if (!q.length) return [[text, false]]; const { low, map } = traced(text), on = new Uint8Array(text.length)
  for (const w of q) { let any = false; for (const deep of [false, true]) { if (deep && (any || !inner)) break; for (let i = where(low, w, deep); i >= 0; i = where(low, w, deep, i + w.length)) { any = true; on.fill(1, map[i], map[i + w.length] ?? text.length) } } }
  const out = []; for (let i = 0; i < text.length; ) { let j = i; while (j < text.length && on[j] === on[i]) j++; out.push([text.slice(i, j), !!on[i]]); i = j } return out
}
/** writes a text into an element, the found words as <mark> */
export const put = (e, text, q) => e.replaceChildren(...pieces(text, q).map(([s, on]) => (on ? Object.assign(document.createElement("mark"), { textContent: s }) : s)))
/** the sentence with the most of the words, cut at words when it is long */
function sentence(text, q, most) {
  let best = "", n = 0; for (const s of text.split(/(?<=[.!?…])\s+/)) { const low = plain(s), k = q.filter((w) => where(low, w) >= 0).length || q.filter((w) => low.includes(w)).length / 2; if (k > n) { n = k; best = s } if (n === q.length) break }
  if (best.length <= most) return best; const { low, map } = traced(best), p = Math.min(...q.map((w) => { const i = where(low, w); return i >= 0 ? map[i] : low.includes(w) ? map[low.indexOf(w)] : best.length })), W = q.find((w) => map[low.indexOf(w)] === p)?.length ?? 4
  let a = Math.max(0, Math.min(p - Math.round(most * 0.35), best.length - most)), b = Math.min(best.length, a + most); if (a) { const x = best.indexOf(" ", a); a = x >= 0 && x < p ? x + 1 : p } if (b < best.length) b = Math.max(best.lastIndexOf(" ", b), p + W)
  return (a ? "… " : "") + best.slice(a, b).replace(/[,;:]$/, "") + (b < best.length ? " …" : "")
}
/** how many letters a word is away from the beginning of another one */
function away(q, word) { const n = q.length, m = word.length; let two, one = Array.from({ length: m + 1 }, (_, j) => j); for (let i = 1; i <= n; i++) { const now = [i]; for (let j = 1; j <= m; j++) { now[j] = Math.min(one[j] + 1, now[j - 1] + 1, one[j - 1] + (q[i - 1] !== word[j - 1])); if (i > 1 && j > 1 && q[i - 1] === word[j - 2] && q[i - 2] === word[j - 1]) now[j] = Math.min(now[j], two[j - 2] + 1) } two = one; one = now } return Math.min(...one.slice(Math.max(1, n - 2))) }
const nearly = (low, q) => q.every((w) => { const most = w.length < 4 ? 0 : w.length < 6 ? 1 : 2; return low.split(/[^\p{L}\p{N}]+/u).filter(Boolean).some((v) => away(w, v) <= most) })

/** notes: [{ id, title, short?, topic, kind }] (parts of an entry are left out, they are its headings); topics: [{ id, name }]; url: address of the texts; onReady: the texts have arrived */
export function createSearch({ notes, topics, url, onReady = () => {} }) {
  const own = notes.map((n, i) => ({ i, n, low: plain(n.title + " " + (n.short ?? "")) })).filter((o) => o.n.kind !== "part"), names = topics.map((t) => plain(t.name)); let asks = null, ready = !url
  /** fetches the texts, once. If it does not work, titles are still found and the next try asks again */
  function load() { if (ready || asks) return asks; return (asks = fetch(url).then((r) => { if (!r.ok) throw 0; return r.json() }).then((data) => { for (const o of own) { const d = data[o.n.id], s = typeof d === "string" ? [{ text: d }] : d?.parts ?? []; o.parts = s.map((p) => ({ at: p.at, title: p.title ?? "", text: p.text ?? "", head: plain(p.title ?? ""), low: plain(p.text ?? "") })); o.words = plain(d?.tags?.join(" ") ?? "") } ready = true; onReady() }).catch(() => { asks = null })) }
  /** hits, the best first: title before heading before text. { i, id, title, topic, kind, rank, at, line }. rank 0: title, 1: heading, 2: text, 3: a title that is written nearly like it */
  function find(query, { most = 110 } = {}) {
    const q = wordsOf(query); if (!q.length) return { words: q, hits: [], topics: [] }; const hits = []
    const look = (inner) => { for (const o of own) { const parts = o.parts ?? [], title = all(o.low, q, true); let rank = title ? 0 : 9, part = null, order = 0
      if (!title) { part = parts.find((p) => p.head && all(p.head, q, true)); if (part) rank = 1; else { part = parts.find((p) => all(p.low, q, inner)) ?? null; if (part) { rank = 2; order = all(part.low, q) ? 0 : 0.4 } else if (all([o.low, o.words, ...parts.map((p) => p.head + " " + p.low)].join(" \n "), q, inner)) { rank = 2; order = 0.5; const count = (p) => q.filter((w) => where(p.low, w, inner) >= 0).length; part = parts.reduce((a, p) => (count(p) > count(a) ? p : a), parts[0]) } } } else order = all(o.low, q) ? (o.low.startsWith(q[0]) ? 0 : 0.1) : 0.2
      if (rank === 9) continue; const place = part ?? (title ? parts.find((p) => all(p.low, q)) : null); hits.push({ i: o.i, id: o.n.id, title: o.n.title, topic: o.n.topic, kind: o.n.kind, rank, order, at: part?.at, line: rank === 1 ? part.title : place ? sentence(place.text, q, most) : "" }) } }
    look(false); if (!hits.length && ready) look(true)
    const named = names.flatMap((n, k) => (all(n, q, true) ? [k] : [])); if (!hits.length && !named.length) for (const o of own) if (nearly(o.low, q)) hits.push({ i: o.i, id: o.n.id, title: o.n.title, topic: o.n.topic, kind: o.n.kind, rank: 3, order: 0, line: "" })
    hits.sort((a, b) => a.rank - b.rank || a.order - b.order || a.i - b.i); return { words: q, hits, topics: named }
  }
  return { load, find, get ready() { return ready } }
}
