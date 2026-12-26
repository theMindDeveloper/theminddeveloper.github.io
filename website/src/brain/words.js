// Every word the brain shows, in one place. The key is the English text as it stands on the screen; {n} and {q} are filled in.
// Another language: put its texts in with speak({ "All notes": "Alle Notizen", … }) before main.js starts. A text that is missing stays English.
const WORDS = {
  "Search": "", "Journal": "", "Close": "", "Search notes and topics": "", "Topics and notes": "", "Topics": "",
  "1 found": "", "{n} found": "", "Nothing found": "",
  "Connected with": "", "Read it in the journal": "", "Whole brain": "", "Open the source": "", "(opens in a new tab)": "", "Table": "",
  "Index": "", "Back to the brain": "", "Where this stands": "", "Contents": "", "Mentioned in": "", "Next": "", "See it on the page": "", "Open the picture": "", "Picture": "", "Previous picture": "", "Next picture": "", "The text could not be loaded.": "", "Try again": "", "This note has no text yet.": "", "Done": "", "Open": "", "This is what I build, know and still ask myself, in short notes. Each one belongs to a topic, and a line leads to whatever it has to do with.": "", "Download my brain": "", "Markdown files and pictures, opens in Obsidian": "", "in the text": "",
  "Drag to turn, scroll or pinch to go in.": "", "Drag to turn, pinch to go in.": "",
  "This browser cannot show the brain in 3D. The notes are all here.": "", "The brain could not be loaded.": "", "The brain stopped drawing.": "", "Load it again": "",
  "A real human brain, made of its scan slices. On it {n} notes as boxes, sorted by topic.": "",
}
let words = {}
/** the texts of another language; {} is English again */
export const speak = (more) => { words = more }
/** the text for a key, in the language of the page */
export const t = (key, put) => { let s = words[key] || WORDS[key] || key; for (const k in put) s = s.replace(`{${k}}`, put[k]); return s }
/** the words that stand in the page itself: elements with data-t; data-t="placeholder" or "aria-label": that property */
export function translate(root = document) { for (const e of root.querySelectorAll("[data-t]")) { const k = e.dataset.t; if (!first.has(e)) first.set(e, e.dataset.was ?? (k ? e.getAttribute(k) : e.textContent)); if (k) e.setAttribute(k, t(first.get(e))); else e.textContent = t(first.get(e)) } }
const first = new WeakMap() // their English texts, for the visitor may change the language at any time; the German page of the site carries them in data-was
