// Contact, the end of the journey: a headline, an address, one button, one link, and the owner's mark, cut out of six slices of a real brain scan. Pointing at the button lets its light grow a little; nothing else moves at rest.
// Two pictures of the same square lie exactly over each other: the cell in the middle and the five fields around it. Places and times: studio/pictures/last-screen-2/layout.json. The names of Projects leave upwards (projects.js), the mark follows from below.
import { soft } from "../stage.js"
const PICTURES = { wide: ["contact-cell.webp", "contact-fields.webp"], phone: ["contact-cell-phone.webp", "contact-fields-phone.webp"] } // transparent squares; a picture is never drawn larger than it is
const SIDE = 607, RIGHT = 1395, HEADER = 60, RISE = 70, WAY = [[0.3, 0.75], [0.45, 1]] // units of the stage; px; units both pictures still have to rise; which share of the way in brings the cell, and which the fields

export default {
  brain: null,
  length: 0,
  async load({ layer, words, calm }) {
    const W = ".stage .words[data-screen=contact]"
    layer.innerHTML = `<style>
      ${W} { left: var(--side); top: calc(var(--top) + 80 * var(--u)); width: calc(580 * var(--u)); height: calc(800 * var(--u)); display: flex; flex-direction: column; justify-content: center; }
      ${W} h2 { flex: none; max-width: 6.2em; margin: 0; font-size: calc(92 * var(--u)); line-height: 1.04; letter-spacing: -.05em; }
      ${W} .me { display: flex; align-items: center; gap: calc(26 * var(--u)); margin: calc(56 * var(--u)) 0 0; } ${W} .portrait { flex: none; display: block; width: calc(132 * var(--u)); height: auto; border-radius: 6px; } ${W} .full { margin: 0 0 calc(8 * var(--u)); color: #efefef; font: 500 max(16px, calc(19 * var(--u)))/1.3 "Zalando Sans", sans-serif; }
      ${W} .to { display: flex; align-items: center; max-width: none; margin: 0; color: #efefef; } ${W} .address { font: 330 calc(30 * var(--u))/1.2 var(--wide); letter-spacing: -.04em; -webkit-user-select: all; user-select: all; }
      ${W} .to button { display: grid; place-items: center; flex: none; width: 44px; height: 44px; margin: -8px 0 -8px 4px; padding: 0; border: 0; border-radius: 6px; background: none; color: var(--quiet); cursor: pointer; } ${W} .to button:hover { color: #fff; } ${W} .to .icon { width: 18px; height: 18px; margin: 0; }
      ${W} .do { position: relative; display: flex; flex-wrap: nowrap; align-items: center; gap: calc(30 * var(--u)); margin: calc(30 * var(--u)) 0 0; } ${W} .do :is(.button, .second) { flex: none; box-sizing: border-box; border: 0; border-radius: 6px; font-size: 1.0625rem; font-weight: 500; line-height: 1.2; text-decoration: none; white-space: nowrap; } ${W} .do .button { padding: 1.05rem 1.6rem !important; } ${W} .do .second { padding: 1rem 0 !important; background: none; color: #efefef; } ${W} .do .second:hover { color: #fff; text-decoration: underline 1px; text-underline-offset: .3em; }
      ${W} .said { position: absolute; left: 0; top: calc(100% + 10px); margin: 0; color: #efefef; font-size: max(15px, calc(16 * var(--u))); line-height: 1.4; white-space: nowrap; } ${W} .room { display: none; }
      @media (max-aspect-ratio: 1/1), (max-width: 480px) { /* upright: the headline above, the brain below it, the address and the button under the thumb */
        ${W} { right: var(--side); top: calc(60px + 22 * var(--u)); bottom: calc(40px + env(safe-area-inset-bottom)); width: auto; height: auto; } ${W} h2 { font-size: min(calc(60 * var(--u)), 15vw); }
        ${W} .room { display: block; flex: 1; min-height: 0; margin: calc(24 * var(--u)) 0; } ${W} .me { display: grid; grid-template-columns: auto 1fr; gap: 14px; margin: 0; } ${W} .me > div { display: contents; } ${W} .portrait { width: 76px; } ${W} .full { margin: 0; font-size: 17px; } ${W} .to { grid-column: 1 / -1; } ${W} .address { font-size: max(17px, calc(23 * var(--u))); } ${W} .do { gap: 24px; margin-top: max(14px, calc(18 * var(--u))); } ${W} .said { top: calc(100% + 6px); }
      }
      @media (min-aspect-ratio: 1/1) and (min-width: 481px) and (max-height: 480px) { /* a phone held sideways */
        ${W}[data-screen] { top: 56px; bottom: 14px; width: 46vw; height: auto; } ${W}[data-screen] h2 { max-width: 6.2em; margin: 0; font-size: min(50px, calc(13.5 * var(--one))); line-height: 1.06; } ${W} .me { gap: 14px; margin-top: min(20px, calc(5 * var(--one))); } ${W} .portrait { width: 60px; } ${W} .full { margin: 0 0 2px; } ${W} .address { font-size: 17px; } ${W} .do { gap: 24px; margin-top: 14px; } ${W} .do :is(.button, .second) { padding-block: 12px !important; font-size: 16px; } ${W} .said { top: calc(100% + 2px); font-size: 14px; }
      }
      @media (max-width: 345px) { ${W} .do { gap: 14px; } ${W} .do :is(.button, .second) { font-size: 1rem; } ${W} .do .button { padding: .9rem 1rem !important; } } @media (max-width: 300px) { ${W} .do { flex-wrap: wrap; } ${W} .address { min-width: 0; overflow-wrap: anywhere; } } /* a phone whose text is set to 150 % */
      [data-layer=contact] .end { position: absolute; max-width: none; filter: brightness(.84); transition: filter .3s cubic-bezier(.2,.7,.2,1); } [data-layer=contact].lit .end { filter: none; transition: filter .16s cubic-bezier(.2,.7,.2,1); } [data-layer=contact].lit .end + .end { transition-duration: .42s; transition-delay: .09s; } @media (prefers-reduced-motion: reduce) { [data-layer=contact] .end.end { transition: none; } }
      dialog.sheet { box-sizing: border-box; width: min(33rem, 100vw - 2.5rem); max-height: calc(calc(100 * var(--one)) - 2.5rem); overflow: auto; padding: 32px; border: 0; border-radius: 6px; background: #191919; color: #efefef; font-size: 1rem; line-height: 1.5; pointer-events: auto; visibility: visible; }
      dialog.sheet::backdrop { background: rgb(0 0 0 / .72); } dialog.sheet h3 { margin: 0; outline: 0; font: 330 1.5rem/1.25 var(--wide); letter-spacing: -.045em; } dialog.sheet p { margin: .85rem 0 0; }
      dialog.sheet button { margin-top: 1.5rem; padding: 15px 24px; border: 0; border-radius: 6px; background: #2c2c2c; color: inherit; font: 500 1.0625rem/1.2 "Zalando Sans", sans-serif; cursor: pointer; } dialog.sheet button:hover { background: #3a3a3a; }
    </style>`
    const find = (s) => words.querySelector(s), room = Object.assign(document.createElement("div"), { className: "room", ariaHidden: "true" }), said = find(".said"), address = find(".address"), mail = find("a[data-mail]"), sheet = document.querySelector("dialog.sheet"), root = document.documentElement
    const ends = PICTURES[matchMedia("(max-width: 480px), (max-height: 480px)").matches ? "phone" : "wide"].map((name) => Object.assign(new Image(), { className: "end", alt: "", src: new URL(name, import.meta.url).href })); find("h2").after(room); layer.append(...ends); await Promise.all(ends.map((i) => i.decode()))

    // ---------- the address ----------
    find("[data-copy-address]").addEventListener("click", async (e) => {
      const button = e.currentTarget; let done = false; getSelection().selectAllChildren(address); try { done = document.execCommand("copy") } catch {}
      if (!done) try { await navigator.clipboard.writeText(address.textContent); done = true } catch {}
      if (done) getSelection().removeAllRanges(); button.focus({ preventScroll: true }); said.textContent = done ? said.dataset.address : said.dataset.byHand // not allowed: the address stays selected
    })
    // the sources of the pictures: every button with data-sources opens them, also one in the footer
    let opener = null; document.addEventListener("click", (e) => { const b = e.target.closest?.("[data-sources]"); if (!b) return; opener = b; root.style.overflow = "hidden"; sheet.showModal() })
    sheet.addEventListener("close", () => { root.style.overflow = ""; opener?.focus({ preventScroll: true }) }); sheet.addEventListener("click", (e) => { if (e.target === sheet || e.target.closest("button")) sheet.close() })

    // ---------- the mark ----------
    let F = null, last = null; const lit = (on) => layer.classList.toggle("lit", on)
    for (const [on, off] of [["pointerenter", "pointerleave"], ["focus", "blur"]]) { mail.addEventListener(on, () => lit(true)); mail.addEventListener(off, () => lit(false)) }
    function place() {
      if (!F) return; const o = layer.getBoundingClientRect(), box = (e) => { const r = e.getBoundingClientRect(); return [r.left - o.left, r.top - o.top, r.width, r.height] }, most = ends[1].naturalWidth / F.dpr; let s, x, y
      if (F.phone) { const [rx, ry, rw, rh] = box(room); s = Math.max(40, Math.min(rw - 30, rh, most)); x = rx; y = ry + (rh - s) / 2 }
      else if (F.h <= 480) { const [wx, , ww] = box(words), a = wx + ww + 16, b = F.w - document.querySelector(".top").offsetLeft; s = Math.min(b - a, F.h - 84, most); x = b - s; y = 62 + (F.h - 76 - s) / 2 }
      else { const full = SIDE * F.u; s = Math.min(full, most); x = F.left + RIGHT * F.u - (full + s) / 2; y = (F.h + HEADER - s) / 2 }
      const whole = (v) => Math.round(v * F.dpr) / F.dpr + "px"; for (const e of ends) Object.assign(e.style, { left: whole(x), top: whole(y), width: whole(s), height: whole(s) })
    }
    new ResizeObserver(place).observe(room) // another language or larger letters leave another room
    /** one movement: both pictures rise together, the cell becomes light first, then the fields; back the same way. Down to the footer the whole screen simply moves on */
    function paint() { const n = last.other === null ? 1 : last.near, up = soft(WAY[0][0], 1, n); ends.forEach((e, i) => { e.style.opacity = soft(...WAY[i], n); e.style.transform = up < 1 && !calm() ? `translate3d(0, ${(RISE * (1 - up) * F.u).toFixed(2)}px, 0)` : "" }) }
    return { size(f) { F = f; place(); if (last) paint() }, show(m) { last = m; paint() } }
  },
}
