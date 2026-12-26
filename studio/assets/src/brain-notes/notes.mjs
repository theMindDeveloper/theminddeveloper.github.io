// The folder with the notes in, the brain's data out. A folder is an index, a file is a note; everything else follows from that (docs/5-adding-notes.md).
//   node notes.mjs [folder with the notes] [--to folder for the data] [--kept file] [--address /brain/pinned/] [--watch] [--github] [--report file.md]
// Without anything it reads notes/ beside this file, writes to studio/live/main-page/inside/pinned/ and remembers the places in kept.json. With --to another folder, the places are remembered there and nothing here changes.
// Written: notes-real.json (index, topics, notes; no texts), notes/<address>.json (one text each), notes/topic-<address>.json (the index page of a folder), search.json, network.json (the entries with all their headings) for the journal's page, my-brain.zip.
// --address: how the page reaches the data (without it: pinned/). --watch works again after every save. --github writes the report in the form GitHub shows beside a file. A mistake in a note never stops the others.
import fs from "node:fs"; import path from "node:path"; import { pathToFileURL } from "node:url"
import { readFolder, giveAddresses, finder, lineOf } from "./vault.mjs"; import { toHtml, plain, pieceOf, withoutIds, sameHeading } from "./markdown.mjs"; import { esc } from "./safe.mjs"; import { INDEX, readKept, follow, givePlaces, newKept, writeKept } from "./memory.mjs"; import { writePageNotes } from "./from-page.mjs"; import { firstLine, countOf, partsOf, searchIn, writeTexts, writeJson, write } from "./data.mjs"; import { mediaOf } from "./media.mjs"; import { download } from "./download.mjs"; import { far } from "./tissue.mjs"
const HERE = import.meta.dirname, json = (f, other = {}) => { const p = path.join(HERE, f); return fs.existsSync(p) ? JSON.parse(fs.readFileSync(p, "utf8")) : other }
export const NOTES = path.join(HERE, "notes"), PINNED = path.join(HERE, "../../../live/main-page/inside/pinned")

/** from: the folder with the notes. to: where the data goes. kept: the file that remembers the places. -> { data, report, ... } */
export async function make({ from = NOTES, to = PINNED, kept: keptFile = path.join(to === PINNED ? HERE : to, "kept.json"), address = "pinned/" } = {}) {
  const report = [], say = (file, text, line) => { if (!report.some((r) => r.file === file && r.text === text)) report.push({ file, line, text }) }, islands = json("islands.json"), regions = json("places.json"), rights = json("rights.json"), kept = readKept(keptFile)
  fs.mkdirSync(to, { recursive: true }); const vault = readFolder(from, say), seen = follow(kept, vault); let shown = giveAddresses(vault, seen, say); const find = finder(vault, kept.moved), texts = new Map(), media = mediaOf({ root: from, address: address + "notes/", put: (n, d) => texts.set(n, d), old: path.join(to, "notes") })

  const unwritten = new Map() // links to notes that nobody has written yet, or that are still drafts: usual in Obsidian, no mistake

  // ---------- the texts ----------
  const journalOf = (dir) => { for (let f = vault.folders.get(dir); f; f = vault.folders.get(f.parent)) if (f.journal) return true; return false }
  for (const n of shown) { n.entry = !!n.date && journalOf(n.folder); if (n.entry) { n.slug = n.head.entry ? String(n.head.entry) : n.id; n.link = `/journal/${n.slug}/` } }
  /** one text, with everything that is shown inside it. chain: the notes around it, so that two notes that show each other come to an end */
  const render = (o, id, file, more = {}, chain = [], quiet = false) => { const tell = (text, piece) => quiet || say(file, text, lineOf(o.all, piece)), self = { id, say: tell, numbered: more.numbered, unwritten: (name) => quiet || (unwritten.get(name) ?? unwritten.set(name, new Set()).get(name)).add(file), note: (name, relative) => find.note(file, name, relative), file: (name, relative) => find.file(file, name, relative), media: (p, wish, piece) => media(p, wish, { grey: more.grey, say: (t) => tell(t, piece) }),
    async embed(other, heading) { const t = other ? shown.find((s) => s.id === other) : { id }; if (!t || chain.length > 2 || (other && (other === id || chain.includes(other)))) return null; const of = other ? t.en : o; if (!other && chain.includes(id + "#")) return null; const r = await render(of, t.id, other ? t.path : file, {}, [...chain, id, ...(other ? [] : [id + "#"])], true), piece = pieceOf(r, heading); return piece && withoutIds(piece).replace(/href="#~/g, `href="#note-${t.id}~`) } }; return toHtml(o.body, self) }
  for (const n of [...shown]) try {
    n.textEn = await render(n.en, n.id, n.path, { numbered: n.entry, grey: n.entry })
    n.links = [...new Set([...n.textEn.links, ...n.related.flatMap((r) => { const t = find.note(n.path, r); if (!t) say(n.path, `related: "${r}" points to nothing. Check the spelling`, lineOf(n.en.all, r)); return t?.id ? [t.id] : [] })])].filter((l) => l !== n.id)
  } catch (e) { say(n.path, `could not be shown and is left out for now. The reason: ${e.message}`); shown = shown.filter((o) => o !== n) }
  const ids = new Map(shown.map((n) => [n.id, n])); for (const n of shown) { n.links = n.links.filter((l) => ids.has(l)); n.near = new Set(n.links) } for (const n of shown) for (const l of n.links) ids.get(l).near.add(n.id)
  // links to a heading: which address it has is known only now
  const reach = (html, n) => html.replace(/href="#(?:note-([^"~/]+))?~([^"]*)"/g, (_, id, raw) => {
    const t = id ? ids.get(id) : n, words = decodeURIComponent(raw.replace(/&amp;/g, "&")), front = id ? `#note-${id}` : "#"; if (!t?.textEn) return `href="${front}"`; const to = words[0] === "^" ? t.textEn.blocks.get(words.slice(1)) : t.textEn.headings.find((h) => sameHeading(h.text) === sameHeading(words))?.id
    if (!to) say(n.path, `a link leads to "${words}" in ${t.path}, but that is not there. It leads to the beginning of the note`, lineOf(n.en.all, words)); return `href="${id ? front + (to ? "/" + to : "") : "#" + (to ?? "")}"` })
  for (const n of shown) n.textEn.html = reach(n.textEn.html, n)

  // ---------- topics and places. One box for a page; its headings are the contents of the page and no boxes ----------
  const folders = [...vault.folders.values()], has = new Set(); for (const n of shown) for (let f = vault.folders.get(n.folder); f; f = vault.folders.get(f.parent)) has.add(f); const order = Object.keys(kept.topics), rank = (t) => t.order ?? (order.includes(t.id) ? 1000 + order.indexOf(t.id) : 1e6)
  const topics = folders.filter((f) => has.has(f)).sort((a, b) => rank(a) - rank(b) || (a.name < b.name ? -1 : 1)).map((t) => ({ ...t, parent: t.parent && vault.folders.get(t.parent).id }))
  givePlaces({ topics, notes: shown }, kept, islands)

  // ---------- the files ----------
  // Every note and every folder says that it is English: the page around them may be German
  const back = (id) => shown.filter((o) => o.links.includes(id)).map((o) => o.id), search = {}, r2 = (v) => +v.toFixed(2), keep = (name, d) => { texts.set(`${name}.json`, JSON.stringify(d)); return `${address}notes/${name}.json` }
  const list = shown.map((n) => {
    const { html, headings } = n.textEn, line = n.en.line ?? firstLine(html) /* for the eye: one sentence */; n.lineShown = line || n.en.title; search[n.id] = { ...(n.tags.length && { tags: n.tags }), parts: searchIn(html, headings) }
    return { id: n.id, title: n.en.title, ...(short(n.en) && { short: short(n.en) }), topic: n.topic, x: r2(n.p[0]), y: r2(n.p[1]), z: r2(n.p[2]), size: n.entry || n.near.size > 3 ? 2 : 1, links: [...n.near], line: n.lineShown, kind: n.entry ? "entry" : n.head.page ? "page" : "note", ...(n.link && { link: n.link }), ...(n.date && { date: n.date }), lang: "en", words: countOf(plain(html)), file: keep(n.id, { html, headings, back: back(n.id) }) }
  })
  const place = (t) => (islands[t.id] && far(islands[t.id].at, t.p) < 0.1 ? regions[t.id]?.place : Object.values(regions).map((r) => [Math.min(...r.points.map((p) => far(p, t.p))), r.place]).sort((a, b) => a[0] - b[0]).find(([d]) => d < 3)?.[1])
  const folderList = []; for (const t of topics) { const mine = shown.filter((n) => n.topic === t.id), centre = [...mine].sort((a, b) => b.near.size - a.near.size || (a.id < b.id ? -1 : 1))[0], where = place(t); let page = { html: "", headings: [] }; if (t.en) try { const r = await render(t.en, "", t.en.path); page = { ...r, html: reach(r.html, { path: t.en.path, en: t.en }) } } catch (e) { say(t.en.path, `its words could not be shown: ${e.message}`) }
    const met = {}; for (const n of mine) for (const l of n.near) { const o = ids.get(l).topic; if (o !== t.id) met[o] = (met[o] ?? 0) + 1 } const links = Object.keys(met).sort((a, b) => met[b] - met[a] || (a < b ? -1 : 1))
    folderList.push({ id: t.id, name: t.name, lang: "en", ...(where && { place: where }), ...(regions[t.id]?.colour && { colour: regions[t.id].colour }), at: t.p.map(r2), ...(t.parent && { parent: t.parent }), ...(centre && { centre: centre.id }), count: mine.length, links, ...(t.line && { line: t.line }), file: keep(`topic-${t.id}`, { title: t.name, html: page.html, headings: page.headings, notes: mine.map((n) => n.id), links }) }) }
  const indexText = folderList.map((t) => `<h2 id="${t.id}">${esc(t.name)}</h2>${t.line ? `<p>${esc(t.line)}</p>` : ""}<ul>${list.filter((n) => n.topic === t.id).map((n) => `<li><a href="#note-${n.id}">${esc(n.title)}</a><br>${esc(n.line)}</li>`).join("")}</ul>`).join("")
  const zipped = await download({ root: from, index: vault.index, topics, notes: shown, find, rights }), front = vault.index.en, before = front ? reach((await render(front, "", front.path)).html, { path: front.path, en: front }) : ""
  const next = newKept(kept, { topics, notes: shown, waiting: new Set(vault.notes.filter((n) => n.draft || n.empty).map((n) => n.path)) })
  const data = { about: "Made by studio/assets/src/brain-notes/notes.mjs from the folder with the notes. Do not edit by hand. Millimetres.", index: { id: "index", title: "Index", at: INDEX, file: keep("index", { html: before + indexText, headings: folderList.map((t) => ({ id: t.id, text: t.name, level: 2 })), back: [] }), zip: { file: address + "my-brain.zip", bytes: zipped.data.length, notes: shown.length, pictures: zipped.pictures } }, topics: folderList, notes: list, moved: next.moved }
  const entries = shown.filter((n) => n.entry), journal = topics.find((t) => t.journal), bare = ({ x, y, z, topic, ...n }) => n
  const network = { about: "The journal's own index, its entries and all their headings. Made by notes.mjs.", index: { id: "index", title: journal?.name ?? "Journal" }, topics: [], notes: [...list.filter((n) => n.kind === "entry").map((n) => ({ ...bare(n), links: n.links.filter((l) => entries.some((e) => e.id === l)) })), ...entries.flatMap((n) => partsOf(n.textEn.html, { id: n.id, title: n.en.title, short: short(n.en) }, n.link).map(({ id, title, short, ...more }) => ({ id, title, ...(short && { short }), size: 1, links: [], ...more, lang: "en" })))] }
  writeTexts(to, "notes", texts); write(path.join(to, "my-brain.zip"), zipped.data); writeJson(path.join(to, "network.json"), network); writeJson(path.join(to, "search.json"), search); writeJson(path.join(to, "notes-real.json"), data); for (const old of ["notes-real-de.json", "search-de.json"]) fs.rmSync(path.join(to, old), { force: true }) /* from the time with two languages */; writeKept(keptFile, next)
  const drafts = vault.notes.filter((n) => n.draft)
  return { data, network, search, zip: zipped, report, unwritten: [...unwritten].map(([name, files]) => ({ name, files: [...files] })), drafts: drafts.map((n) => n.path), files: vault.notes.length, shown }
}
const short = (own) => (own.head?.headline && own.head.headline !== own.title ? String(own.head.headline) : undefined)

/** the report in plain words, for a person who only writes notes */
export function words({ data, report, unwritten, drafts, zip }) {
  const count = (k) => data.notes.filter((n) => n.kind === k).length, s = (n, one, many) => `${n} ${n === 1 ? one : many}`
  return [`${s(count("note"), "note", "notes")} and ${s(count("entry"), "journal entry", "journal entries")} in ${s(data.topics.length, "topic", "topics")} are in the brain${count("page") ? `, and ${s(count("page"), "screen", "screens")} of the main page` : ""}. The download holds ${s(zip.names.length, "file", "files")}.`,
    ...(report.length ? [`${s(report.length, "thing", "things")} to look at:`, ...report.map((r) => `  ${r.file}${r.line ? `, line ${r.line}` : ""}: ${r.text}${/[.!?"\]]$/.test(r.text) ? "" : "."}`)] : ["Nothing to repair."]),
    ...(unwritten.length ? [`Links to notes that are not here, so only their words are shown: ${unwritten.map((u) => `${u.name} (in ${u.files.length > 3 ? s(u.files.length, "note", "notes") : u.files.join(" and ")})`).join(", ")}. If one of these names is a slip of the pen, correct it.`] : []),
    ...(drafts.length ? [`Not shown, because they say "draft: true": ${drafts.join(", ")}.`] : [])]
}

if (process.argv[1] && import.meta.url === pathToFileURL(fs.realpathSync(process.argv[1])).href) {
  const args = process.argv.slice(2), opt = (k) => { const i = args.indexOf(k); return i < 0 ? undefined : args.splice(i, 2)[1] }, file_ = (k) => { const v = opt(k); return v && path.resolve(v) }, address = opt("--address"), to = file_("--to"), kept = file_("--kept"), file = file_("--report"), from = args.find((a) => !a.startsWith("--")), options = { ...(from && { from: path.resolve(from) }), ...(to && { to }), ...(kept && { kept }), ...(address && { address }) }
  const run = async () => { try { if (!from) writePageNotes(NOTES); const r = await make(options), text = words(r); console.log(text.join("\n")); if (file) fs.writeFileSync(file, `# The notes\n\n${text.map((l) => (l.startsWith("  ") ? "- " + l.trim() : l + "\n")).join("\n")}\n`); if (args.includes("--github")) for (const p of r.report) console.log(`::warning file=${path.relative(process.cwd(), path.join(options.from ?? NOTES, p.file))}${p.line ? `,line=${p.line}` : ""}::${p.text.replace(/%/g, "%25").replace(/\n/g, "%0A")}`) } catch (e) { console.error("Nothing was changed. The notes could not be made: " + e.message); process.exitCode = 1 } }
  await run()
  if (args.includes("--watch")) { console.log("Waiting for changes. Stop with Ctrl+C."); let timer, busy = Promise.resolve(); fs.watch(options.from ?? NOTES, { recursive: true }, (_, f) => { if (f && f.split(path.sep).some((p) => p.startsWith("."))) return; clearTimeout(timer); timer = setTimeout(() => (busy = busy.then(run)), 250) }) }
}
