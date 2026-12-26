// The last gate for the text of a note: only the tags and properties named here get through, and every tag is written new. So nothing in a note can run a program or load another page.
const TAGS = new Set("p br hr strong em b i del ins s u sub sup mark small abbr cite q code pre kbd samp var blockquote ul ol li h1 h2 h3 h4 h5 h6 a table caption thead tbody tfoot tr th td div span dl dt dd details summary section input".split(" ")), EMPTY = new Set(["br", "hr", "input"])
/** these go with everything inside them */
const GONE = /<(script|style|iframe|object|embed|applet|svg|math|template|noscript|noembed|noframes|frameset|xmp|plaintext|textarea|title|form|select|button|video|audio|canvas|portal)\b[\s\S]*?(?:<\/\1\s*>|$)/gi
const TAG = /<(\/?)([a-z][a-z0-9-]*)((?:\s+[^\s"'<>/=]+(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s"'=<>`]+))?)*)\s*\/?>/gi, PROPERTY = /([^\s"'<>/=]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g
export const asText = (t) => t.replace(/</g, "&lt;").replace(/>/g, "&gt;")
export const asValue = (v) => asText(String(v).replace(/&(?!#?\w+;)/g, "&amp;").replace(/"/g, "&quot;"))
/** plain words into HTML */
export const esc = (v) => asText(String(v).replace(/&/g, "&amp;").replace(/"/g, "&quot;"))
/** where a link of a note may lead: the web, a mail, a telephone, another note, a place in this text */
const GOAL = /^(https?:\/\/|mailto:|tel:|#)/i
/** property -> what its value must look like, for each tag */
const MAY = { span: { "data-thing": /^\d+$/, "data-block": /^[\w-]+$/, "data-callout": /^[\w-]+$/, "data-fold": /^[+-]$/ }, code: { class: /^language-[\w+#.-]+$/ }, th: { colspan: /^\d$/, rowspan: /^\d$/, style: /^text-align: (left|center|right)$/ }, td: { colspan: /^\d$/, rowspan: /^\d$/, style: /^text-align: (left|center|right)$/ }, ol: { start: /^\d{1,4}$/ }, li: { class: /^task-list-item$/, id: /^user-content-fn-[\w-]+$/ }, a: { id: /^user-content-fnref-[\w-]+$/ }, section: { class: /^footnotes$/ } }

export function safe(html) {
  // what stands inside something forbidden goes until nothing forbidden is left: taking one away can join two halves of another
  let src = html, was; do { was = src; src = src.replace(/<!--[\s\S]*?(?:-->|$)/g, "").replace(GONE, "") } while (src !== was)
  const open = []; let out = "", last = 0
  for (const m of src.matchAll(TAG)) {
    out += asText(src.slice(last, m.index)); last = m.index + m[0].length; const tag = m[2].toLowerCase(); if (!TAGS.has(tag)) continue
    if (m[1]) { const at = open.lastIndexOf(tag); while (at >= 0 && open.length > at) out += `</${open.pop()}>`; continue }
    const has = {}; for (const [, name, a, b, c] of m[3].matchAll(PROPERTY)) has[name.toLowerCase()] ??= a ?? b ?? c ?? ""
    const put = {}; for (const [name, good] of Object.entries(MAY[tag] ?? {})) if (good.test(has[name] ?? "")) put[name] = has[name]
    if (tag === "a") { if (!GOAL.test(has.href ?? "")) continue; put.href = has.href }
    if (tag === "input") { if ((has.type ?? "").toLowerCase() !== "checkbox") continue; put.type = "checkbox"; put.disabled = null; if ("checked" in has) put.checked = null }
    out += `<${tag}${Object.entries(put).map(([k, v]) => (v === null ? ` ${k}` : ` ${k}="${asValue(v)}"`)).join("")}>`; if (!EMPTY.has(tag)) open.push(tag)
  }
  out += asText(src.slice(last)); while (open.length) out += `</${open.pop()}>`; return out
}
