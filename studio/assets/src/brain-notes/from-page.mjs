// The words of the main page as notes: one for every screen, word for word, each with a link to its screen.
// The main page is the only place where they are written: studio/live/main-page/stage/index.html. notes.mjs calls this before it reads the folder, so a changed word arrives by itself. Do not edit these notes by hand.
import fs from "node:fs"; import path from "node:path"
const PAGE = path.join(import.meta.dirname, "../../../live/main-page/stage/index.html")
/** screen: the folder (topic) it belongs to, its address in the brain, small: the words above the headline are the name on the box, for they are short and clear alone, and the notes it is really connected with, besides the links in its words */
const SCREENS = {
  start: { topic: "About me", address: "start", related: ["HTW Berlin"] },
  concept: { small: true, topic: "Product", address: "concept", related: ["Product and design", "analysis"] },
  analysis: { small: true, topic: "Software engineering", address: "requirements", related: ["design"] },
  design: { small: true, topic: "Software engineering", address: "system-design", related: ["engineering"] },
  engineering: { small: true, topic: "Software engineering", address: "engineering", related: ["product"] },
  product: { small: true, topic: "Design", address: "user-experience", related: ["Product and design"] },
  infrastructure: { topic: "Infrastructure", address: "backbone", related: ["Linux and Docker", "HTW Berlin"] },
  minds: { small: true, topic: "Psychology", address: "minds", related: ["Introduction to Psychology"] },
  projects: { topic: "About me", address: "projects", related: [] },
  contact: { topic: "About me", address: "contact", related: ["start"] },
}
/** links that lead to something the brain has a note about */
const NOTES = [[/\/Mindboard$/, "Mindboard"], [/\/MasterMind$/, "SuperHirn"], [/\/Cardiovascular_Disease/, "Heart model"], [/^\/journal\/$/, "Large Language Mind"]]
const plain = (h) => h.replace(/<[^>]+>/g, " ").replace(/&nbsp;|\u00a0/g, " ").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&amp;/g, "&").replace(/\s+/g, " ").trim()
const link = (href, says) => { if (!says) return ""; const note = NOTES.find(([re]) => re.test(href))?.[1]; return note ? `[[${note}${note === says ? "" : "|" + says}]]` : `[${says}](${href})` }

/** one screen -> { title, kicker, body } */
function read(html, id) {
  const from = html.indexOf(`data-screen="${id}"`); if (from < 0) return null; const next = html.slice(from + 1).search(/data-screen="|<section\b|<\/main>/), all = html.slice(from, next < 0 ? undefined : from + 1 + next).replace(/<!--[\s\S]*?-->|<(svg|button|picture|canvas|script|nav)\b[\s\S]*?<\/\1>/g, "").replace(/<(p|div)\b[^>]*\s(?:aria-hidden="true"|hidden|role="(?:status|slider)")[^>]*>[\s\S]*?<\/\1>/g, "").replace(/<a\b[^>]*\sdata-open-head[^>]*>[\s\S]*?<\/a>/g, "")
  const body = []; let title = "", kicker = "", list = false
  for (const [whole, tag, , inner] of all.matchAll(/<(h1|h2|p|li|a)\b([^>]*)>([\s\S]*?)<\/\1>/g)) {
    if (tag[0] === "h") { title = plain(inner); continue } if (!title) { kicker ||= plain(inner); continue }
    const text = plain((tag === "a" ? whole : inner)
      .replace(/<a\b[^>]*?href="([^"]*)"[^>]*>\s*<b>([\s\S]*?)<\/b>([\s\S]*?)<\/a>/g, (_, href, name, says) => `${link(href, plain(name))}: ${plain(says)}`).replace(/<a\b[^>]*?href="([^"]*)"[^>]*>([\s\S]*?)<\/a>/g, (_, href, says) => ` ${link(href, plain(says))} `)
      .replace(/<b>([\s\S]*?)<\/b>((?:\s*<span[^>]*>[^<]*<\/span>)+)/g, (_, name, spans) => `**${plain(name)}:** ${[...spans.matchAll(/>([^<]*)</g)].map((m) => plain(m[1])).filter(Boolean).join(", ")}`).replace(/<b>([\s\S]*?)<\/b>/g, (_, name) => `**${plain(name)}:** `))
    if (text) { body.push((tag === "li" ? (list ? "\n- " : "\n\n- ") : "\n\n") + text); list = tag === "li" }
  }
  return title && { title, kicker, body: body.join("").replace(/(\]\]|\)) (?=\[)/g, "$1\n\n").trim() }
}
const fileName = (title) => title.replace(/[?:*"<>|/\\#^[\]]/g, "").trim()
const q = (s) => JSON.stringify(s)
/** -> Map(file -> text) */
export function pageNotes(html = fs.readFileSync(PAGE, "utf8")) {
  const out = new Map(), screens = Object.keys(SCREENS).map((id) => [id, read(html, id)]).filter(([, en]) => en), names = Object.fromEntries(screens.map(([id, en]) => [id, fileName(en.title)]))
  for (const [id, en] of screens) {
    const { topic, address, related, small } = SCREENS[id], name = small && en.kicker ? `headline: ${q(en.kicker)}\n` : "", about = "# These words come from the main page. Change them there, then they change here by themselves.\n"
    out.set(`${topic}/${names[id]}.md`, `---\n${about}${names[id] === en.title ? "" : `title: ${q(en.title)}\n`}${name}page: ${id}\naddress: ${address}\nlink: /#${id}\n${related.length ? `related:\n${related.map((r) => `  - "[[${names[r] ?? r}]]"\n`).join("")}` : ""}---\n\n${en.body}\n`)
  }
  return out
}
/** writes them into the folder. A note whose headline has changed gets its new name, and the file with the old one goes; its address stays */
export function writePageNotes(folder) {
  if (!fs.existsSync(PAGE)) return; const notes = pageNotes(); if (!notes.size) return
  for (const topic of new Set(Object.values(SCREENS).map((s) => s.topic))) { const dir = path.join(folder, topic); if (!fs.existsSync(dir)) continue; for (const f of fs.readdirSync(dir)) { if (!/\.md$/.test(f) || notes.has(`${topic}/${f}`)) continue; if (/^---\n# These words come from the main page\.[^\n]*\n(?:(?:title|headline):[^\n]*\n)*page: /.test(fs.readFileSync(path.join(dir, f), "utf8"))) fs.rmSync(path.join(dir, f)) } }
  for (const [f, text] of notes) { const to = path.join(folder, f); if (fs.existsSync(to) && fs.readFileSync(to, "utf8") === text) continue; fs.mkdirSync(path.dirname(to), { recursive: true }); fs.writeFileSync(to, text) }
}
