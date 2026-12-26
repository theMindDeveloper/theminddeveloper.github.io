// The one rule by which English HTML becomes German: used by german.js in the studio and by website/scripts/take-over.mjs for the site, so both show the same.
// german: studio/words/de.json. Every text between two tags is one key, written with plain spaces. missing: collects what has no German text; it stays English.
const SAID = /^(aria-(?:label|valuetext)|alt|title|placeholder|value|data-(?!(?:t|was|room|screen|from|test|wait)$)[\w-]+)$/ // the properties that hold words
const plain = (text) => text.replace(/&nbsp;|\u00a0/g, " ").replace(/\s+/g, " ").replace(/&amp;/g, "&").trim()
/** what must not be torn apart at the end of a line; a short last word never stands alone where the English has the same care */
const tie = (text, was) => { text = text.replace(/HTW Berlin|IEC \d+|\d s\b/g, (one) => one.replace(" ", "&nbsp;")); return /(&nbsp;|\u00a0)\S*$/.test(was.trimEnd()) ? text.replace(/ (\S{1,5})$/, "&nbsp;$1") : text }
export function translate(html, german, missing = new Set()) {
  const word = (was) => { const key = plain(was); if (!/\p{L}{2}/u.test(key) || key.includes("@") || german.same?.includes(key)) return was; const now = german[key]; if (now === undefined) { missing.add(key); return was } return was.match(/^\s*/)[0] + tie(now.replace(/&/g, "&amp;").replace(/</g, "&lt;"), was) + was.match(/\s*$/)[0] }
  // the headline: other lines, and the signs at other words
  html = html.replace(/<h1>[\s\S]*?<\/h1>/, (h) => { const signs = Object.fromEntries((h.match(/<svg[\s\S]*?<\/svg>/g) ?? []).map((s) => [s.match(/#i-([\w-]+)/)[1], s])); return `<h1>${german.headline.map((line) => `<span translate="no">${line.replace(/\{(\w+)\}/g, (_, name) => signs[name])}</span>`).join(" ")}</h1>` })
  let quiet = 0 // inside a script, a style or the ready headline
  return html.split(/(<!--[\s\S]*?-->|<[^>]*>)/).map((piece, i) => {
    if (i % 2 === 0) return quiet ? piece : word(piece)
    if (/^<(script|style|h1)\b/.test(piece)) quiet++; else if (/^<\/(script|style|h1)>/.test(piece)) quiet--
    if (/ hreflang="/.test(piece)) return piece.replace(/ aria-current="true"/, "").replace(/ hreflang="de"/, ' aria-current="true" hreflang="de"') // EN DE
    return piece.startsWith("<!--") ? piece : piece.replace(/ ([\w-]+)="([^"]*)"/g, (all, name, text) => (SAID.test(name) ? ` ${name}="${word(text).replace(/&nbsp;/g, " ").replace(/"/g, "&quot;")}"` : all))
  }).join("").replaceAll('<span translate="no">', "<span>")
}
