// Product. The plain screen of Engineering grows and fills the stage; its button comes loose. A hand comes in; its scan turns into cells and then into lines of light towards the fingers. It takes the button by its edge and sets it into the selection frame that marks its place, as in a design program.
import { lost } from "../lost.js"
import { soft } from "../stage.js"
import { t } from "../words.js"
import { light, still, width, carried, WHEN } from "./hand-light.js"
import { screen, piece, picked, R, COARSE } from "./plain-screen.js"
import { WINDOW as BEFORE } from "./engineering.js"
/** the plain screen as it stands on this stage; Infrastructure begins with it. x, y: its corner, k: how much larger than its own units; knob: half a handle of the selection frame */
export const plain = ({ phone }) => ({ ...screen(phone), ...(phone ? { x: 20, y: 110, k: 1, r: 6, knob: 3 } : { x: 412, y: 132, k: 1.3876, r: 6 / 1.3876, knob: 4 }) })
// from: how far beside its place the button lies at first; tilt: how it lies there. hand: where its scan comes to rest; hold: how far from its end the fingers hold the button; back: from where, beside the button, the hand comes to it; free: how far the thumb opens when it lets go; way: from where it comes in
const PLACE = {
  desk: { from: [-36, -150], tilt: -4, hand: { flip: true, left: -190, top: 330, scale: 0.74, hold: 60, back: [-30, 6], free: 0.75, high: 14, area: [-600, 230, 640, 1400] }, way: [-330, 560] },
  phone: { from: [16, 62], tilt: -5.7, hand: { flip: false, left: 62, top: 370, scale: 0.3, hold: 27, back: [18, 6], free: 1.1, high: 6, area: [-60, 214, 520, 548] }, way: [120, 260] } }
export default {
  brain: null,
  length: 1.8,
  async load({ layer, calm = () => false }) {
    layer.innerHTML = `<style>
      [data-layer=product] > div { position: absolute; left: 0; top: 0; transform-origin: 0 0; }
      .words[data-screen=product] .text { font-size: max(16px, 17 * var(--u)); }
      @media (min-aspect-ratio: 1/1) and (min-width: 481px) { .words[data-screen=product] { left: calc(var(--left) + 40 * var(--u)); width: calc(326 * var(--u)); } }
      @media (max-aspect-ratio: 1/1), (max-width: 480px) { .words[data-screen=product] .text { font-size: max(var(--read, 15px), 17 * var(--u)); } .words[data-screen=product] .ref { margin-block: -6px -12px; font-size: max(14px, 14 * var(--u)); } .words[data-screen=product] .ref a { padding: 12px 0; } [data-layer=product] .hand { -webkit-mask: linear-gradient(#000 calc(var(--top) + 478 * var(--u)), #0000 calc(var(--top) + 546 * var(--u))); mask: linear-gradient(#000 calc(var(--top) + 478 * var(--u)), #0000 calc(var(--top) + 546 * var(--u))); } }
    </style><div class="win" role="img" aria-label="${t("A plain screen with a picture, a few lines of text and one button. A hand, half scan and half light, sets the button into its place")}"></div><div class="hand" style="width:100%;height:100%"><div style="position:absolute;inset:0"></div></div>`
    const win = layer.querySelector(".win"), hand = layer.querySelector(".hand"), carrier = hand.firstElementChild; let f, P, p, was, S = 1, parts = {}, last = null, lit = null
    function size(field) {
      f = field; p = plain(f); P = PLACE[f.phone ? "phone" : "desk"]; was = BEFORE[f.phone ? "phone" : "desk"]; S = p.k * f.u // the screen is drawn at its full size and made smaller on the way
      const b = p.b, px = 1 / S, one = (inner, cls) => `<svg aria-hidden="true" class="${cls}" style="position:absolute;left:0;top:0;width:${p.w * S}px;height:${p.h * S}px;overflow:visible" viewBox="0 0 ${p.w} ${p.h}">${inner}</svg>`
      win.innerHTML = one(R(0, 0, p.w, p.h, p.r, "#191919") + p.text, "all") + one(screen(f.phone, null, COARSE).picture, "coarse") + one(p.picture, "fine") + one(picked(b.x, b.y, b.w, b.h, p.knob), "place")
        + `<svg aria-hidden="true" class="last" style="position:absolute;left:${b.x * S}px;top:${b.y * S}px;width:${b.w * S}px;height:${b.h * S}px;overflow:visible;transform-origin:${f.phone ? 100 : 0}% 50%" viewBox="0 0 ${b.w} ${b.h}">${piece(b)}</svg>` + one(picked(b.x, b.y, b.w, b.h, p.knob), "set")
      for (const n of ["coarse", "fine", "last", "place", "set"]) parts[n] = win.querySelector("." + n)
      const side = f.phone ? -P.hand.hold : P.hand.hold, a = P.tilt * Math.PI / 180, end = [p.x + p.k * (b.x + (f.phone ? b.w : 0)), p.y + p.k * (b.y + b.h / 2)]; lit?.size(f, { ...P.hand, tall: b.h * p.k, tilt: P.tilt, seat: [end[0] + side, end[1]], lies: [end[0] + P.from[0] + side * Math.cos(a), end[1] + P.from[1] + side * Math.sin(a)] })
    }
    function show(m) {
      last = m; if (lit?.still && !calm()) { lit = null; grasp().catch((e) => console.warn("The hand", e)) } // motion is wanted again
      const { near, time, other } = m, first = other && other !== "infrastructure", grow = first ? soft(0, 0.88, near) : 1, k = was.k * (p.k / was.k) ** grow, d = (k - was.k) / (p.k - was.k), x = was.x + (p.x - was.x) * d, y = was.y + (p.y - was.y) * d // straight and even: one point of the stage stays where it is
      win.style.visibility = other === "infrastructure" ? "hidden" : ""; win.style.transform = `translate(${f.left + x * f.u}px,${f.top + y * f.u}px) scale(${k / p.k})`; parts.coarse.style.opacity = first ? 1 - soft(0.35, 0.7, near) : 0; parts.fine.style.opacity = first ? soft(0.35, 0.7, near) : 1 // the last version of Engineering, then the finished picture
      const there = carried(time), out = first ? soft(0.45, 0.95, near) : 1, loose = out * (1 - there); parts.last.style.transform = `translate(${P.from[0] * f.u * loose}px,${(P.from[1] * loose - Math.sin(Math.PI * there) * P.hand.high) * f.u}px) rotate(${P.tilt * loose}deg)`
      parts.place.style.opacity = first ? soft(0.5, 0.8, near) : 1; parts.set.style.opacity = soft(1.34, 1.5, time) // the frame marks the place; once the button sits in it, its handles lie on top
      if (!lit) return; const away = 1 - (first ? soft(0.5, 1, near) : other ? soft(0.42, 0.98, near) : 1); carrier.style.transform = away ? `translate(${P.way[0] * away * f.u}px,${P.way[1] * away * f.u}px)` : ""; hand.style.visibility = away > 0.995 ? "hidden" : ""
      if (away <= 0.995) lit.show({ t: time, open: other && time > WHEN.take[1] ? 1 - soft(0.82, 1, near) : 0 })
    }
    const grasp = async () => { carrier.replaceChildren(); const l = calm() ? still(carrier) : await light(carrier, f && width(P.hand.scale, f)); lit = l; l.el.addEventListener("webglcontextlost", () => { l.el.remove(); lit = null; lost(grasp) }, { once: true }); if (f) { size(f); if (last) show(last); l.ready() } }
    // the hand needs a moment to be made: the stage does not wait for it
    ;(globalThis.requestIdleCallback ?? ((g) => setTimeout(g, 400)))(() => grasp().catch((e) => console.warn("The hand", e)), { timeout: 2500 })
    return { size, show }
  },
}
