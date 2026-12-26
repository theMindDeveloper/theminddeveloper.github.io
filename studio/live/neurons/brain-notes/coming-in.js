// The way in, as one movement of one camera. Everything is a function of one clock t, so it can also run backwards.
// One soft camera from the first to the last moment; on it one thing happens after the other:
// 1. The page: everything around the drawn brain goes dark (open.js), the brain stays.
// 2. The drawn brain opens into the scan (open.js). At t = 0 the slice lies exactly on it (place, size, tilt) and is bent into its outline and its light (head.js), so nothing jumps.
// 3. The brain builds itself: the slice lets go into its true shape, travels softly towards us, leaves the solid brain behind it and melts into it on the way, while the brain turns to its last place. It is never larger than there.
// 4. The brain rests. The net grows in, topic after topic: first its cell, then its notes and their lines, a moment later its name. The tissue becomes quieter with it (main.js, there).
// Nothing makes it faster. The page around the frame hears every step (window.onWay) and moves its head picture with the same camera.
// window.startIn(head) plays, window.backOut(head, done) goes the same way back from wherever one is, window.holdIn() sleeps, window.brainReady tells that it can start.
import { clamp, mix, smooth } from "./camera.js"
export const LAST = -3, OUT = 78, STANDS = 5 // mm: the slice at the start, and where it has left the brain; seconds: from here the way back begins, the camera has rested since 4.5
const MOVE = [0, 4.4], TURN = [1.6, 4.5], WIDE_TURN = [1.5, 4.6], WIDE_MELT = [2.1, 3.2], FREE = [1.7, 2.7], CUT = [1.7, 4.3], MELT = [2.3, 3.9] // seconds: from, to. WIDE_TURN: on a phone, where the brain turns three times as far; the slice has melted before one looks at it from the side
const ISLANDS = { from: 3.5, each: 0.06, note: 0.25, box: 0.6, wait: 0.3, name: 0.5 } // seconds: the first island, the next one later by, its boxes and lines take, its name waits, and takes
const FREE_SAME = [1.1, 2], BEHIND = [1.6, 2.65] // when the head already holds this very slice: only its tone changes, and that before the cut moves; then the depth behind it comes
const PACE = 1.5 // all times here and in open.js are those of the first version; the clock runs this much faster
const BACK = 3, CLOSES = 240 // seconds for the whole way back; ms in which a note, and the names of an island, go before it
const BODY = [86, 60, 64] // mm: about half the brain, to know when the closing edge has passed a note
const HEAD = { x: 0, y: 0, k: 4, roll: 0 } // where the head stands on the page: the middle of the scan in px, px for one mm, tilt
/** The second door: from "Minds and machines", whose brain stands there as a front cut of this same scan. Measured on its picture (minds-brain.webp, 1218 x 1043): the place of its middle in the brain (mm), the plane it lies in, px for one mm, tilt. Seconds as above; the cut goes forward to the forehead and is through before one looks at it from the side */
export const FRONT = { size: [1218, 1043], o: [-4.946, 3.792, 1.353], n: [0.99763, -0.00717, 0.06838], k: 10.009, roll: -0.1363, out: 100, body: [86, 60, 64], TURN: [1, 4.5], FREE: [0.2, 1.1], BEHIND: [0.6, 1.5], CUT: [0.8, 3], MELT: [1.7, 2.7] }
const YAW = Math.atan2(FRONT.n[0], FRONT.n[2]), PITCH = Math.asin(FRONT.n[1]), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
/** from a place on that cut (y, z in mm) to its picture, 0 to 1 */
export const SHEET = (() => { const { size: [W, H], o: [, y, z], k, roll } = FRONT, s = Math.sin(roll), c = Math.cos(roll); return [[-s * k / W, -c * k / W, 0.5 + (z * c + y * s) * k / W], [-c * k / H, s * k / H, 0.5 + (y * c - z * s) * k / H]] })()
/** a very soft start and a very soft end */
const soft = ([a, b], t) => { const x = clamp((t - a) / (b - a), 0, 1); return x * x * x * (x * (x * 6 - 15) + 10) }
/** islands: for every note the number of its topic. gate: how visible each topic name is. hold: the names keep the sides they have */
export function createComing({ can = async () => {}, has = { all: true }, last = () => LAST, cam, graph, islands, gate, layers, rest, calm, wake, layOut, hold }) {
  const framed = window.top !== window, fixed = new URLSearchParams(location.search).get("t")
  let t = 0, back = null, on = false, asleep = true, warm = 2, from, head = null, w = 1, h = 1, done = null, leaving = false, gone = 1, tell; const ready = new Promise((ok) => (tell = ok)); let shiftNow = [0, 0], rest_ = [0, 0], away = null, home = 1, homeIn = 1 // back: the clock of the way back, and what stood there when it began.  gone: 1 to 0, the words of an island go before the way back.  home: 0 to 1, a brain that was turned far or looked at closely first comes home as a whole, so that nobody ever looks into the cut from behind; homeIn: seconds for it.  away: how far the visitor had moved from the end of the way when going back
  let front = null; const D0 = dot(FRONT.n, FRONT.o), depths = graph.at.map((p) => FRONT.body[0] * Math.sqrt(Math.max(0, 1 - (p[1] / FRONT.body[1]) ** 2 - (p[2] / FRONT.body[2]) ** 2))) // front: the way begins on the front cut
  const behind = graph.at.map((p) => { const q = 1 - (p[0] / BODY[0]) ** 2 - (p[1] / BODY[1]) ** 2; return BODY[2] * Math.sqrt(Math.max(0, q)) }) // the depth at which the brain closes over a note
  const mean = Array.from(gate, (_, k) => { let s = 0, n = 0; islands.forEach((i, j) => { if (i === k) { s += behind[j]; n++ } }); return s / Math.max(1, n) }), rank = mean.map((v) => mean.filter((q) => q < v).length), first = (k) => ISLANDS.from + ISLANDS.each * rank[k] // the outer islands first, as the brain closes over them
  const END = first(rank.indexOf(Math.max(...rank))) + ISLANDS.wait + ISLANDS.name
  function size(W, H) { w = W; h = H; const p = head ?? { ...HEAD, x: w / 2, y: h / 2, k: h / 2 / cam.tan / cam.home }, c = Math.cos(p.roll), s = Math.sin(p.roll), x = (w / 2 - p.x) / p.k, y = -(h / 2 - p.y) / p.k; from = { c: [c * x + s * y, c * y - s * x, last()], k: Math.log(p.k), roll: p.roll, yaw: 0, pitch: 0 }; if (front) { const cy = Math.cos(YAW), sy = Math.sin(YAW), cp = Math.cos(PITCH), sp = Math.sin(PITCH), R = [cy, 0, -sy], U = [-sy * sp, cp, -cy * sp]; Object.assign(from, { yaw: YAW, pitch: PITCH, c: FRONT.o.map((v, i) => v + (R[i] * c - U[i] * s) * x + (R[i] * s + U[i] * c) * y) }) } }
  const veil = (all, a) => { for (const e of all) e.style.opacity = a >= 1 ? "" : a }
  function reset() { t = 0; back = away = null; home = gone = 1; veil(layers, 0); veil(rest, 0); document.body.classList.remove("leaving", "read"); document.body.classList.add("coming"); graph.lift.fill(0); graph.want.fill(0); gate.fill(0) }
  function finish() { on = false; cam.steer(null); t = END; veil(layers, 1); veil(rest, 1); gate.fill(1); document.body.classList.remove("coming"); graph.calm(graph.want); const end = { r: cam.home, yaw: cam.start.yaw, pitch: cam.start.pitch, roll: 0 }; Object.assign(cam.goal, end, { c: [...cam.mid] }); Object.assign(cam.now, end, { c: [...cam.mid] }); me.ended = true }
  const tellPage = () => { if (!window.onWay) return; const p = cam.look({ ...cam.now }, [[0, 0, last()], [10, 0, last()]], shiftNow); window.onWay({ t, x: p[0][0], y: p[0][1], k: Math.hypot(p[1][0] - p[0][0], p[1][1] - p[0][1]) / 10, roll: -Math.atan2(p[1][1] - p[0][1], p[1][0] - p[0][0]) }) }
  /** the way back answers at once: from the finished brain with the names, in the middle of the way it leaves with the speed it has and turns round softly. It arrives softly */
  function goBack() { const v = t < STANDS ? 1 : -1, a = (t = Math.min(t, STANDS)), T = Math.max(1, BACK * Math.sqrt(a / STANDS)); back = { s: 0, T, lift: graph.lift.slice(), gate: gate.slice(), rest: v < 0 ? 1 : smooth(END - 0.7, END, a), at: (s) => { const x = s / T; return Math.min(STANDS, a * (1 + 2 * x) * (1 - x) ** 2 + v * T * x * (1 - x) ** 2 + 0.5 * T * x * x * (1 - x)) } } }
  /** what has not arrived yet holds the clock softly, before the picture needs it: the scan's own slice, the brain behind it, all of it */
  const held = () => { const to = has.all ? 1e9 : front ? FRONT.BEHIND[0] : has.behind ? CUT[0] : has.near ? BEHIND[0] : FREE_SAME[0]; return clamp((to - t) / 0.2, 0, 1) }
  function clock(dt) {
    dt *= PACE
    if (home < 1) home = Math.min(1, home + dt / homeIn)
    if (!back) t += dt * held(); else if (home > 0.8) { back.s = Math.min(back.T, back.s + dt); t = back.s >= back.T ? 0 : Math.max(0, back.at(back.s)) }
  }
  const me = {
    ready, ended: false, size, back: () => {}, still: false,
    get asleep() { return asleep }, get warm() { return warm > 0 }, get playing() { return (on || leaving) && fixed === null }, get homing() { return on && home < 1 },
    /** what the slice does now; it steers the camera and says which notes are there. null: the way in is over */
    step(dt) {
      if (leaving) { gone = Math.max(0, gone - (dt * 1000) / (CLOSES * 0.85)); veil(layers, gone); veil(rest, gone) }
      if (!on && !asleep) return null
      if (asleep) t = warm > 1 ? 0 : 2.5; else if (fixed === null) { clock(dt); if (t >= END && !back) { finish(); window.onWay?.({ t: END, over: true }); return null } if (t === 0 && back) { on = false; asleep = true; const f = done; done = null; f?.() } }
      const same = last() !== LAST, e = soft([0, 1], clamp((t - MOVE[0]) / (MOVE[1] - MOVE[0]), 0, 1) ** 0.8) /* it sets off a little sooner than it arrives */, wide = Math.abs(cam.start.yaw) > 0.8, turn = soft(front ? FRONT.TURN : wide ? WIDE_TURN : TURN, t), yaw = mix(from.yaw, cam.start.yaw, turn), pitch = mix(from.pitch, cam.start.pitch, turn), end = Math.log(h / 2 / cam.tan / cam.fits(yaw, pitch)), k = mix(from.k, end, e), q = away ? smooth(1.8, STANDS, t) * (away.far ? 1 - soft([0, 1], home) : 1) : 0, cut = front ? mix(D0, FRONT.out, smooth(...FRONT.CUT, t)) : mix(last(), OUT, smooth(...CUT, t)), words = gone * (back ? 1 - smooth(0, 0.5, back.s) : t > ISLANDS.from + ISLANDS.wait ? 1 : 0)
      const s = { r: h / 2 / cam.tan / Math.exp(k + (away ? away.k * q : 0)), yaw: yaw + (away ? away.yaw * q : 0), pitch: pitch + (away ? away.pitch * q : 0), roll: from.roll * (1 - e) }, c = from.c.map((v, i) => mix(v, cam.mid[i], e) + (away ? away.c[i] * q : 0))
      { const g = back ? 1 - smooth(0, 0.6, back.s) : 0; shiftNow = cam.goalShift.map((v, i) => asleep ? 0 : v * e + rest_[i] * g); cam.steer(shiftNow) }
      Object.assign(cam.now, s, { c: [...c] }); Object.assign(cam.goal, s, { c: [...c] })
      graph.at.forEach((p, i) => { const a = asleep ? 1 : smooth(1, 12, cut - (front ? depths : behind)[i]) * (back ? back.lift[i] * (1 - smooth(0.2, 0.9, back.s)) : smooth(0, ISLANDS.box, t - first(islands[i]) - (graph.hub[i] === i ? 0 : ISLANDS.note))); graph.want[i] = a; if (!asleep) graph.lift[i] = a })
      if (!asleep) { for (let i = 0; i < gate.length; i++) gate[i] = back ? back.gate[i] : smooth(0, ISLANDS.name, t - first(i) - ISLANDS.wait); veil(layers, words); veil(rest, gone * (back ? back.rest * (1 - smooth(0, 0.5, back.s)) : smooth(END - 0.7, END, t))); tellPage() }
      return { front: !!front, slice: front ? (cut < FRONT.body[0] ? [...FRONT.n, cut] : null) : cut < OUT ? [0, 0, 1, cut] : null, dark: mix(0.2, 0.07, smooth(2, 3.5, t)), tone: mix(0.66, 0.46, smooth(2, 3.8, t)), words, face: front ? 1 - smooth(...FRONT.MELT, t) : wide ? 1 - smooth(...WIDE_MELT, t) : 1 - 0.9 * smooth(...MELT, t), warp: 1 - soft(front ? FRONT.FREE : same ? FREE_SAME : FREE, t), behind: front ? soft(FRONT.BEHIND, t) : same ? soft(BEHIND, t) : soft(FREE, t) }
    },
    /** in a frame: two unseen pictures, so that the graphics card has everything, then sleep */
    warmed() { if (--warm > 0) return wake(); graph.lift.fill(0); can().then(() => { if (window.brainReady) return; window.brainReady = true; tell(); if (!framed) start() }, () => {}) },
    /** one more unseen picture, when the head picture of the page has come in later */
    warmAgain() { if (asleep) { warm = 2; wake() } },
  }
  function start(place = null, door = null) { if (!asleep) return; rest_ = [0, 0]; head = place; front = place && door; size(w, h); asleep = false; warm = 0; if (calm()) { finish(); graph.calm(graph.lift) } else { layOut(); reset(); if (fixed !== null) t = +fixed; on = true } wake() }
  window.startIn = (place, door) => ready.then(() => start(place, door)) // door: "front" when the way begins on the front cut of "Minds and machines"
  /** back into the head the same way, from the middle of the way in or from anywhere in the finished brain. Close up, the note one reads and the names go first, then the way starts */
  window.backOut = (place, then, door = null) => {
    if (asleep || calm() || done) return false; head = place; front = door; size(w, h); done = then
    if (on) { goBack(); wake(); return true }
    const { read, inside } = me.back(), a = (away = apart()); document.body.classList.add("coming"); if (!read && !a.far) { leave(); return true }
    leaving = true; cam.goal.r = cam.now.r; if (inside) document.body.classList.add("leaving"); if (read) document.body.classList.add("read"); wake(); setTimeout(() => { if (leaving) leave() }, CLOSES); return true
  }
  /** how far the visitor stands from the place where the way in ends */
  function apart() { const n = structuredClone(cam.now), full = 2 * Math.PI, yaw = n.yaw - cam.start.yaw, a = { c: n.c.map((v, i) => v - cam.mid[i]), k: Math.log(cam.home / n.r), yaw: yaw - full * Math.round(yaw / full), pitch: n.pitch - cam.start.pitch }; a.far = Math.abs(a.yaw) > 0.7 || Math.abs(a.pitch) > 0.6 || a.k > 0.3 || Math.hypot(...a.c) > 20; return a }
  function leave() { leaving = false; away = apart(); rest_ = cam.shift.map((v, i) => v - cam.goalShift[i]); home = away.far ? 0 : 1; homeIn = clamp(0.6 + 0.3 * (Math.abs(away.yaw) + Math.abs(away.pitch) + Math.abs(away.k)), 0.8, 1.5); t = END; on = true; hold(); gate.fill(1); goBack(); wake() }
  window.holdIn = () => { if (warm > 0) return; me.back(); on = leaving = false; done = null; asleep = true; reset() }
  reset(); return me
}
