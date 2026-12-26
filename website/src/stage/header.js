// The header: it shows where one is, and opens the menu on narrow windows. The stage does the moving: every way is a link to a section.
export function header() {
  const root = document.documentElement, menu = document.querySelector(".ways-all"), sections = [...document.querySelectorAll("main > section")], ways = [...document.querySelectorAll("[data-from]")], starts = [...new Set(ways.map((a) => a.dataset.from))].map((id) => [id, sections.findIndex((s) => s.id === id)]).sort((a, b) => a[1] - b[1]); let was = null
  /** a way is the current one from its section up to the next that has a way of its own */
  const here = () => { const i = Math.round(scrollY / (sections[0].offsetHeight || innerHeight)), now = starts.findLast(([, n]) => n <= i)?.[0] ?? ""; if (now === was) return; was = now; for (const a of ways) a.dataset.from === now ? a.setAttribute("aria-current", "true") : a.removeAttribute("aria-current") }
  // The line at the edge: an icon for every screen, light up to where one is. It is one stop for the Tab key; the arrows then move the stage, and the focus goes along
  const line = document.querySelector(".line"), marks = [...line.querySelectorAll("a")]; let at = -1
  const mark = () => { const n = Math.min(marks.length - 1, Math.round(scrollY / (sections[0].offsetHeight || innerHeight))); if (n === at) return; at = n; marks.forEach((a, i) => { a.parentElement.className = i < n ? "past" : i === n ? "now" : ""; a.tabIndex = i === n ? 0 : -1; i === n ? a.setAttribute("aria-current", "step") : a.removeAttribute("aria-current") }); if (line.contains(document.activeElement)) marks[n].focus({ preventScroll: true }) }
  addEventListener("scroll", mark, { passive: true }); addEventListener("resize", mark); mark()
  addEventListener("scroll", here, { passive: true }); addEventListener("resize", here); here()
  document.querySelector(".top .menu").addEventListener("click", () => { root.style.overflow = "hidden"; menu.showModal() })
  menu.addEventListener("close", () => (root.style.overflow = "")); menu.addEventListener("click", (e) => { if (e.target.closest("a, button")) { menu.close(); root.style.overflow = "" } }) // closed before the stage hears of the click
}
