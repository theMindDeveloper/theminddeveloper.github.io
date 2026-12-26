// The finished files of the brain: one small file with all boxes, one text file for each note, one file for the search.
import fs from "node:fs"; import path from "node:path"; import { plain } from "./markdown.mjs"
// ---------- words ----------
const SHORTS = /(?:\b(?:e\.g|i\.e|etc|vs|Dr|Prof|No|Nr|ca|bzw|usw|z\. ?B|d\. ?h|u\. ?a|St|Fig|Abb|[A-Z])\.|\bet al\.)$/
/** a text for the search, piece by piece: [{ text }, { at, title, text }, ...]. at: the address of a heading, text: the words up to the next one. A line of a list, a row and a caption end like a sentence, or two of them would be read as one; a row reads "Server: 10 cards, 2.5 kW." */
export function searchIn(html, headings) {
  const known = new Map(headings.map((h) => [h.id, h.text])), ends = (h) => plain(h.replace(/<(math|svg)\b[\s\S]*?<\/\1>/g, (m) => (/^<svg/.test(m) ? "" : m.replace(/<annotation\b[\s\S]*?<\/annotation>/g, ""))).replace(/([^\s>])((?:<\/?(?:a|em|strong|code|mark|span|sup|sub|p)\b[^>]*>|\s)*)<\/(li|td|th|figcaption|summary|dt|dd|pre|p)>(?=(\s*<t[dh]\b)?)/g, (all, last, between, tag, cell, at, whole) => (/[.!?…:;]/.test(last) ? all : `${last}${!cell ? "." : /<tr\b[^>]*>\s*<t[dh]\b(?:(?!<\/t[dh]>)[\s\S])*$/.test(whole.slice(Math.max(0, at - 2000), at + 1)) ? ":" : ","}${between}</${tag}>`)))
  const out = []; let at = null, from = 0; const add = (to) => { const text = ends(html.slice(from, to)); if (at || text) out.push({ ...(at && { at, title: known.get(at) }), text }) }
  for (const m of html.matchAll(/<h[1-6]\b[^>]*\bid="([^"]+)"[^>]*>[\s\S]*?<\/h[1-6]>/g)) if (known.has(m[1])) { add(m.index); at = m[1]; from = m.index + m[0].length }
  add(html.length); return out
}
export const countOf = (text) => (text.match(/[\p{L}\p{N}][\p{L}\p{N}’'.,-]*/gu) ?? []).length
/** the first sentence, word for word. A long one is cut at a word and says so */
export function firstLine(html, most = 220) {
  const block = /<(p|li|td)\b[^>]*>([\s\S]*?)(?=<\/\1>|<ul\b|<ol\b)/.exec(html.replace(/<(figure|pre|table|aside|details|section|div)\b[\s\S]*?<\/\1>/g, "")), text = plain(block?.[2] ?? html); if (!text) return ""
  let line = ""; for (const { segment } of new Intl.Segmenter("en", { granularity: "sentence" }).segment(text)) { line += segment; if (line.trim().length >= 28 && !SHORTS.test(line.trim())) break }
  line = line.trim(); return line.length <= most ? line : line.slice(0, line.lastIndexOf(" ", most)).replace(/[\s,;:–—-]+$/, "") + " …"
}

// ---------- the parts of a long text: every heading ----------
const UNCLEAR = /^(abstract|introduction|conclusions?|summary|disclaimer|notes?\b.*|further\b.*|references|sources|(?:why|what|how)\b.*\b(?:this|it|that)\b.*)$/i
/** a name for little room: without what stands in brackets, and without what follows ", or" or ":" when it is still too long */
const shorter = (t, most = 44) => { if (t.length <= most) return t; let s = t.replace(/\s*\([^()]*\)/g, "").trim(); for (const cut of [/,? or .*$/, /\s[—–-]\s.*$/, /:.*$/, /,.*$/]) if (s.length > most && s.replace(cut, "").length > 11) s = s.replace(cut, ""); return s }
/** headings: [{ id, text, level }]. entry: { id, title, short } */
export function partsOf(html, entry, link) {
  const cuts = [...html.matchAll(/<h([2-5]) id="([^"]+)">([\s\S]*?)<\/h\1>/g)], names = new Set(), out = []; let above = ""
  cuts.forEach((m, i) => {
    const heading = plain(m[3]), name = heading.replace(/^\d+(?:\.\d+)*[.)]?\s+/, ""), inner = html.slice(m.index + m[0].length, cuts[i + 1]?.index), later = cuts.slice(i + 1).findIndex((o) => +o[1] <= +m[1]), all = html.slice(m.index + m[0].length, later < 0 ? undefined : cuts[i + 1 + later].index); if (m[1] === "2") above = name
    let key = entry.id + "--" + (heading.replace(/^\d+(?:\.\d+)*[.)]?\s+/, "").normalize("NFKD").replace(/\p{M}/gu, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").split("-").slice(0, 8).join("-") || m[2]); while (names.has(key)) key += "-2"; names.add(key)
    const title = UNCLEAR.test(name) ? `${name} (${m[1] !== "2" && above !== name ? shorter(above) : (entry.short ?? entry.title)})` : name, short = shorter(name)
    out.push({ id: key, title, ...(short !== title && { short }), kind: "part", parent: entry.id, level: +m[1], at: m[2], link: `${link}#${m[2]}`, line: firstLine(plain(inner) ? inner : all), words: countOf(plain(inner)) })
  }); return out
}

// ---------- writing ----------
export const write = (f, d) => { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f + ".new", d); fs.renameSync(f + ".new", f) } // never half a file
/** the text files get a folder of their own that is made new every time, so nothing old stays in it */
export function writeTexts(folder, name, files) { const now = path.join(folder, name), next = now + ".new", old = now + ".old"; for (const d of [next, old]) fs.rmSync(d, { recursive: true, force: true }); for (const [f, d] of files) { const p = path.join(next, f); fs.mkdirSync(path.dirname(p), { recursive: true }); typeof d === "string" || Buffer.isBuffer(d) ? fs.writeFileSync(p, d) : fs.copyFileSync(d.from, p) } if (fs.existsSync(now)) fs.renameSync(now, old); fs.renameSync(next, now); fs.rmSync(old, { recursive: true, force: true }) }
export const writeJson = (f, d) => write(f, JSON.stringify(d).replace(/\{"id"/g, '\n{"id"') + "\n")
