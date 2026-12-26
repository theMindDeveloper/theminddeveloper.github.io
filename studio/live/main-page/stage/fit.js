// On an upright phone every screen ends at the same distance from the lower edge. The words of the screens differ in length, so without this up to 87 px stay empty below the short ones.
// The room that is left first makes the text larger, which reads better on a phone, and then the words move down to the line. What belongs to the picture (it stands absolute among the words) stays where it is. On the first screen the head grows into it
const END = 32, SIZES = [17, 16.5, 16, 15.5, 15], NAMES = ["concept", "analysis", "design", "engineering", "product"] // px: distance from the edge; sizes of the text that are tried
export function fit(box, phone) {
  const say = box.querySelector(".say"), hero = box.querySelector(".hero"), edge = (e) => Math.max(0, ...[...e.children].filter((c) => c.offsetHeight && getComputedStyle(c).position !== "absolute").map((c) => c.getBoundingClientRect().bottom)) - box.getBoundingClientRect().top, room = (e) => box.clientHeight - edge(e) - END
  hero.style.removeProperty("--more"); if (phone) { const more = Math.min(room(say) / 0.95, 0.2 * hero.offsetWidth); if (more > 0) hero.style.setProperty("--more", more + "px") }
  for (const e of NAMES.map((n) => box.querySelector(`.words[data-screen=${n}]`))) {
    e.style.removeProperty("--drop"); e.style.removeProperty("--read"); if (!phone) continue
    for (const size of SIZES) { e.style.setProperty("--read", size + "px"); if (room(e) >= 0) break }
    const left = room(e); if (left > 0) e.style.setProperty("--drop", left + "px")
  }
}
