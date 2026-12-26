// The graphics card took a drawing away: a phone does that while the page lies in the background, and most often never gives it back.
/** make() builds it anew, with a canvas of its own, as soon as the page is seen: after half a second, then after two, then after eight, then never */
export function lost(make, n = 0) {
  const go = () => setTimeout(async () => { if (document.hidden) return soon(); try { await make() } catch (e) { console.warn("The graphics card", e); if (n < 2) lost(make, n + 1) } }, 500 * 4 ** n)
  const soon = () => (document.hidden ? document.addEventListener("visibilitychange", go, { once: true }) : go()); soon()
}
