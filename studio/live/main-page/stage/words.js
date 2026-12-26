// The words that scripts write themselves, in the language of the page. Whatever stands in index.html is translated there and needs nothing here.
//   import { t } from "../words.js"            in a screen; in the 3D brain: from "/stage/words.js"
//   t("Loading")                               "Loading" on the English page, "Lädt" on the German one
//   t("Loading {n}%", { n: 12 })               a value goes in where its name stands
// The German text goes into studio/words/de.json, with the English one as its key. Without one the English stays, and take-over.mjs names it.
// The visitor may change the language at any time (language.js). A text or a label that t() has written into the page changes by itself; whoever draws one asks t() again each time.
let words = JSON.parse(document.getElementById("german")?.textContent ?? "{}") // stands only in the German page
const said = new Map() // what t() has said, and from what
export const t = (text, values = {}) => { const now = (words[text] ?? text).replace(/\{(\w+)\}/g, (all, name) => values[name] ?? all); said.set(now, [text, values]); return now }
export const spoken = () => words
/** other words from now on, {} for English */
export function speak(more) {
  const found = []; for (const e of document.body.querySelectorAll("*")) { for (const name of ["aria-label", "title"]) { const was = said.get(e.getAttribute(name)); if (was) found.push(() => e.setAttribute(name, t(...was))) } const was = !e.childElementCount && said.get(e.textContent); if (was) found.push(() => (e.textContent = t(...was))) }
  words = more; for (const f of found) f()
}
