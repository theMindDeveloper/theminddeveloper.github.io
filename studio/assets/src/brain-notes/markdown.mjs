// The text of an Obsidian note -> safe HTML in the forms the reading place knows (docs/5-adding-notes.md, 12:52).
// It never throws because of a text: what cannot be shown is left out and named, with what to do about it.
// Whatever is made here and not by the writer (pictures, films, formulas, embedded notes) waits as a "thing" with a number while the text goes through safe.mjs, and comes in afterwards.
import { markdownToHtml, katex } from "./tools.mjs"; import { safe, esc, asValue } from "./safe.mjs"
export const PICTURE = /\.(avif|gif|jpe?g|png|svg|tiff?|webp|bmp)$/i, FILM = /\.(mp4|webm|ogv|mov|m4v)$/i, SOUND = /\.(mp3|m4a|wav|ogg|oga|flac|opus|aac)$/i, PAPER = /\.pdf$/i
const OUTSIDE = /^(https?:|mailto:|tel:)/i, FENCE = /^((?:[ \t]*>)*[ \t]*(?:(?:[-*+]|\d+[.)])[ \t]+)*)(`{3,}|~{3,})([^\n]*)$/
/** these blocks are little programs for Obsidian. The others, such as mermaid, are shown as what they are: text */
const LIVE = /^(dataview|dataviewjs|query|tasks|button|base|templater)$/i
const SPECIAL = /[\\`*_[\]<>~#|$&=]/g, escape = (t) => t.replace(SPECIAL, "\\$&"), decode = (p) => { try { return decodeURIComponent(p) } catch { return p } }
/** headings are found by their words: without signs, capitals and what stands between */
export const sameHeading = (t) => t.normalize("NFKC").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim()
export const slugOf = (t) => t.replace(/ß/g, "ss").normalize("NFKD").replace(/\p{M}/gu, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "")

/** takes out what must not be touched (code, formulas) and what must not be shown (comments) */
function takeOut(source, say, hidden = () => {}) {
  const code = [], formulas = []; let text = "", i = 0, blank = true, inList = false
  const keep = (piece) => (text += `\uE000${code.push(piece) - 1}\uE001`)
  const formula = (latex, block) => { const line = text.slice(text.lastIndexOf("\n") + 1); let f = latex; if (/^[ \t]*>/.test(line)) f = f.replace(/\n[ \t]*(?:>[ \t]?)+/g, "\n"); if (/^[ \t]*\|/.test(line)) f = f.replace(/\\\|/g, "|"); text += `\uE003${formulas.push({ latex: f, raw: latex, block }) - 1}\uE004` }
  const skip = (end, from) => { const at = source.indexOf(end, from); if (at < 0) say(`"${source.slice(i, from)}" is opened here and never closed, so everything after it is left out. Close it with "${end}"`, source.slice(i, i + 40)); hidden(i); i = at < 0 ? source.length : at + end.length }
  while (i < source.length) {
    if (i === 0 || source[i - 1] === "\n") {
      const stop = source.indexOf("\n", i), line = source.slice(i, stop < 0 ? undefined : stop), fence = FENCE.exec(line)
      if (fence && !(fence[2][0] === "`" && fence[3].includes("`"))) {
        const closing = new RegExp(`\\n[ \\t>]*${fence[2][0]}{${fence[2].length},}[ \\t]*(?=\\n|$)`, "g"); closing.lastIndex = i + line.length; const end = closing.exec(source) ? closing.lastIndex : source.length, language = fence[3].trim().split(/[\s{]/)[0]; text += fence[1]
        if (LIVE.test(language)) say(`a block of the kind "${language}" only works inside Obsidian. It is left out`, line); else keep(source.slice(i + fence[1].length, end))
        i = end; blank = false; continue
      }
      if (blank && !inList && /^( {4}|\t)\s*\S/.test(line)) { keep(line); i += line.length; if (source[i] === "\n") { i++; text += "\n" } continue }
      if (!line.trim()) blank = true; else { blank = false; if (!/^\s/.test(line)) inList = /^([-*+]|\d+[.)])\s/.test(line) }
    }
    const four = source.slice(i, i + 4)
    if (four[0] === "\\" && four.length > 1) { text += four.slice(0, 2); i += 2 }
    else if (four[0] === "`") { const ticks = /^`+/.exec(source.slice(i))[0], paragraph = source.slice(i).split(/\n[ \t]*\n/, 1)[0], span = new RegExp(`^${ticks}(?!\`)[\\s\\S]*?[^\`]${ticks}(?!\`)`).exec(paragraph); if (span) keep(span[0]); else text += ticks; i += (span?.[0] ?? ticks).length }
    else if (four.startsWith("%%")) skip("%%", i + 2)
    else if (four === "<!--") skip("-->", i + 4)
    else if (four.startsWith("$$")) { const block = /^\$\$((?:\\[\s\S]|[^\\$]|\$(?!\$))+)\$\$/.exec(source.slice(i)); if (block?.[1].trim()) formula(block[1], true); else text += "$$"; i += block?.[1].trim() ? block[0].length : 2 }
    else if (four[0] === "$") { const line = source.slice(i).split("\n", 1)[0], one = /^\$(?!\s)((?:\\.|[^\\$])+?)(?<!\s)\$(?!\d)/.exec(line); if (one) formula(one[1], false); else text += "$"; i += one?.[0].length ?? 1 } // "$5 and $10" is money, as in Obsidian
    else { text += four[0]; i++ }
  }
  return { text, formulas, putBack: (t) => t.replace(/\uE000(\d+)\uE001/g, (_, n) => code[n]) }
}

/** the places of all comments, which nobody sees on the site. */
export function commentsIn(source) { const found = [], s = source.replace(/\r\n?/g, "\n"); takeOut(s, () => {}, (at) => found.push(s.slice(0, at).split("\n").length)); return found }

/** MathML, which the browser draws by itself. A formula with a mistake shows its source */
function drawFormula({ latex, block }, say) {
  const tex = latex.replace(/%%[\s\S]*?%%/g, "").replace(/(?<!\\)((?:\\\\)*)%.*$/gm, "$1").trim()
  try { return katex.renderToString(tex, { output: "mathml", displayMode: block, throwOnError: true, strict: "ignore", trust: false }).replace(/<annotation\b[\s\S]*?<\/annotation>/g, "").replace(/^<span class="katex">([\s\S]*)<\/span>$/, "$1").replace(/^<math\b/, `<math style="font-family:'STIX Two Math','Cambria Math','Latin Modern Math','Noto Sans Math',math"`).replace(/<mtd(?=>)/g, '<mtd style="padding:.5ex .4em"') }
  catch (e) { say(`the formula ${tex.replace(/\s+/g, " ").slice(0, 60)} has a mistake, so its source is shown: ${String(e.message ?? e).replace(/^KaTeX parse error: /, "").replace(/[\u0332\s]+/g, " ")}`, latex.trim().split("\n")[0]); return `<code>${esc(tex)}</code>` }
}

/** goes over every <tag>…</tag> with everything inside it, the inner ones first. to(inner, whole) gives what stands there instead */
function each(html, tag, to) {
  const marks = new RegExp(`<${tag}(?=[\\s>])[^>]*>|</${tag}>`, "g"), stack = [{ out: "" }]; let last = 0
  for (const m of html.matchAll(marks)) { const top = stack.at(-1); top.out += html.slice(last, m.index); last = m.index + m[0].length; if (m[0][1] !== "/") stack.push({ tag: m[0], out: "" }); else if (stack.length > 1) { const one = stack.pop(); stack.at(-1).out += to(one.out, one.tag) } else top.out += m[0] }
  stack.at(-1).out += html.slice(last); while (stack.length > 1) { const one = stack.pop(); stack.at(-1).out += one.tag + one.out } return stack[0].out
}

const ADDRESS = String.raw`(<[^<>\n]+>|(?:[^()\s]|\([^()\s]*\))+)(?:[ \t]+(?:"[^"\n]*"|'[^'\n]*'))?`
const LINKS = new RegExp(String.raw`(!?)(?<!\\)\[\[([^\[\]\n]+)\]\]|(!?)(?<!\\)\[((?:[^\[\]]|\[[^\[\]]*\])*)\]\(${ADDRESS}\)`, "g")
const size = (t) => { const m = /^(\d{1,4})(?:x(\d{1,4}))?$/.exec(t.trim()); return m && { width: +m[1], height: m[2] && +m[2] } }

/**
 * around: { note(name, relative) -> { id, title } | { words: true } (only its words) | { secret: true } | null, file(name, relative) -> path | null,
 *   media(path, wish) -> { src, width, height } | null, embed(id, heading, block) -> html | null, say(text, piece), numbered: headings get the addresses of the journal }
 * -> { html, headings: [{ id, text, level }], links: [ids], tags, blocks }
 */
export async function toHtml(source, around) {
  const { say } = around, links = new Set(), tags = new Set(), things = [], waits = [], { text, formulas, putBack } = takeOut(source.replace(/\r\n?/g, "\n").replace(/[\uE000-\uE004]/g, ""), say)
  const thing = (t) => `<span data-thing="${things.push(t) - 1}"></span>`, later = (t, make) => { waits.push(async () => Object.assign(t, await make())); return thing(t) }
  const media = (path, name, words, whole) => {
    const wish = size(words) ?? (words.includes("|") ? size(words.slice(words.lastIndexOf("|") + 1)) : null), alt = size(words) ? "" : wish ? words.slice(0, words.lastIndexOf("|")).trim() : words.trim(), sized = (m) => (m.width ? ` width="${m.width}" height="${m.height}"` : "")
    if (PICTURE.test(path)) return later({ kind: "picture" }, async () => { const m = await around.media(path, wish, whole); if (!m) return { html: "" }; if (!alt) say(`${whole}: this picture has no words for people who cannot see it. Write them behind a line: ![[${name}|what the picture shows]]`, whole); const img = `<img src="${asValue(m.src)}"${sized(m)} alt="${esc(alt)}" loading="lazy">`; return { html: m.phone ? `<picture><source media="(max-width: 639px)" srcset="${asValue(m.phone.src)}"${sized(m.phone)}>${img}</picture>` : img } })
    if (FILM.test(path) || SOUND.test(path)) return later({ kind: "block" }, async () => { const m = await around.media(path, wish, whole), kind = FILM.test(path) ? "video" : "audio", label = esc(alt || name.split("/").pop().replace(/\.\w+$/, "")); return { html: m ? `<${kind} controls preload="${kind === "video" && !m.width ? "metadata" : "none"}" src="${asValue(m.src)}"${kind === "video" ? sized(m) + " playsinline" : ""} aria-label="${label}"></${kind}>` : "" } })
    return later({ kind: "inline" }, async () => { const m = await around.media(path, null, whole); return { html: m ? `<a class="file" href="${asValue(m.src)}">${esc(alt || name.split("/").pop())}</a>` : esc(alt || name) } })
  }
  const isFile = (n) => PICTURE.test(n) || FILM.test(n) || SOUND.test(n) || PAPER.test(n), missing = (whole, name) => (say(`${whole}: this file is not in the notes folder. It is left out. Put it there, for example into a folder "pictures", or check its name`, whole), "")
  /** heading: words of a heading, or ^block. Which address it has is known only when all texts are ready, so its words wait in the address */
  const goal = (id, heading) => `#${id ? "note-" + id : ""}${heading ? `~${encodeURIComponent(heading).replace(/[()'*!]/g, (c) => "%" + c.charCodeAt(0).toString(16))}` : ""}`
  const link = (name, heading, words, whole, relative) => {
    const t = around.note(name, relative), spoken = name.split("/").pop().replace(/\.md$/i, "")
    if (t?.id) { links.add(t.id); return `[${words || escape(t.title + (heading && heading[0] !== "^" ? ` > ${heading}` : ""))}](${goal(t.id, heading)})` }
    if (t?.words) return words || escape(spoken)
    if (t?.secret) { say(`${whole} points to a note that is not public. Only words are shown`, whole); return words && sameHeading(words) !== sameHeading(spoken) ? words : "a private note" }
    if (around.unwritten?.(name)) return words || escape(spoken)
    say(`${whole} points to nothing. Only the words are shown. Check the spelling, or add the note`, whole); return words || escape(spoken)
  }
  let t = text.replace(LINKS, (whole, embed, inner, bang, words, address) => {
    const shown = putBack(whole)
    if (inner !== undefined) {
      const [target, ...rest] = inner.split(/\\?\|/), [name, ...path] = target.trim().split("#").map((s) => s.trim()), said = rest.join("|").trim(), heading = path.filter(Boolean).pop()
      if (isFile(name)) { const at = around.file(name, false); return at ? media(at, name, said, shown) : missing(shown, name) }
      if (embed) {
        const to = name ? around.note(name, false) : { id: "" }; if (!to || to.id === undefined) return link(name, heading, said || undefined, shown, false); if (to.id) links.add(to.id)
        return later({ kind: "block", last: true }, async () => { const html = await around.embed(to.id, heading); if (html === null) say(`${shown}: this part is not found in the note, or two notes show each other. Only a link is shown`, shown); return { html: html === null ? `<p><a href="${goal(to.id, heading)}">${esc(to.title ?? heading)}</a></p>` : `<div class="embed" data-note="${to.id || around.id}">${html}</div>` } })
      }
      if (!name) return heading ? `[${said || escape(heading.replace(/^\^/, ""))}](${goal("", heading)})` : said
      return link(name, heading, said || undefined, shown, false)
    }
    const to = address.replace(/^<|>$/g, "")
    if (OUTSIDE.test(to)) { if (!bang) return whole; const own = around.file(decode(to.replace(/[?#].*$/, "")).split("/").pop(), false); if (own) return media(own, own, words, shown); say(`${shown}: a picture from another website is left out, because it would tell that website who reads the note. Put the file into the notes folder`, shown); return "" }
    const [file, hash] = decode(to).split("#"); if (!file) return `[${words}](${goal("", hash)})`
    if (bang || isFile(file)) { const at = around.file(file, true); return at ? media(at, file, words, shown) : missing(shown, file) }
    if (/\.md$/i.test(file) || !/\.\w+$/.test(file)) return link(file, hash, words, shown, true)
    say(`${shown}: this kind of file is not shown on the site. Only the words are shown`, shown); return words
  })
  const foot = []; t = t
    .replace(/^((?:[ \t]*>)+)[ \t]*\[!([\w-]+)[^\]\n]*\]([+-]?)[ \t]*(.*)$/gm, (_, quote, kind, fold, title) => `${quote} <span data-callout="${kind.toLowerCase()}"${fold ? ` data-fold="${fold}"` : ""}>${title.trim()}</span>\n${quote}`)
    .replace(/==(?=[^\s=])([^\n]*?[^\s=])==/g, "<mark>$1</mark>")
    .replace(/\^\[((?:[^\[\]\n]|\[[^\[\]\n]*\])+)\]/g, (_, says) => `[^here-${foot.push(says)}]`)
    .replace(/[ \t]+\^([a-zA-Z0-9-]+)[ \t]*$/gm, (_, id) => `<span data-block="${id}"></span>`).replace(/^\^([a-zA-Z0-9-]+)[ \t]*$/gm, (_, id) => `<span data-block="${id}"></span>`)
    .replace(/(^|\s)#([\p{L}\p{N}_/-]*[\p{L}_][\p{L}\p{N}_/-]*)/gmu, (_, before, tag) => (tags.add(tag), `${before}\uE002${tag}\uE002`)).replace(/^[ \t]*(?:\uE002[^\uE002\n]+\uE002[ \t,]*)+$/gm, "").replace(/\uE002/g, "") // a line of nothing but tags is no text
    .replace(/\uE003(\d+)\uE004/g, (_, n) => thing({ kind: formulas[n].block ? "formula" : "inline", html: drawFormula(formulas[n], say) }))
  if (foot.length) t += "\n\n" + foot.map((says, i) => `[^here-${i + 1}]: ${says}`).join("\n")
  await Promise.all(waits.map((w) => w()))
  const raw = markdownToHtml(putBack(t), { features: { gfm: true, math: false, smartPunctuation: { dashes: false } } }).html
  if (/<(script|iframe|style|form|object|embed|video|audio|svg)\b/i.test(raw)) say("a part written in HTML that could run a program or load another page is left out", (/<(script|iframe|style|form|object|embed|video|audio|svg)\b/i.exec(source) ?? [""])[0]); if (/<img\b/i.test(raw)) say("a picture written in HTML is left out. Write it as ![[picture.png|what it shows]]", "<img")
  let html = safe(raw); if (around.numbered) html = html.replace(/<hr>\n?/g, "") // the journal has none either

  // ---------- the forms of the reading place ----------
  html = each(html, "blockquote", (inner, tag) => { const m = /^\s*<p><span data-callout="([\w-]+)"(?: data-fold="([+-])")?>([\s\S]*?)<\/span>\s*<\/p>/.exec(inner); if (!m) return `${tag}${inner}</blockquote>`; const [all, kind, fold, title] = m, name = title.trim() || kind[0].toUpperCase() + kind.slice(1).replaceAll("-", " "), body = inner.slice(all.length).trim(); return fold ? `<details class="callout" data-kind="${kind}"${fold === "+" ? " open" : ""}><summary>${name}</summary>${body}</details>` : `<aside class="callout" data-kind="${kind}"><p class="callout-title">${name}</p>${body}</aside>` })
  html = html.replace(/<span data-callout="[^"]*"[^>]*>([\s\S]*?)<\/span>/g, "$1")
    .replace(/<pre><code class="language-([^"]+)">/g, '<pre data-lang="$1"><code>').replace(/<code class="[^"]*">/g, "<code>").replace(/<table>/g, '<div class="table"><table>').replace(/<\/table>/g, "</table></div>").replace(/<li class="task-list-item">/g, '<li class="task">')
    .replace(/<section class="footnotes"><h2>[^<]*<\/h2>/g, '<section class="footnotes">').replace(/(id="|href="#)user-content-(fn(?:ref)?-)/g, "$1$2")
  // a paragraph that holds more than words: pictures become figures, films, formulas and embedded notes stand on their own
  const ONE = /<span data-thing="(\d+)"><\/span>/g
  // a large formula in the middle of a sentence stays in its line
  html = html.replace(/([^\n>]|<\/(?:em|strong|code|a|mark)>)([ \t]*)<span data-thing="(\d+)"><\/span>|<span data-thing="(\d+)"><\/span>(?=[ \t]*[^\s<])/g, (whole, before = "", gap = "", n, m) => { const o = things[n ?? m]; if (o.kind === "formula") { o.kind = "inline"; o.html = o.html.replace(' display="block"', "") } return whole })
  html = html.replace(/<p>((?:(?!<\/p>)[\s\S])*?<span data-thing="\d+"><\/span>(?:(?!<\/p>)[\s\S])*)<\/p>/g, (whole, inner) => {
    const own = [...inner.matchAll(ONE)].map((m) => things[m[1]]); if (!own.some((o) => o.kind !== "inline")) return whole
    const rest = inner.replace(ONE, "").replace(/<br>/g, "").trim(), says = /^<em>([\s\S]*)<\/em>$/.exec(rest)
    if (own.every((o) => o.kind === "picture") && (!rest || says)) { const pictures = own.map((o) => o.html).filter(Boolean); return pictures.length ? `<figure${pictures.length > 1 ? ' class="row"' : ""}>${pictures.join("")}${says ? `<figcaption>${says[1]}</figcaption>` : ""}</figure>` : says ? `<p>${rest}</p>` : "" }
    return inner.split(/(<span data-thing="\d+"><\/span>)/).reduce((out, piece) => { const n = /^<span data-thing="(\d+)">/.exec(piece)?.[1], o = n && things[n]; if (o && (o.kind === "block" || o.kind === "formula")) out.push(o.kind === "formula" ? `<div class="formula">${o.html}</div>` : o.last ? piece : o.html, ""); else out[out.length - 1] += piece; return out }, [""]).map((p, i) => (i % 2 ? p : p.replace(/^(\s|<br>)+|(\s|<br>)+$/g, "") ? `<p>${p.trim()}</p>` : "")).join("")
  }).replace(ONE, (whole, n) => (things[n].last ? whole : things[n].kind === "formula" ? `<span class="formula">${things[n].html}</span>` : things[n].html))
  // headings: the largest of the text is h2, each with an address
  const levels = [...html.matchAll(/<h([1-6])>/g)].map((m) => +m[1]), up = 2 - Math.min(...levels), headings = [], used = new Set(); let section = 0, part = 0
  html = html.replace(/<h([1-6])>([\s\S]*?)<\/h\1>/g, (_, l, inner) => {
    const level = Math.min(5, +l + up), says = plain(inner); if (!says) return ""; let id = around.numbered ? (level === 2 ? `section-${++section}` : `part-${++part}`) : slugOf(says).split("-").slice(0, 10).join("-") || `part-${++part}`; for (let n = 2, own = id; used.has(id); n++) id = `${own}-${n}`; used.add(id)
    headings.push({ id, text: says, level }); return `<h${level} id="${id}">${inner}</h${level}>`
  })
  // ^block: the paragraph, line or heading before the mark gets the address
  const blocks = new Map(); for (let m; (m = /<span data-block="([\w-]+)"><\/span>/.exec(html)); ) { let from = -1, tag; for (const o of html.slice(0, m.index).matchAll(/<(p|li|h[2-5]|blockquote|div class="table")(?=[ >])/g)) { from = o.index; tag = o[0] } const own = from >= 0 && /^<[^>]*\sid="([^"]+)"/.exec(html.slice(from))?.[1]; html = html.slice(0, m.index) + html.slice(m.index + m[0].length); if (from < 0) continue; if (own) blocks.set(m[1], own); else { html = html.slice(0, from) + tag + ` id="block-${m[1]}"` + html.slice(from + tag.length); blocks.set(m[1], `block-${m[1]}`) } }
  html = html.replace(/<p[^>]*>\s*<\/p>/g, "").replace(ONE, (_, n) => things[n].html) // embedded notes come last, with headings of their own
  return { html: html.trim(), headings, links: [...links], tags: [...tags], blocks }
}

const NAMED = { amp: "&", lt: "<", gt: ">", quot: '"', nbsp: " " }
/** what a reader reads, without tags */
export const plain = (html) => html.replace(/<(?:br|hr)\b[^>]*>|<\/(?:p|li|h[1-6]|td|th|tr|pre|div|blockquote|figcaption|figure|aside|summary|section|dt|dd)>/g, " $& ").replace(/<[^>]+>/g, "").replace(/&(?:#(\d+)|#x([\da-f]+)|(\w+));/gi, (all, d, h, n) => (d || h ? String.fromCodePoint(d ? +d : parseInt(h, 16)) : (NAMED[n] ?? all))).replace(/\s+/g, " ").trim()

/** one part of a finished text: what stands under a heading, or a ^block. null: not there */
export function pieceOf({ html, headings, blocks }, wanted) {
  if (!wanted) return html; const block = wanted[0] === "^" && blocks.get(wanted.slice(1)), id = block || headings.find((h) => sameHeading(h.text) === sameHeading(wanted))?.id; if (!id) return null
  const m = new RegExp(`<(p|li|h[2-5]|blockquote|div)[^>]* id="${id}"[^>]*>`).exec(html); if (!m) return null; const rest = html.slice(m.index)
  if (/^h/.test(m[1])) { const next = [...rest.matchAll(/<h([2-5]) id/g)].slice(1).find((n) => +n[1] <= +m[1][1]); return rest.slice(0, next?.index) }
  let deep = 0; for (const o of rest.matchAll(new RegExp(`<(/?)${m[1]}(?=[\\s>])[^>]*>`, "g"))) { deep += o[1] ? -1 : 1; if (!deep) { const one = rest.slice(0, o.index + o[0].length); return m[1] === "li" ? `<ul>${one}</ul>` : one } } return null
}
/** a text inside another one brings no addresses of its own */
export const withoutIds = (html) => html.replace(/<a [^>]*href="#fn(?:ref)?-[^"]*"[^>]*>([\s\S]*?)<\/a>/g, (_, t) => (/^↩/.test(plain(t)) ? "" : t)).replace(/(<[a-z][^>]*?) id="[^"]*"/g, "$1")

/** the same text for somebody else's Obsidian: links that lead to something public stay links, everything else becomes its words. Comments go */
export function forDownload(source, { note, file }) {
  const { text, formulas, putBack } = takeOut(source.replace(/\r\n?/g, "\n").replace(/[\uE000-\uE004]/g, ""), () => {}), isFile = (n) => PICTURE.test(n) || FILM.test(n) || SOUND.test(n) || PAPER.test(n)
  const t = text.replace(LINKS, (whole, embed, inner, bang, words, address) => {
    if (inner !== undefined) { const [target, ...rest] = inner.split(/\\?\|/), [name, ...path] = target.trim().split("#"), said = rest.join("|"); if (!name.trim()) return whole; if (isFile(name)) return file(name.trim(), false) ? whole : ""; const n = note(name.trim(), false); if (!n) return said || name.split("/").pop().trim(); return n.same ? whole : `${embed}[[${[n.name, ...path].join("#")}${said ? "|" + said : embed ? "" : "|" + name.split("/").pop().trim()}]]` }
    const to = address.replace(/^<|>$/g, ""); if (OUTSIDE.test(to)) { if (!bang) return whole; const own = decode(to.replace(/[?#].*$/, "")).split("/").pop(), at = file(own, false); return at ? `![[${own}${words ? "|" + words : ""}]]` : "" } if (to[0] === "#") return whole
    const [f] = decode(to).split("#"); if (bang || isFile(f)) return file(f, true) ? whole : words && !bang ? words : ""; return note(f, true) ? whole : words
  }).replace(/\uE003(\d+)\uE004/g, (_, n) => (formulas[n].block ? `$$${formulas[n].raw}$$` : `$${formulas[n].raw}$`))
  return putBack(t).replace(/\n{3,}/g, "\n\n")
}
