// The folder with the notes, as it lies there -> topics and notes. A folder is an index, a file is a note. Nothing here draws or writes.
// Every file is read by itself: a mistake in one never stops the others, it only stands in the report with its line and what to do.
import fs from "node:fs"; import path from "node:path"; import { yaml } from "./tools.mjs"; import { slugOf } from "./markdown.mjs"
const { posix } = path, key = (t) => t.normalize("NFC").trim().toLowerCase()
/** settings and deleted notes of Obsidian (.obsidian, .trash) are never read, and what begins with _ is no note */
const hiddenPlace = (p) => p.split("/").some((s) => s.startsWith(".")), aside = (p) => p.split("/").some((s) => s.startsWith("_"))
export const idOf = (name) => { const id = slugOf(name); if (id && !/[^\p{ASCII}\p{P}\p{S}\s]/u.test(name.replace(/ß/g, "ss").normalize("NFKD").replace(/\p{M}/gu, ""))) return id; let sum = 5381; for (const c of name.normalize("NFC")) sum = (sum * 33 + c.codePointAt(0)) >>> 0; return `${id || "note"}-${sum.toString(36)}` } // other alphabets have no letters left: a short number keeps the address its own
const list = (v) => (Array.isArray(v) ? v.flat(3) : typeof v === "string" ? v.split(",") : v == null ? [] : [v]).map((x) => String(x ?? "").trim().replace(/^#/, "")).filter(Boolean)

/** the lines between the two ---, and the text. A head that cannot be read is read line by line, as well as possible */
function open(text, say) {
  const t = text.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n"), m = /^\s*---[ \t]*\n([\s\S]*?)(?:^|\n)---[ \t]*(?:\n|$)/.exec(t); let head = {}, body = t, from = 1
  const byHand = (lines) => { for (const l of lines.split("\n")) { const o = /^([\w][\w -]*?)[ \t]*:[ \t]*(.*)$/.exec(l); if (o) { const v = o[2].trim().replace(/^(["'])([\s\S]*)\1$/, "$2"); head[o[1].toLowerCase()] = /^\[(?!\[).*\]$/.test(v) ? v.slice(1, -1).split(",").map((s) => s.trim().replace(/^(["'])(.*)\1$/, "$2")) : v } } }
  if (m) {
    body = t.slice(m[0].length); from = m[0].split("\n").length; const before = t.slice(0, t.indexOf("---")).split("\n").length
    try { const doc = yaml.parseDocument(m[1]); if (doc.errors.length) throw doc.errors[0]; const v = doc.toJS(); if (v && (typeof v !== "object" || Array.isArray(v))) throw Error("no names"); head = Object.fromEntries(Object.entries(v ?? {}).map(([k, x]) => [k.toLowerCase(), x])) }
    catch (e) { byHand(m[1]); say("the lines between the two --- have a mistake here. They were read as well as possible. Often a text with a colon needs quotes, like this: title: \"One: two\"", before + (e.linePos?.[0].line ?? 1)) }
  } else if (/^\s*---[ \t]*\n[ \t]*[\w-]+[ \t]*:/.test(t)) { const lines = t.trimStart().split("\n"); let n = 1; while (n < lines.length && /^\s*([\w-]+[ \t]*:|-\s|#)/.test(lines[n])) n++; byHand(lines.slice(1, n).join("\n")); body = lines.slice(n).join("\n"); from = n + 1; say("the head begins with --- and has no second --- below it. It was read as well as possible. Write a line with --- after the last property", 1) }
  return { head, body, from, all: t }
}
const yes = (v) => /^(true|yes|ja|1)$/i.test(String(v ?? "").trim()), said = (v) => (v == null || typeof v === "object" || !String(v).trim() ? undefined : String(v).trim())

/** report(file, text, line): line may be missing */
export function readFolder(root, report) {
  const files = [], notes = new Map(), folders = new Map(), others = []
  for (const f of fs.readdirSync(root, { recursive: true, withFileTypes: true })) if (f.isFile()) { const p = path.relative(root, path.join(f.parentPath, f.name)).split(path.sep).join("/"); if (!hiddenPlace(p)) files.push(p) } // links to places outside this folder are not followed
  files.sort((a, b) => a.split("/").length - b.split("/").length || (a < b ? -1 : 1))
  const read = (p) => { try { const buffer = fs.readFileSync(path.join(root, p)); if (buffer.includes(0)) throw Error("it is no text"); return open(buffer.toString("utf8"), (t, line) => report(p, t, line)) } catch (e) { report(p, `cannot be read: ${e.message}. It is left out`); return null } }
  for (const p of files) {
    const name = posix.basename(p); if (!/\.md$/i.test(p)) { if (!aside(p)) others.push(p.normalize("NFC")); continue }
    if (/^_index\.md$/i.test(name) && !aside(posix.dirname(p))) { const o = read(p); if (o) folders.set(posix.dirname(p), { ...o, path: p }); continue }
    if (aside(p)) continue
    if (/\.de\.md$/i.test(p)) { report(p, "ends in .de.md. The notes are in English only, so it is left out. Take it out of the folder"); continue }
    const o = read(p); if (o) notes.set(p.replace(/\.md$/i, "").normalize("NFC"), { ...o, path: p })
  }

  // ---------- the notes ----------
  const all = []
  for (const [own, en] of notes) {
    const p = en.path, say = (t, line) => report(p, t, line), h = en.head, name = posix.basename(own)
    const text = (o) => { let title = said(o.head.title), body = o.body; const first = /^\s*#{1,6}[ \t]+(.+?)[ \t]*#*[ \t]*(?:\n|$)/.exec(body); if (first && (!title || first[1].replace(/[*_`=]/g, "") === title)) { title ??= first[1].replace(/\[\[(?:[^\]|]*\|)?([^\]]*)\]\]/g, "$1").replace(/[*_`=]/g, ""); body = body.slice(first[0].length) } return { title: title ?? name, body, line: said(o.head.line) ?? said(o.head.summary), from: o.from, path: o.path, all: o.all, own: !!title, head: o.head } }
    const n = { path: p, name, folder: posix.dirname(own), head: h, en: text(en) }
    n.hidden = "publish" in h && !yes(h.publish) && key(String(h.publish)) !== "later" /* its name is private too */; n.draft = n.hidden || yes(h.draft) || key(String(h.publish ?? "")) === "later"
    n.empty = !n.en.body.trim(); if (n.empty && !n.draft) { say(en.all.trim() ? "has a head but no text yet, so it is not shown. Write something below the second ---" : "is empty, so it is no note yet. Write something into it and it appears") }
    n.names = [said(h.title), ...list(h.aliases), ...list(h.alias)].filter(Boolean); n.tags = [...list(h.tags), ...list(h.tag)]; n.old = list(h.old); n.address = said(h.address) && slugOf(said(h.address)); n.related = list(h.related).map((r) => r.replace(/^\[\[|\]\]$/g, "").split(/[|#]/)[0].trim())
    if (said(h.link)) { const l = said(h.link); if (/^https?:\/\//i.test(l) && URL.canParse(l)) n.link = l.replace(/["'<>`\s]/g, (c) => "%" + c.charCodeAt(0).toString(16)); else if (/^\/(?!\/)[\w./#-]*$/.test(l)) n.link = l; else say(`link: ${l} is no address. It needs to begin with https://. It is left out`, lineOf(en.all, "link:")) }
    if (h.date != null && String(h.date).trim()) { const d = new Date(h.date instanceof Date ? h.date : String(h.date).trim()); if (/^\d{4}-\d\d-\d\d/.test(h.date instanceof Date ? h.date.toISOString() : String(h.date).trim()) && !Number.isNaN(+d)) n.date = d.toISOString().slice(0, 10); else say(`date: ${h.date} is no date. Write it like this: 2026-12-26`, lineOf(en.all, "date:")) }
    all.push(n)
  }

  // ---------- the folders ----------
  const top = new Map(), of = (dir) => { if (dir === "." || top.has(dir)) return; of(posix.dirname(dir)); const own = folders.get(dir), h = own?.head ?? {}, name = posix.basename(dir), where = own?.path ?? dir + "/"; const at = list(h.at).map(Number); top.set(dir, { dir, path: where, parent: posix.dirname(dir) === "." ? null : posix.dirname(dir), name: said(h.title) ?? name, address: said(h.address) && slugOf(said(h.address)), order: Number.isFinite(+h.order) && h.order !== null && h.order !== "" ? +h.order : undefined, line: said(h.line), journal: yes(h.journal), old: list(h.old), at: at.length === 3 && at.every(Number.isFinite) ? at : undefined, en: own?.body.trim() ? own : null }) }
  for (const n of all) if (n.folder !== ".") of(n.folder)
  for (const dir of folders.keys()) if (dir !== "." && !top.has(dir)) report(folders.get(dir).path, "this folder has no note yet, so its topic is not shown. Put a note into it")
  for (const n of all) if (n.folder === "." && !n.draft && !n.empty) { report(n.path, "lies in no folder, so it has no topic and is not shown. Move it into one of the folders, or make a new one for it"); n.empty = true }
  const root_ = folders.get("."), index = { en: root_?.body.trim() ? root_ : null, path: root_?.path }
  return { notes: all, folders: top, files: others, index }
}
/** the line of a file where this piece of text stands */
export const lineOf = (all, piece) => { if (!piece) return; const at = all.indexOf(piece); return at < 0 ? undefined : all.slice(0, at).split("\n").length }

/** gives every topic and note its address. seen: path -> address from last time, so that an address stays while the file stays */
export function giveAddresses({ notes, folders }, seen, report) {
  const used = new Map([["index", "the index"], ["topic", "the index pages"]]), topics = new Map()
  for (const f of folders.values()) { const own = f.address ?? seen.topics?.[f.dir] ?? idOf(posix.basename(f.dir)); let id = own; for (let n = 2; topics.has(id) || id === "index"; n++) id = f.parent && n === 2 ? idOf(f.dir.replaceAll("/", " ")) : `${own}-${n}`; f.id = id; topics.set(id, f); used.set(`topic-${id}`, "the index page of a folder") }
  const shown = notes.filter((n) => !n.draft && !n.empty), first = (n) => (n.address ? 0 : seen.notes?.[n.path] ? 1 : 2) // who has an address keeps it, a new file makes room
  for (const n of [...shown].sort((a, b) => first(a) - first(b))) {
    const own = n.address ?? seen.notes?.[n.path] ?? idOf(n.name); let id = own; if (used.has(id)) id = idOf(`${n.folder.split("/").pop()} ${n.name}`); for (let k = 2; used.has(id); k++) id = `${own}-${k}`
    if (id !== own) report(n.path, `has the same ${n.address ? "address" : "name"} as ${used.get(own)}. Its own address is now "${id}". In a link, write the folder too: [[${n.path.replace(/\.md$/i, "")}]]`)
    used.set(id, n.path); n.id = id
  }
  for (const n of shown) n.topic = folders.get(n.folder).id
  return shown
}

/** finds what a link means, as Obsidian does: the path or the end of it, the name of the file; then the title and the aliases, then an old address */
export function finder({ notes, files }, moved = {}) {
  const ends = (p) => p.split("/").map((_, i, s) => key(s.slice(i).join("/"))), index = (items, names) => { const m = new Map(); for (const i of items) for (const k of new Set(names(i))) (m.get(k) ?? m.set(k, []).get(k)).push(i); return m }
  const where = (n) => posix.join(n.folder, n.name), ranks = [index(notes, (n) => ends(where(n))), index(notes, (n) => n.names.map(key)), index(notes.filter((n) => n.id), (n) => [n.id, ...n.old.map(key)])], names = index(files, ends)
  const near = (from, found, at) => found.find((o) => posix.dirname(at(o)) === posix.dirname(from)) ?? found[0], tries = (from, name, relative) => { const clean = name.replace(/^(\.?\/)+/, ""), here = posix.normalize(posix.join(posix.dirname(from), name)); return (relative || name.startsWith(".") ? [here, clean] : [clean]).map(key) }
  return {
    note(from, name, relative) { const wanted = tries(from, name.replace(/\.md$/i, ""), relative); for (const r of ranks) for (const w of wanted) { const f = r.get(w); if (!f) continue; const n = near(from, f.some((o) => o.id) ? f.filter((o) => o.id) : f, where); return n.id ? { id: n.id, title: n.en.title, note: n } : n.hidden ? { secret: true } : { words: true } } const id = moved[idOf(name)]; const n = id && notes.find((o) => o.id === id); return n ? { id, title: n.en.title, note: n } : null },
    file(from, name, relative) { for (const w of tries(from, name, relative)) { const f = names.get(w); if (f) return near(from, f, (o) => o) } return null },
  }
}
