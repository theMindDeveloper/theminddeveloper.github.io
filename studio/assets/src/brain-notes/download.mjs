// "Download my brain": the public notes as Markdown with their pictures, and an index.md in front. It opens in Obsidian as it is.
import fs from "node:fs"; import path from "node:path"; import { yaml } from "./tools.mjs"; import { forDownload } from "./markdown.mjs"; import { plainFile } from "./media.mjs"; import { zip } from "./zip.mjs"
const base = (p) => p.split("/").pop()
export async function download({ root, index, topics, notes, find, rights }) {
  const files = new Map(), used = new Set(), without = new Map(), many = {}; for (const n of notes) (many[n.name.toLowerCase()] ??= []).push(n)
  const nameOf = (n) => (many[n.name.toLowerCase()].length > 1 ? n.path.replace(/\.md$/i, "") : n.name)
  const words = (body, from, n) => forDownload(body, {
    note: (name, relative) => { const t = find.note(from, name, relative); return t?.id ? { name: nameOf(t.note), same: base(name).replace(/\.md$/i, "").toLowerCase() === t.note.name.toLowerCase() } : null },
    file: (name, relative) => { const f = find.file(from, name, relative); if (!f) return null; if (rights[base(f)]) { without.set(f, n); return null } used.add(f); return f },
  })
  const head = (o, n) => { const h = { ...(o.title !== base(o.path).replace(/\.md$/i, "") && { title: o.title }), ...(o.line && { line: o.line }), ...(n.date && { date: n.date }), ...(n.tags.length && { tags: n.tags }), ...(/^https?:/.test(n.link ?? "") && { link: n.link }) }; return Object.keys(h).length ? `---\n${yaml.stringify(h, { lineWidth: 0 })}---\n\n` : "" }
  for (const n of notes) files.set(n.path, head(n.en, n) + words(n.en.body, n.path, n).trim() + "\n")
  for (const t of topics) if (t.en) files.set(t.en.path, words(t.en.body, t.en.path).trim() + "\n")
  let list = "# Index\n"; if (index.en) list += "\n" + words(index.en.body, "index.md").trim() + "\n"
  const deep = (t) => { let d = 2; for (let p = t.parent; p; p = topics.find((o) => o.id === p)?.parent) d++; return Math.min(6, d) }, ordered = (parent) => topics.filter((t) => (t.parent ?? null) === parent).flatMap((t) => [t, ...ordered(t.id)])
  for (const t of ordered(null)) list += `\n${"#".repeat(deep(t))} ${t.name}\n\n${t.line ? t.line + "\n\n" : ""}${notes.filter((n) => n.topic === t.id).map((n) => `- [[${nameOf(n)}${n.en.title !== nameOf(n) ? "|" + n.en.title.replace(/[|[\]]/g, " ") : ""}]]: ${n.lineShown}\n`).join("")}`
  if (without.size) list += `\n## Not included\n\n${[...without].map(([f, n]) => `- ${base(f)}, a picture in [[${nameOf(n)}|${n.en.title.replace(/[|[\]]/g, " ")}]]: ${rights[base(f)]}\n`).join("")}`
  const out = [["index.md", list], ...[...files].sort(([a], [b]) => (a < b ? -1 : 1))]; for (const f of [...used].sort()) out.push([f, await plainFile(path.join(root, f))])
  return { data: zip(out), names: out.map(([n]) => n), pictures: used.size, texts: out }
}
