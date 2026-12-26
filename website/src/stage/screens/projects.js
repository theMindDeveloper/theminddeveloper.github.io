// Projects: five large names, each one a link. No brain of its own: the signs are cut out of the scan. Words and links lie in index.html.
import { soft } from "../stage.js"
export default {
  brain: null,
  length: 0,
  async load({ layer, words }) {
    const W = ".stage .words[data-screen=projects]"
    layer.innerHTML = `<template></template>`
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
