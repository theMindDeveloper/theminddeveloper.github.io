// The net's section on the journal's first page. The net comes when it is nearly seen; until then, and if it cannot come, its list stands there.
// Beside the net is one place for words: the index, or what is open or pointed at. network(net, { german, inGerman, onLanguage }) is called by journal.js
const KEPT = "net-open" // who comes back from reading stands where they left
export function network(net, { german, inGerman, onLanguage }) {
  const one = (s) => net.querySelector(s), place = one(".place"), says = one(".says"), listed = one(".list"), button = one(".as"), [toList, toNet] = button.children, out = one(".out"), here = one(".net-here"), now = one(".net-now"), name = one(".net-title"), line = one(".net-first"), read = one(".read"), [ofEntry, ofPart] = read.children, calm = matchMedia("(prefers-reduced-motion: reduce)")
  let made, texts, asked = "index", fading
  const words = () => (german() ? { net: "Das Netz aller Einträge und ihrer Teile" } : { net: "The network of all entries and their parts" })
  const way = (id) => { const [to, hash] = texts.get(id).link.replace(/^\/largelanguagemind\//, "").split("#"); return (german() ? inGerman(to) : to) + (hash ? "#" + hash : "") }
  /** the words of the index, an entry or a chapter: always in the same place */
  function tell(id) {
    const n = texts.get(id); here.hidden = !!n; now.hidden = !n; if (!n) return
    name.textContent = n.short ?? n.title; line.textContent = n.line ?? ""; read.href = way(id); ofEntry.hidden = n.kind !== "entry"; ofPart.hidden = n.kind === "entry"
  }
  function placed({ at, point }) {
    const id = point ?? at; out.hidden = at === "index"; try { sessionStorage.setItem(KEPT, at) } catch {} if (id === asked) return; asked = id; clearTimeout(fading)
    if (calm.matches || !made) return tell(id); (here.hidden ? now : here).animate([{ opacity: 0 }], { duration: 90, easing: "ease-out", fill: "forwards" })
    fading = setTimeout(() => { tell(asked); for (const e of [here, now]) { for (const m of e.getAnimations()) m.cancel(); if (!e.hidden) e.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 180, easing: "ease-out" }) } }, 90)
  }
  const show = (asList) => { listed.hidden = !asList; place.hidden = asList; toList.hidden = asList; toNet.hidden = !asList; button.setAttribute("aria-expanded", String(asList)) }
  async function bring() {
    try {
      const [{ createNetwork }, data] = await Promise.all([import("./network.js"), fetch("/assets/journal-c5c2fadc/network.json").then((r) => (r.ok ? r.json() : Promise.reject(r.status)))]); texts = new Map(data.notes.map((n) => [n.id, n]))
      const back = performance.getEntriesByType("navigation")[0]?.type === "back_forward" && (() => { try { return sessionStorage.getItem(KEPT) } catch {} })()
      made = createNetwork(place, { data, words: words(), onPlace: placed, keep() { const a = says.getBoundingClientRect(), b = place.getBoundingClientRect(); return [a.left - b.left, a.top - b.top - 46, a.right - b.left, a.bottom - b.top + 8] }, onOpen(id) { if (id === "index") return document.querySelector("#entries").scrollIntoView({ behavior: calm.matches ? "auto" : "smooth" }); location.href = way(id) } })
      window.journalNet = made; onLanguage(() => { made.renew(data, words()); tell(asked) }); out.addEventListener("click", () => made.out()); if (texts.has(back)) made.go(back, true)
    } catch (e) { console.error(e); show(true); button.hidden = true }
  }
  show(false); button.hidden = false; button.addEventListener("click", () => show(place.hidden === false))
  const near = new IntersectionObserver(([e]) => { if (e.isIntersecting) { near.disconnect(); bring() } }, { rootMargin: "0px 0px -4px" }); near.observe(net) // it begins right below the first screen, so the first turn of the wheel brings it
}
