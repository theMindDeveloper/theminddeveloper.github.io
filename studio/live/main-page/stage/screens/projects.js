// Projects: five large names, each one a link. No brain of its own: the signs are cut out of the scan. Words and links lie in index.html.
import { soft } from "../stage.js"
export default {
  brain: null,
  length: 0,
  async load({ layer, words }) {
    const W = ".stage .words[data-screen=projects]"
    layer.innerHTML = `<style>
      ${W} { left: 0; right: 0; top: 0; bottom: 0; width: auto; display: flex; flex-direction: column; }
      ${W} .all { flex: 1; min-height: 0; display: flex; flex-direction: column; padding: calc(76px + 36 * var(--u)) calc(var(--side) + var(--rail)) calc(36 * var(--u)) var(--side); }
      ${W} h2 { width: auto; max-width: none; margin: 0 0 calc(14 * var(--u)); color: var(--quiet); font: 400 max(15px, 17 * var(--u))/1.41 "Zalando Sans", sans-serif; letter-spacing: 0; }
      ${W} ul { flex: 1; min-height: 0; display: flex; flex-direction: column; margin: 0; padding: 0; list-style: none; } ${W} li { flex: 1; min-height: 0; border-top: 1px solid #2c2c2c; }
      ${W} li a { display: grid; grid-template-columns: calc(84 * var(--u)) calc(724 * var(--u)) 1fr auto; align-items: center; height: 100%; color: #efefef; text-decoration: none; } ${W} li .sign { width: calc(56 * var(--u)); height: calc(56 * var(--u)); margin-left: calc(-4.67 * var(--u)); fill: url(#tissue); }
      ${W} li b { font: 330 calc(52 * var(--u))/1.1 var(--wide); letter-spacing: -.045em; white-space: nowrap; } ${W} li a[href*="krnl0"] b { font-variant-numeric: tabular-nums; } /* this set of figures has the zero with a stroke, so it is no O */ ${W} li span { color: var(--quiet); font-size: max(15px, 19 * var(--u)); line-height: 1.4; } ${W} li .away { width: max(16px, 20 * var(--u)); height: max(16px, 20 * var(--u)); color: var(--quiet); }
      ${W} li a:hover .sign, ${W} li a:focus-visible .sign { fill: #efefef; } ${W} li a:hover :is(span, .away) { color: #efefef; } @media (hover: hover) { ${W} ul:has(a:hover) a:not(:hover) b { color: var(--quiet); } }
      ${W} li a:focus-visible { outline: 1.5px solid #efefef; outline-offset: -4px; border-radius: 6px; }
      @media (max-aspect-ratio: 1/1), (max-width: 480px) {
        ${W} .all { padding: calc(60px + 8 * var(--u)) var(--side) calc(8 * var(--u)); } ${W} h2 { margin-bottom: calc(6 * var(--u)); }
        ${W} li a { grid-template: "sign name" auto "sign line" auto / calc(50 * var(--u)) 1fr; align-content: center; row-gap: calc(3 * var(--u)); } ${W} li .sign { grid-area: sign; width: calc(34 * var(--u)); height: calc(34 * var(--u)); margin-left: calc(-2.8 * var(--u)); } ${W} li b { grid-area: name; font-size: calc(24 * var(--u)); } ${W} li span { grid-area: line; font-size: max(14px, 14 * var(--u)); line-height: 1.3; } ${W} li .away { display: none; }
      }
      /* a phone held sideways: the names in two columns */
      @media (min-aspect-ratio: 1/1) and (min-width: 481px) and (max-height: 480px) {
        ${W} .all { padding: 56px var(--side) 6px; } ${W} h2 { margin-bottom: 4px; } ${W} ul { display: grid; grid-template-columns: 1fr 1fr; grid-auto-rows: 1fr; column-gap: 28px; }
        ${W} li a { grid-template: "sign name" auto "sign line" auto / 44px 1fr; align-content: center; } ${W} li .sign { grid-area: sign; width: 30px; height: 30px; margin-left: -2.5px; } ${W} li b { grid-area: name; font-size: 20px; } ${W} li span { grid-area: line; font-size: 14px; line-height: 1.3; } ${W} li .away { display: none; }
      }
    </style>`
    const rows = [...words.querySelectorAll("h2, li")], all = words.querySelector(".all")
    return {
      /** the brain before them fades while the names come one after the other. Towards the ending they leave upwards, and its mark follows from below */
      show({ near, other }) {
        const n = other ? near : 1; if (other) { words.style.opacity = 1; words.style.clipPath = "" } if (other === "minds") document.querySelector("[data-layer=minds]").style.opacity = 1 - soft(0, 0.5, near)
        const leave = other === "contact"; all.style.transform = leave && n < 1 ? `translate3d(0, calc(${(-70 * (1 - soft(0.5, 1, n))).toFixed(2)} * var(--u)), 0)` : ""
        rows.forEach((e, i) => { const t = leave ? soft(0.5, 1, n) : soft(0.2 + i * 0.07, 0.46 + i * 0.07, n); e.style.opacity = t < 1 ? t : ""; e.style.clipPath = t < 1 && !leave ? `inset(-2px ${100 - 100 * t}% -2px 0)` : "" })
      },
    }
  },
}
