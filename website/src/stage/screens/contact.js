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
    layer.innerHTML = `<template></template>`
    const find = (s) => words.querySelector(s), room = Object.assign(document.createElement("div"), { className: "room", ariaHidden: "true" }), said = find(".said"), address = find(".address"), mail = find("a[data-mail]"), sheet = document.querySelector("dialog.sheet"), root = document.documentElement
    const ends = PICTURES[matchMedia("(max-width: 480px), (max-height: 480px)").matches ? "phone" : "wide"].map((name) => Object.assign(new Image(), { className: "end", alt: "", src: new URL(name, new URL("/assets/stage-ed049273/", location.href)).href })); find("h2").after(room); layer.append(...ends); await Promise.all(ends.map((i) => i.decode()))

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
