// The height of one screen on phones and tablets. The bars of their browsers slide away and come back, and in some of them (Chrome on an iPhone) even the unit svh changes with them:
// every screen would be laid out anew in the middle of a movement, and everything on it would jump. So the height is held while anything moves. Only when the window has been still for a moment, and no finger lies on it, the page takes the new height, once.
// Our own swipes never move the bars (stage.js), so this is rare: after the foot of the page, after a window over the page, when the phone is turned
const STILL = 350, root = globalThis.document?.documentElement // ms
let wide = 0, high = 0, fingers = 0, timer = 0
function take() {
  if (!matchMedia("(hover: none) and (pointer: coarse)").matches) { if (high) root.style.removeProperty("--one"); high = 0; return }
  if ((visualViewport?.scale ?? 1) > 1.01 || document.querySelector("dialog[open]")) return // enlarged with two fingers, or the keyboard of the search is open
  if (!innerHeight) return // Safari loads a page ahead without a window
  if (fingers) return later(); if (innerWidth === wide && innerHeight === high) return
  const again = high > 0; wide = innerWidth; high = innerHeight; root.style.setProperty("--one", high / 100 + "px"); if (again) dispatchEvent(new Event("resize")) // the stage measures itself anew
}
const later = () => { clearTimeout(timer); timer = setTimeout(take, STILL) }
/** called once, before anything measures the window */
export function steady() {
  take(); addEventListener("resize", (e) => { if (e.isTrusted) innerWidth === wide ? later() : take() })
  for (const kind of ["touchstart", "touchend", "touchcancel"]) addEventListener(kind, (e) => { fingers = e.touches.length }, { passive: true })
  document.addEventListener("close", later, true)
}
