// One light goes through both cells: in from the branches of the left one, along its fibre, and out through every square of the right one.
// Nothing grows or moves. The left cell and its fibre are pictures; the right cell and the light are drawn here. Between two lights nothing is drawn.
const soft = (a, b, t) => { const u = Math.max(0, Math.min(1, (t - a) / (b - a))); return u * u * (3 - 2 * u) }
/** a part that lights up: bright at once, then slowly calm */
const fire = (t, at, calm = 0.8) => (t < at ? 0 : soft(at, at + 0.1, t) * (1 - soft(at + 0.15, at + 0.15 + calm, t)))
// seconds: the light reaches the body, leaves along the fibre, arrives at the right cell, has gone through all of it
const BODY = 0.95, FIBRE = [1, 1.7], ARM = [1.6, 1.95], NET = [1.9, 3.3], END = 4.4, PAUSE = 1.4, TIMES = 4
const REST = { 2: "#767676", 3: "#a2a2a2", 4: "#bcbcbc" }

export async function opening(box) {
  const data = await (await fetch(new URL("cells.json", import.meta.url))).json(), canvas = box.querySelector("canvas"), g = canvas.getContext("2d"), pair = box.querySelector(".pair"), lit = box.querySelector(".lit img")
  const upright = matchMedia("(max-aspect-ratio: 1/1), (max-width: 480px)"), calm = matchMedia("(prefers-reduced-motion: reduce)")
  let D, k, css, along, length, whole, t = END, raf = 0, was = 0, wait = 0, left = 0, seen = false

  function fit() {
    D = data[upright.matches ? "phone" : "desktop"]; const w = pair.clientWidth, dpr = Math.min(2, devicePixelRatio || 1), p = D.fibre.pts; css = w / D.box[2]; k = css * dpr
    // only the part where something is drawn: from the beginning of the fibre to the right edge
    D.left = D.fibre.box[0]; canvas.width = Math.round((D.box[2] - D.left) * k); canvas.height = Math.round(D.box[3] * k); canvas.style.left = D.left / D.box[2] * 100 + "%"; canvas.style.width = (1 - D.left / D.box[2]) * 100 + "%"
    along = [0]; for (let i = 1; i < p.length; i++) along.push(along[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1])); length = along.at(-1); whole = Math.max(...D.nodes.map((n) => n[5])); D.small = D.box[2] < 500
    draw()
  }
  /** the fibre from a to b, as a path */
  function piece(a, b) { const p = D.fibre.pts; g.beginPath(); let on = false; for (let i = 1; i < p.length; i++) { if (along[i] < a || along[i - 1] > b) continue; const l = along[i] - along[i - 1] || 1, u = Math.max(0, (a - along[i - 1]) / l), v = Math.min(1, (b - along[i - 1]) / l), q = (s) => [p[i - 1][0] + (p[i][0] - p[i - 1][0]) * s, p[i - 1][1] + (p[i][1] - p[i - 1][1]) * s]; if (!on) { g.moveTo(...q(u)); on = true } g.lineTo(...q(v)) } }
  const mixed = (rest, v) => { const c = parseInt(rest.slice(1, 3), 16), n = Math.round(c + (255 - c) * Math.min(1, v)); return `rgb(${n},${n},${n})` }
  /** a square of the right cell, on whole pixels. sign: 2 hollow, 3 hollow with a core, 4 full. v: how much light is in it */
  function square(x, y, s, sign, v) {
    if (!sign) return; const a = Math.max(2, Math.round(s * k)), X = Math.round((x - D.left) * k - a / 2), Y = Math.round((y - D.box[1]) * k - a / 2), l = Math.max(1, Math.round(1.1 * k))
    g.fillStyle = mixed(REST[sign], v); g.fillRect(X, Y, a, a); if (sign === 4 || v > 0.55) return
    g.fillStyle = "#000"; g.fillRect(X + l, Y + l, a - 2 * l, a - 2 * l); if (sign === 3) { const c = Math.max(1, Math.round(a / 3)), o = Math.round((a - c) / 2); g.fillStyle = mixed(REST[3], v); g.fillRect(X + o, Y + o, c, c) }
  }
  function line(ax, ay, bx, by, rest, v) { g.strokeStyle = mixed(rest, v); g.beginPath(); g.moveTo(ax, ay); g.lineTo(bx, by); g.stroke() }

  /** the left cell: its bright picture shows only in a ring that closes in on the body, and then in the body itself */
  function inward() {
    const ring = 1 - soft(BODY - 0.1, BODY + 0.15, t), body = fire(t, BODY - 0.1, 0.9); if (t >= END || (ring <= 0 && body <= 0)) { lit.style.opacity = 0; return }
    const one = css * (D.small ? 0.52 : 1), [x, y] = D.fibre.pts[0], r = 560 * one * (1 - t / BODY), at = `circle at ${(x * css).toFixed(1)}px ${((y - D.box[1]) * css).toFixed(1)}px`, px = (n) => Math.max(0, n * one + r).toFixed(1) + "px"
    const mask = `radial-gradient(${at}, #0000 ${px(-70)}, rgb(0 0 0 / ${ring.toFixed(3)}) ${px(0)}, #0000 ${px(150)}), radial-gradient(${at}, rgb(0 0 0 / ${body.toFixed(3)}) ${(50 * one).toFixed(1)}px, #0000 ${(120 * one).toFixed(1)}px)`
    lit.style.webkitMaskImage = mask; lit.style.maskImage = mask; lit.style.opacity = soft(0, 0.15, t)
  }
  function draw() {
    if (!D) return; inward(); const net = (far) => (t >= END ? 0 : fire(t, NET[0] + far / whole * (NET[1] - NET[0]))), live = D.nodes.map((n) => net(n[5])), n = D.arm.length
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, canvas.width, canvas.height); g.setTransform(k, 0, 0, k, -D.left * k, -D.box[1] * k); g.lineWidth = Math.max(1, Math.round(1.1 * k)) / k; g.lineCap = "butt"; g.lineJoin = "round"
    for (const [i, x, y] of D.roots) line(x, y, D.nodes[i][0], D.nodes[i][1], "#7a7a7a", live[i])
    for (const [a, b, s] of D.links) line(D.nodes[a][0], D.nodes[a][1], D.nodes[b][0], D.nodes[b][1], s === 1 ? "#7a7a7a" : "#565656", Math.min(live[a], live[b]))
    let at = D.nodes[D.from]; const squares = D.arm.map((q, i) => { const v = t >= END ? 0 : fire(t, ARM[0] + (n - 1 - i) / n * (ARM[1] - ARM[0])); line(at[0], at[1], q[0], q[1], "#7a7a7a", v); at = q; return [q[0], q[1], q[2], q[3], v] })
    // the light on the fibre: a bright stretch that begins outside the body and runs out at the end
    const u = (t - FIBRE[0]) / (FIBRE[1] - FIBRE[0]); if (u > 0 && u < 1.45) { const tip = u * length, tail = 0.4 * length, from = D.small ? 6 : 12; g.lineWidth = D.small ? 1.5 : 2.6; g.strokeStyle = "#fff"; for (let i = 0; i < 14; i++) { const a = Math.max(from, tip - tail * (1 - i / 14)), b = Math.min(length, tip - tail * (1 - (i + 1) / 14)); if (b <= a) continue; g.globalAlpha = (i + 1) / 14 * soft(from - 1, 3 * from, b); piece(a, b); g.stroke() } g.globalAlpha = 1 }
    g.setTransform(1, 0, 0, 1, 0, 0) // squares lie on whole pixels
    D.nodes.forEach((q, i) => square(q[0], q[1], q[2], q[3], live[i])); for (const q of squares) square(...q); const body = net(D.bodyFar); for (const q of D.body) square(q[0], q[1], q[2], q[3], body)
  }
  function step(now) { raf = 0; if (!seen || document.hidden) return; t = Math.min(END, t + Math.min(0.05, Math.max(0, now - was) / 1000)); was = now; draw(); if (t < END) raf = requestAnimationFrame(step); else next() }
  const go = () => { if (raf || !seen || document.hidden || t >= END) return; was = performance.now(); raf = requestAnimationFrame(step) }
  const send = () => { clearTimeout(wait); if (t < END) return; t = 0; go() }
  const next = () => { clearTimeout(wait); if (left > 0 && seen && !document.hidden && !calm.matches) wait = setTimeout(() => { left--; send() }, PAUSE * 1000) }
  let later = 0, wide = pair.clientWidth; new ResizeObserver(() => { if (pair.clientWidth === wide) return; wide = pair.clientWidth; clearTimeout(later); later = setTimeout(fit, 120) }).observe(pair)
  fit(); for (const b of box.querySelectorAll(".send, .fire")) b.addEventListener("click", () => { if (!calm.matches) send() })
  const still = new URLSearchParams(location.search).get("t"); if (still !== null) { t = +still; draw() }
  else { new IntersectionObserver(([e]) => { const now = e.isIntersecting; if (now && !seen) left = TIMES; seen = now; if (t < END) go(); else next() }, { threshold: 0.3 }).observe(pair); document.addEventListener("visibilitychange", () => (t < END ? go() : next())) }
  box.dataset.ready = ""
}
