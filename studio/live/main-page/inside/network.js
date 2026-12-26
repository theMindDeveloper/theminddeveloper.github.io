// The net of the journal, without the brain: the index in the middle of the screen, the entries round it, their chapters round them.
//   const net = createNetwork(element, { data, onOpen, onPlace, words, keep })
// element: a box of the page with a size of its own (position: relative or absolute). data: network.json, { index, notes: [ { id, title, short, kind, parent, level } ] }; every place is found here.
// onOpen(id): somebody wants to read it. onPlace({ at, point }): where one is ("index" or an id) and what is pointed at (an id or null), for the words beside the net. keep(): the rectangle [left, top, right, bottom] of these words, in px of the element; what passes behind it goes dark.
// Two views. WHOLE: index, entries, and what they consist of as a fan that points away from the index. OPEN: one entry large, its chapters in the order one reads them, clockwise from the top; the rest of the net stands small beside it and is the way back.
// Depth means something: the beginning of a text stands in front, its end furthest back.
// A plain canvas, no WebGL. At rest nothing is drawn.
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t, smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t) }, arrive = (t) => 1 - Math.pow(1 - clamp(t, 0, 1), 4)
const KIND = { index: 0, entry: 1, part: 2 }, LENS = 1150 // how far away the visitor stands, in units: soft perspective
const TURN = { yaw: -0.16, pitch: 0.1 }, AWAKE = 7 // from where one looks at rest; seconds of slow life after the last touch
const SR = "position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap;margin:0;padding:0;list-style:none"
const make = (tag, props = {}, ...inside) => { const e = Object.assign(document.createElement(tag), props); e.append(...inside); return e }
const hit = (a, b) => a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1]
/** does the line from a to b run through the rectangle r */
const runs = (ax, ay, bx, by, r) => { let lo = 0, hi = 1; for (const [p, d, a, b] of [[ax, bx - ax, r[0], r[2]], [ay, by - ay, r[1], r[3]]]) { if (Math.abs(d) < 1e-6) { if (p < a || p > b) return false; continue } const u = (a - p) / d, v = (b - p) / d; lo = Math.max(lo, Math.min(u, v)); hi = Math.min(hi, Math.max(u, v)) } return lo < hi }

export function createNetwork(element, { data, onOpen = () => {}, onPlace = () => {}, words = {}, keep = () => null, ground = "#000" }) {
  const say = { net: "The network of all entries and their parts", index: "Index", ...words }, reduce = matchMedia("(prefers-reduced-motion: reduce)"), calm = () => reduce.matches
  const canvas = make("canvas", { ariaHidden: "true" }), c = canvas.getContext("2d"), list = make("ul"), box = make("div", { role: "group" }, canvas, list)
  canvas.style.cssText = "position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:pan-y;cursor:grab"; list.style.cssText = SR; box.style.cssText = "position:absolute;inset:0;overflow:hidden"; element.append(box)

  let nodes, up, kids, kind, deepness, order, N // order: the place of a part in its entry, 0 = beginning, 1 = end
  let P, V, T, size, here, lift, want, half, spots, names // where a box is, how fast it moves, where it wants to be, how big it is, what is seen of it
  let w = 0, h = 0, u = 1, base = 0, tall = false, dpr = 1, fonts = {}, zone = null, into = 0, hover = -1, focus = -1, held = -1, leaving = -1, lost = 0
  let running = false, last = 0, seen = false, born = -1, mouse = null, over = false, quiet = 0, phase = 0, swing = 0, told = "", mirror = 1, pace = 1
  const turn = { yaw: TURN.yaw, pitch: TURN.pitch, vy: 0, vp: 0, dragYaw: 0, dragPitch: 0 }, heart = [0, 0], heartGoal = [0, 0]

  // ---------- what there is ----------
  /** other data, or the same in another language: what is seen stays where it is */
  function take(next) {
    data = next; const old = nodes?.map((n) => n.id).join(), ids = new Map([["index", 0]]); nodes = [{ title: say.index, ...data.index, id: "index", kind: "index" }, ...data.notes.filter((n) => n.id !== "index")]; nodes.forEach((n, i) => ids.set(n.id, i)); N = nodes.length
    // a heading of the third level belongs to the one of the second before it: so the lines are the order of the text and not one bundle
    const above = new Map(); up = nodes.map((n, i) => { if (!i) return -1; const home = ids.get(n.parent) ?? 0; if (!home) return 0; const way = above.get(home) ?? []; while (way.length && nodes[way.at(-1)].level >= n.level) way.pop(); const u = way.at(-1) ?? home; way.push(i); above.set(home, way); return u })
    kids = nodes.map(() => []); up.forEach((u, i) => i && kids[u].push(i)); kind = nodes.map((n, i) => (!i ? KIND.index : up[i] === 0 ? KIND.entry : KIND.part)); deepness = nodes.map((_, i) => { let d = 0; while (up[i] >= 0) { i = up[i]; d++ } return d })
    order = nodes.map(() => 0); for (const e of kids[0]) { const all = below(e); all.forEach((i, k) => (order[i] = all.length > 1 ? k / (all.length - 1) : 0)) }
    if (nodes.map((n) => n.id).join() !== old) { P = nodes.map(() => [0, 0, 0]); V = nodes.map(() => [0, 0, 0]); T = nodes.map(() => [0, 0, 0]); spots = nodes.map(() => [0, 0, 0, 1]); half = new Float32Array(N); size = nodes.map(() => [0, 0]); here = nodes.map(() => [1, 1]); lift = new Float32Array(N).fill(1); want = new Float32Array(N).fill(1); names = nodes.map(() => ({ a: 0, goal: 0 })); into = 0; hover = focus = held = -1; told = "" }
    box.setAttribute("aria-label", say.net); write(); if (w) { place(); settle() } wake()
  }
  const below = (i) => kids[i].flatMap((k) => [k, ...below(k)]), nameOf = (n) => n.short ?? n.title, entry = (i) => { while (i > 0 && up[i] > 0) i = up[i]; return i }, inside = (i, root) => { while (i >= 0) { if (i === root) return true; i = up[i] } return false }
  const chapter = (i) => { while (up[i] > 0 && up[i] !== entry(i)) i = up[i]; return i }
  /** for the keyboard and for screen readers: the same boxes as buttons. Tab goes through what is open, Enter goes in or reads, Escape goes back */
  function write() {
    const on = list.contains(document.activeElement) ? document.activeElement.dataset.i : null
    const row = (i) => { const b = make("button", { type: "button", textContent: nodes[i].title }); if (nodes[i].lang) b.lang = nodes[i].lang; b.dataset.i = i; b.onclick = () => choose(i, false); b.onfocus = () => { if (!b.matches(":focus-visible")) return; focus = i; light(); wake() }; b.onblur = () => { focus = -1; light(); wake() }; return make("li", {}, b, ...(i && kids[i].length ? [make("ul", {}, ...kids[i].map(row))] : [])) }
    list.replaceChildren(row(0), ...kids[0].map(row)); reachable(); if (on !== null) list.querySelector(`[data-i="${on}"]`)?.focus({ preventScroll: true })
  }
  const reachable = () => { for (const b of list.querySelectorAll("button")) { const i = +b.dataset.i; b.tabIndex = kind[i] !== KIND.part || (into && inside(i, entry(into))) ? 0 : -1 } }

  // ---------- where everything stands ----------
  const say_ = (font) => { c.font = font; c.letterSpacing = font === fonts.big ? "-0.035em" : "0px" }
  /** a name in at most so many lines. at: where it may stand; "side" beside its box, "inner" on the side of the index, "free" wherever there is room, "under" */
  function setName(i, font, line, most, lines, at) {
    const n = names[i], text = nameOf(nodes[i]), key = [font, Math.round(most), lines, text].join("|"); n.at = at; n.font = font; n.line = line
    if (n.key !== key) { n.key = key; say_(font); const out = [""]; for (const word of text.split(" ")) { const next = out.at(-1) ? out.at(-1) + " " + word : word; if (c.measureText(next).width > most && out.at(-1) && out.length < lines) out.push(word); else out[out.length - 1] = next } if (lines === 1 && c.measureText(out[0]).width > most) { let t = out[0]; while (t.length > 8 && c.measureText(t + "…").width > most) t = t.slice(0, -1); out[0] = t.replace(/[\s,:.]+$/, "") + "…" } n.lines = out; n.w = Math.max(...out.map((l) => c.measureText(l).width)) } n.h = n.lines.length * line
  }
  const put = (i, x, y, z, px, shown = 1) => { T[i][0] = x; T[i][1] = y; T[i][2] = z; size[i][1] = px; here[i][1] = shown }
  const deep = (i, by) => mix(by, -by, order[i]) // the beginning in front, the end behind

  function place() {
    for (const n of names) n.at = null
    if (tall) into || kids[0].length > 2 ? column(into) : towers(); else into ? spread(into) : whole(w * 0.5, h * 0.515, 1)
    heartGoal[0] = T[into][0]; heartGoal[1] = T[into][1]
  }
  /** all entries round the index at x, y. The words stand at the top left, so no entry does. grow: 1 on the whole screen, less as the small net beside an open entry; but: the open one */
  function whole(x, y, grow, but = 0) {
    const E = kids[0], n = E.length, many = n > 2, small = grow < 1, reach = many ? clamp((Math.PI * 1.45 * Math.hypot(w * 0.3, h * 0.3)) / n / 2.1, 46 * u, 225 * u) : 232 * u; put(0, x, y, 0, (small ? 13 : 17) * u); setName(0, fonts.name, 20 * u, 220 * u, 1, small ? "under" : "free")
    const others = E.filter((e) => e !== but), m = others.length
    others.forEach((e, k) => { const a = small ? (m === 1 ? Math.PI - 0.46 : mix(4.55, 1.75, k / (m - 1))) /* away from the open one */ : n === 1 ? -0.3 : n === 2 ? [-0.3, Math.PI - 0.46][k] : mix(-1.5, 2.85, k / (n - 1)), far = many ? (n > 5 ? (k % 2 ? 1.17 : 0.86) : 1) : 1, ex = x + Math.cos(a) * w * (many ? 0.33 : 0.275) * far * grow, ey = y + Math.sin(a) * h * (many ? 0.32 : 0.36) * far * grow, z = (k % 2 ? -40 : 60) * u * grow
      put(e, ex, ey, z, (small ? 8 : 12) * u); setName(e, small ? fonts.name : fonts.big, (small ? 20 : 27) * u, (small ? 160 : 262) * u, 3, small ? "free" : "inner"); fan(e, ex, ey, z, Math.atan2(ey - y, (ex - x) * 1.6), many ? Math.min(reach * grow, Math.max(50 * u * grow, Math.min(h * 0.5 * grow - Math.abs(ey - y), w * 0.5 * grow - Math.abs(ex - x)) * 0.86)) : reach * grow, grow) })
  }
  /** what an entry consists of, as a fan that points away from the index; its name stands on the free side */
  function fan(e, x, y, z, out, reach, grow) {
    const own = kids[e], weight = own.map((i) => 1 + below(i).length * 0.55), all = weight.reduce((a, b) => a + b, 0), wide = Math.min(3.2, 0.5 * all), side = Math.cos(out) < 0 ? -1 : 1; let sum = 0
    const twigs = (i, a, r, part) => kids[i].forEach((j, k) => { const b = a + (kids[i].length > 1 ? (k / (kids[i].length - 1) - 0.5) * part : 0) * side, q = r + reach * (kids[j].length ? 0.2 : 0.28 + (k % 2 ? 0.08 : 0)); put(j, x + Math.cos(b) * q, y + Math.sin(b) * q, z + deep(j, 120 * u * grow), (grow < 1 ? 3 : 5) * u); setName(j, fonts.small, 19 * u, 240 * u, 2, "free"); twigs(j, b, q, Math.max(0.3, part * 0.35)) })
    own.forEach((i, k) => { const mid = (sum + weight[k] / 2) / all - 0.5, part = (weight[k] / all) * wide, a = out + mid * wide * side, r = reach * (0.62 + (k % 2 ? 0.1 : 0)); sum += weight[k]; put(i, x + Math.cos(a) * r, y + Math.sin(a) * r, z + deep(i, 120 * u * grow), (grow < 1 ? 4 : 7) * u); setName(i, fonts.name, 20 * u, 260 * u, 2, "free"); twigs(i, a, r, part * 0.86) })
  }
  /** one entry large: chapters on both sides, clockwise from the top. Every name has a row of its own, so none touches a line or another name */
  function spread(root) {
    const left = zone ? zone[2] : w * 0.27, X = (left + w - 40 * u) / 2 - 72 * u, Y = h * 0.5, H = h - 164 * u, rx = 196 * u, wide = [w - 34 * u - X - rx - 26 * u, X - rx - left - 40 * u, X - rx - left - 40 * u].map((v) => Math.max(140 * u, v)) /* px for a name in each room */, ix = (zone ? zone[0] : 40 * u) + 178 * u, iy = Math.min(h - 210 * u, h * 0.675)
    whole(ix, iy, 0.27, entry(root)); put(root, X, Y, 0, 15 * u); setName(root, fonts.big, 27 * u, 300 * u, 3, null)
    // rows: a chapter needs its own, and one for everything in it; half of these stand above it, half below
    const own = kids[root], row = 25 * u, airy = (k) => (parts[k].length > 6 ? 24 : parts[k].length ? 5 : 0) * u /* between a chapter's name and its first part */, tallness = own.map((i) => { setName(i, fonts.name, 20 * u, wide[1], 2, "side"); return Math.max(34 * u, names[i].h + 13 * u) }), parts = own.map(below), need = own.map((_, k) => tallness[k] + parts[k].length * row + 2 * airy(k))
    // three rooms: the right side, and the left one below and above the line that comes in from the index
    const gap = 74 * u, line = mix(Y, iy, rx / (X - ix)) - gap / 2, top = (h - H) / 2, room = [H, Math.max(60 * u, top + H - line - gap), Math.max(60 * u, line - top)], start = [top, line + gap, top], total = need.reduce((a, b) => a + b, 0), bins = [[], [], []]
    const sums = [0]; need.forEach((v) => sums.push(sums.at(-1) + v)); let least = 1e9, cut = [own.length, own.length]
    for (let a = Math.min(1, own.length); a <= own.length; a++) for (let b = a; b <= own.length; b++) { const full = [sums[a] / room[0], (sums[b] - sums[a]) / room[1], (total - sums[b]) / room[2]], v = Math.max(...full, 0.62) * 4 + Math.max(...full) - Math.min(...full); if (v < least - 1e-6) { least = v; cut = [a, b] } } // no room fuller than it must be, then all three alike
    own.forEach((_, k) => bins[k < cut[0] ? 0 : k < cut[1] ? 1 : 2].push(k))
    bins.forEach((bin, b) => {
      if (b) bin.reverse() /* on the left one reads upwards: clockwise */; const sum = bin.reduce((s, k) => s + need[k], 0), press = Math.min(1, room[b] / sum), air = Math.min(64 * u, Math.max(0, room[b] - sum) / (bin.length + 0.3)), side = b ? -1 : 1; let y = start[b] + (b === 1 ? 0 : (room[b] - sum * press - air * Math.max(0, bin.length - 1)) / 2)
      for (const k of bin) { const i = own[k], all = parts[k], over = Math.floor(all.length / 2), r = row * press, mid = y + (over * row + tallness[k] / 2 + (over ? airy(k) : 0)) * press, off = clamp((mid - Y) / (H / 2 + 40 * u), -0.97, 0.97), x = X + side * rx * Math.max(0.42, Math.sqrt(1 - off * off)), reach = (Math.max(over, all.length - over) + 1.2) * row
        put(i, x, mid, deep(i, 135 * u), 9.5 * u); setName(i, fonts.name, 20 * u, wide[b], 2, "side"); names[i].side = side
        all.forEach((j, q) => { const edge = (tallness[k] / 2 - 14 * u + airy(k)) * press, dy = q < over ? -(over - q) * r - edge : (q - over + 1) * r + edge, steep = (names[i].h / 2 + 3 * u) / (15.5 * u) /* the line to a part leaves below or above the chapter's name, never through it */, most = Math.abs(dy) / steep, wish = clamp(reach * 0.62, 44 * u, 92 * u) * Math.sqrt(Math.max(0.1, 1 - (dy / (reach + edge)) ** 2)), dx = (q === over || q === over - 1 ? Math.min(most, wish * 1.1) : (wish ** -4 + (most * 0.86) ** -4) ** -0.25) /* the two beside the name stand furthest out, so no line runs through their boxes */ + (deepness[j] - deepness[i] - 1) * 22 * u; put(j, x + side * dx, mid + dy, deep(j, 135 * u), 6.5 * u); setName(j, fonts.small, 18 * u, Math.max(150 * u, wide[b] + rx - Math.abs(x - X) - dx - 6 * u), 1, "side"); names[j].side = side })
        y += need[k] * press + air } })
  }
  /** a place that is higher than wide: one or two entries stand above and below the index. More of them stand below each other, as the chapters do (column) */
  function towers() {
    const E = kids[0], n = E.length, reach = clamp(h * 0.18, 50, 112), y0 = n === 1 ? h * 0.66 : h * 0.5; put(0, w * 0.5, y0, 0, 15); setName(0, fonts.name, 19, 200, 1, "free")
    E.forEach((e, k) => { const side = k % 2 ? -1 : 1, x = w * 0.5 + side * w * 0.1, y = n === 1 ? h * 0.28 : [h * 0.245, h * 0.755][k], z = k % 2 ? -50 : 50; put(e, x, y, z, 11); setName(e, fonts.big, 21, Math.min(178, w * 0.46), 4, "inner"); fan(e, x, y, z, Math.atan2(y - y0, (x - w / 2) * 2.4), reach, 0.8) })
  }
  /** on the phone: what is open stands at the left, what belongs to it below each other with its name, first to last */
  function column(root) {
    const own = kids[root], n = own.length, row = clamp((h - 26) / Math.max(n, 1), 44, 84), x0 = 34, X = Math.min(w * 0.33, 150), y0 = (h - row * n) / 2, from = up[root]
    for (let i = 0; i < N; i++) put(i, x0, inside(i, root) ? h / 2 : -60, -60, 4, 0)
    put(root, x0, h / 2, 0, 14); names[0].at = null; if (from >= 0) put(from, x0, 22, 0, from ? 10 : 13)
    own.forEach((i, k) => { const y = y0 + (k + 0.5) * row, bow = Math.sqrt(Math.max(0, 1 - ((y - h / 2) / (h / 2 + 60)) ** 2)), x = x0 + 34 + (X - x0 - 34) * bow; put(i, x, y, mix(60, -60, n > 1 ? k / (n - 1) : 0.5), 9.5); setName(i, fonts.name, 18, w - x - 34, 2, "side"); names[i].side = 1
      const more = kids[i]; more.forEach((j, q) => { const a = more.length > 1 ? q / (more.length - 1) - 0.5 : 0; put(j, x - 15 - 4 * Math.cos(a * 3), y + a * Math.min(26, more.length * 7), T[i][2] - 20, 3.5) }) })
  }

  // ---------- what is bright and what is quiet ----------
  const called = () => (leaving >= 0 ? leaving : focus >= 0 ? focus : hover >= 0 ? hover : held)
  function light() {
    const one = called(), way = new Set(); for (let i = one; i >= 0; i = up[i]) way.add(i)
    for (let i = 0; i < N; i++) want[i] = one < 0 ? (!into || !i || inside(i, entry(into)) ? 1 : 0.42) : i === one ? 1.5 : way.has(i) ? 1.05 : leaving >= 0 ? 0 : !one ? (kind[i] === KIND.entry ? 1 : 0.5) : up[i] === one ? 1.05 : inside(i, one) ? 0.95 : 0.24
    const key = into + " " + one; if (key === told) return; told = key; onPlace({ at: nodes[into].id, point: one < 0 || one === into ? null : nodes[one].id }); if (!tall) zone = keep()
  }
  /** into an entry (on the phone also into a chapter), or 0: the whole net */
  function go(i, still = false) { if (!nodes[i] || (i && !kids[i].length)) return; into = i; hover = held = -1; mouse = null /* what comes to lie under a resting mouse is not meant */; quiet = 0; turn.dragYaw = turn.dragPitch = 0; reachable(); light(); stretch(); place(); if (still || calm()) settle(); wake() }
  /** somebody chose a box: an entry opens first, everything else is read at once. With a finger the first touch shows what it is */
  function choose(i, finger) {
    if (!i) return into ? go(0) : onOpen("index"); const mine = into && inside(i, entry(into))
    if (kind[i] === KIND.entry && !mine && kids[i].length) return go(i)
    if (finger) { if (!mine) return go(entry(i)); if (tall && i !== into && (i === up[into] || kids[i].length)) return go(i); if (held !== i && i !== into) { held = i; light(); return wake() } }
    read(i)
  }
  /** the way from the index to the box stays lit, the rest goes: then the page changes */
  function read(i) { if (leaving >= 0) return; if (calm()) return onOpen(nodes[i].id); leaving = i; light(); wake(); setTimeout(() => onOpen(nodes[i].id), 260); setTimeout(back, 2500) }
  const back = () => { if (leaving < 0) return; leaving = -1; light(); wake() }
  const settle = () => { for (let i = 0; i < N; i++) { for (let k = 0; k < 3; k++) { P[i][k] = T[i][k]; V[i][k] = 0 } size[i][0] = size[i][1]; here[i][0] = here[i][1] } heart[0] = heartGoal[0]; heart[1] = heartGoal[1] }

  // ---------- size ----------
  function fit(r) { w = r.width; h = r.height; dpr = Math.min(devicePixelRatio || 1, tall ? 3 : 2); canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr) }
  /** the phone needs a row for every chapter: the place grows with a long entry */
  function stretch() { const least = !tall ? 0 : into ? kids[into].length * 46 + 26 : kids[0].length > 2 ? kids[0].length * 58 + 26 : 0; element.style.minHeight = least > base ? least + "px" : ""; const r = box.getBoundingClientRect(); if (Math.abs(r.height - h) > 0.5) fit(r) }
  function measure() { for (const n of names) n.drawn = n.old = null;
    const r = box.getBoundingClientRect(); if (!r.width || !r.height) return; const first = !w, was = tall; tall = r.width < r.height * 1.05 || r.width < 700; if (!into || first) base = r.height; fit(r); u = tall ? 1 : clamp(Math.min(w / 1440, h / 824), 0.8, 1.5); zone = keep()
    const own = getComputedStyle(element), wide = own.getPropertyValue("--wide") || own.fontFamily; fonts = { big: `330 ${tall ? 17 : Math.max(18, 22 * u)}px ${wide}`, name: `500 ${tall ? 15 : Math.max(15, 15.5 * u)}px ${own.fontFamily}`, small: `400 ${Math.max(14, 14.5 * u)}px ${own.fontFamily}` }
    if (was !== tall && into) into = entry(into); stretch(); place(); if (!running || first) settle(); light(); wake()
  }

  // ---------- drawing ----------
  function wake() { if (running || !seen || document.hidden || !w) return; running = true; last = 0; requestAnimationFrame(tick) }
  /** the arrival: first the index, then everything comes out of what it hangs on, in the order one reads it */
  const grown = (i, age) => (!i || calm() ? 1 : arrive((age - [0, 0.12, 0.5, 0.72, 0.85][Math.min(4, deepness[i])] - (kind[i] === KIND.part ? 0.5 * Math.sqrt(order[i]) : 0)) / 0.95))
  function tick(t) {
    if (!seen || document.hidden || !box.isConnected) { running = false; return }
    const dt = last ? clamp((t - last) / 1000, 0.001, 0.034) : 1 / 60, still = calm(), soft = 1 - Math.exp(-dt * 6), f = still ? 1 : 1 - Math.exp(-dt * 11); last = t; let moves = false; if (born < 0) born = still ? t - 1e5 : t; const age = (t - born) / 1000; quiet += dt
    // the way there: every box is drawn to its place by a soft spring, the small ones a little later than what they hang on. It can be turned round at any moment
    if (still) settle(); else { for (let i = 0; i < N; i++) { const s = 6.4 - Math.min(3, deepness[i]) * 0.45; for (let k = 0; k < 3; k++) { const d = T[i][k] - P[i][k]; if (Math.abs(d) < 0.05 && Math.abs(V[i][k]) < 0.6) { P[i][k] = T[i][k]; V[i][k] = 0; continue } V[i][k] += (d * s * s - V[i][k] * 2 * s) * dt; P[i][k] += V[i][k] * dt; moves = true } for (const p of [size[i], here[i]]) { const d = p[1] - p[0]; if (Math.abs(d) < 0.01) p[0] = p[1]; else { p[0] += d * soft; moves = true } } }
      for (let k = 0; k < 2; k++) { const d = heartGoal[k] - heart[k]; if (Math.abs(d) < 0.05) heart[k] = heartGoal[k]; else { heart[k] += d * soft; moves = true } } }
    // left alone it breathes for some seconds and then stands still. Under a mouse nothing moves by itself: a box one aims at stays where it is; only dragging turns the net
    const alive = !still && !hands.size && hover < 0 && focus < 0 && quiet < AWAKE ? 1 : 0; pace = clamp(pace + (over ? -dt * 8 : dt), 0, 1); if (!over || still) swing += clamp(alive - swing, -dt * 0.9, dt * 0.8); if (swing > 0.001 && pace > 0) { phase += dt * 0.55 * swing * pace; moves = true }
    for (const [k, v, g] of [["yaw", "vy", TURN.yaw + turn.dragYaw], ["pitch", "vp", (tall ? 0 : TURN.pitch) + turn.dragPitch]]) { const d = g - turn[k]; if (still || (Math.abs(d) < 1e-4 && Math.abs(turn[v]) < 1e-3)) { turn[k] = g; turn[v] = 0 } else { turn[v] += (d * 36 - turn[v] * 12) * dt; turn[k] += turn[v] * dt; moves = true } }
    const Y = turn.yaw + Math.sin(phase) * 0.05 * swing - (still ? 0 : 0.5 * (1 - arrive(age / 2))), X = turn.pitch + (tall ? 0 : Math.sin(phase * 0.7) * 0.02 * swing), cy = Math.cos(Y), sy = Math.sin(Y), cx = Math.cos(X), sx = Math.sin(X), lens = LENS * (tall ? 0.8 : u); mirror = cy < 0 ? -1 : 1
    for (let i = 0; i < N; i++) { const x = P[i][0] - heart[0], y = P[i][1] - heart[1], z = P[i][2], a = x * cy + z * sy, b = -x * sy + z * cy, d = y * cx - b * sx, e = y * sx + b * cx, k = lens / Math.max(lens * 0.3, lens - e), s = spots[i]; s[0] = heart[0] + a * k; s[1] = heart[1] + d * k; s[2] = e; s[3] = k }
    if (age < 2.7) { moves = true; for (let i = 1; i < N; i++) { const g = grown(i, age); if (g < 1) { const p = spots[up[i]], s = spots[i]; s[0] = mix(p[0], s[0], g); s[1] = mix(p[1], s[1], g) } } }
    for (let i = 0; i < N; i++) { const d = want[i] - lift[i]; if (Math.abs(d) < 0.004) lift[i] = want[i]; else { lift[i] += d * f; moves = true } half[i] = Math.max(1.25, (size[i][0] / 2) * Math.pow(spots[i][3], 1.6) * (1 + 0.12 * Math.max(0, lift[i] - 1))) }
    paint(age); if (title(dt, age)) moves = true; if (point(dt)) moves = true
    if (moves) requestAnimationFrame(tick); else running = false
  }
  /** what the mouse means. On the way from a chapter to one of its parts there is nothing under it for a moment: the chapter stays called */
  function point(dt) {
    if (!mouse || hands.size || leaving >= 0) return false; const i = find(...mouse); canvas.style.cursor = i >= 0 ? "pointer" : ""; if (i === hover) { lost = 0; return false }
    if (i < 0) { lost += dt; if (near(hover)) return false; if (lost < 0.16) return true } lost = 0; hover = i; light(); return true
  }
  function near(i) { if (!into || kind[i] !== KIND.part || !inside(i, into)) return false; const r = [1e9, 1e9, -1e9, -1e9], k = chapter(i); if (!kids[k].length) return false; for (const j of [k, ...below(k)]) for (const [x, y] of [spots[j], ...(names[j].r ? [names[j].r, names[j].r.slice(2)] : [])]) { r[0] = Math.min(r[0], x); r[1] = Math.min(r[1], y); r[2] = Math.max(r[2], x); r[3] = Math.max(r[3], y) } return mouse[0] > r[0] - 8 && mouse[0] < r[2] + 8 && mouse[1] > r[1] - 8 && mouse[1] < r[3] + 8 }
  const far = (z) => mix(0.5, 1, smooth(-230 * u, 110 * u, z)) // further back: darker
  const behind = (x, y) => (zone && !tall ? 1 - 0.88 * smooth(26, 0, Math.max(zone[0] - x, x - zone[2], zone[1] - y, y - zone[3], 0)) : 1) // nothing runs through the words
  function paint(age) {
    c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, w, h); c.lineCap = "butt"; const open = calm() ? 1 : arrive(age / 0.5)
    // a line is as bright at each end as the box there and gets thinner towards the back: that is what tells the depth
    for (let i = 1; i < N; i++) { const p = spots[i], q = spots[up[i]], a = here[i][0] * Math.min(1, here[up[i]][0] * 1.2); if (a < 0.02) continue; const v = Math.min(lift[i], Math.max(lift[up[i]], 0.6)), calls = clamp((v - 1) * 3, 0, 1), own = (v < 1 ? mix(0.02, 0.5, smooth(0.1, 1, v)) : mix(0.5, 0.95, calls)) * a, one = own * mix(far(p[2]), 1, calls * 0.6) * behind(p[0], p[1]), two = own * mix(far(q[2]), 1, calls * 0.6) * behind(q[0], q[1]); if (one + two < 0.02) continue
      if (Math.abs(one - two) < 0.04) c.strokeStyle = `rgba(226,227,225,${((one + two) / 2).toFixed(3)})`; else { const g = c.createLinearGradient(p[0], p[1], q[0], q[1]); g.addColorStop(0, `rgba(226,227,225,${one.toFixed(3)})`); g.addColorStop(1, `rgba(226,227,225,${two.toFixed(3)})`); c.strokeStyle = g } c.lineWidth = clamp(1.15 * Math.pow((p[3] + q[3]) / 2, 2.2), 0.7, 1.7); c.beginPath(); c.moveTo(p[0], p[1]); c.lineTo(q[0], q[1]); c.stroke() }
    const square = (x, y, q, v) => { c.fillStyle = v < 0 ? ground : `rgb(${v},${v},${v})`; c.fillRect(x - q, y - q, 2 * q, 2 * q) }
    for (const i of spots.map((_, i) => i).sort((i, j) => spots[i][2] - spots[j][2])) { const [x, y, z] = spots[i], a = here[i][0] * (i ? smooth(0, 0.25, grown(i, age)) : open); if (a < 0.02 || x < -40 || x > w + 40 || y < -40 || y > h + 40) continue; const q = half[i] * (i ? 1 : mix(0.9, 1, open)), v = Math.round(255 * clamp(mix(far(z), 1, kind[i] === KIND.part ? 0.15 : 0.55) * mix(0.14, 0.97, smooth(0, 1, lift[i])) * behind(x, y) + Math.max(0, lift[i] - 1), 0, 1)); c.globalAlpha = a
      if (!i) { const e = Math.max(1.4, q * 0.17); square(x, y, q + 3 * e + 1, -1); square(x, y, q + 3 * e, v); square(x, y, q + 1.8 * e, -1) } else { if (i === focus) { square(x, y, q + 5, -1); square(x, y, q + 4.5, 255); square(x, y, q + 3, -1) } square(x, y, q + 1.2, -1) } square(x, y, q, v) }
    c.globalAlpha = 1
  }
  /** the names. In an open entry every name has its row; elsewhere it takes the first free place beside its box */
  function title(dt, age) {
    const one = called(), taken = zone && !tall ? [zone] : []; let moves = false; c.textBaseline = "middle"
    for (const n of names) { n.goal = 0; const d = n.drawn; if (d && d.lines !== n.lines && d.lines?.join("\n") + d.font !== n.lines?.join("\n") + n.font) { if (n.a > 0.04 && !calm()) n.old = { ...d, a: n.a }; n.a = 0; n.pick = undefined; n.drawn = null } } // a name that is set anew goes out as it stood, then comes back in its new form
    const off = (i) => half[i] * (i ? 1 : 1.62) + (kind[i] === KIND.part ? 8 : 12) * Math.max(1, u * 0.9)
    const asks = (i) => { if (!names[i].at || here[i][1] < 0.5) return false; if (i === one || !i) return true; if (kind[i] === KIND.entry) return !into || inside(into, i); if (!into || !inside(i, entry(into))) return false; return tall || up[i] === into || (one > 0 && one !== into && chapter(i) === chapter(one)) }
    const rank = (i) => (i === one ? 0 : i === 0 ? 1 : kind[i] === KIND.entry ? 2 : up[i] === into ? 3 : 4)
    for (const i of names.map((_, k) => k).filter(asks).sort((a, b) => rank(a) - rank(b) || order[a] - order[b])) {
      const n = names[i], [x, y] = spots[i], q = off(i), H = n.h / 2; let places = [[1, 0.8], [-1, 0.8], [1, -0.8], [-1, -0.8], [1, 0], [-1, 0], [0, 1], [0, -1]]
      if (n.at === "side") places = [[n.side * mirror, 0]]; else if (n.at === "under") places = [[0, 1], [0, -1]]; else if (n.at === "inner") { const s = x < spots[0][0] ? 1 : -1, v = y < spots[0][1] ? -1 : 1; places = tall ? [[-s, -v * 0.5], [s, -v * 0.5], [s, -v * 0.9], [-s, -v * 0.9], [s, 0], [-s, 0]] : [[s, v], [s, v * 0.7], [s, 0], [s, -v], [0, v], [0, -v]] }
      let best = null, least = 1e9; places.forEach(([sx, sy], k) => { const X = x + sx * (q + n.w / 2), Y = sx ? y + sy * H : y + sy * (q + H), r = [X - n.w / 2 - 4, Y - H, X + n.w / 2 + 4, Y + H]; if (r[0] < 4 || r[2] > w - 4 || r[1] < 2 || r[3] > h - 2) { if (i !== one) return; const a = Math.max(0, 6 - r[0]) - Math.max(0, r[2] - w + 6), b = Math.max(0, 4 - r[1]) - Math.max(0, r[3] - h + 4); r[0] += a; r[2] += a; r[1] += b; r[3] += b } if (taken.some((o) => hit(r, o))) return
        let v = k * 0.5 - (n.pick === k && n.a > 0.02 ? 1.5 : 0); if (n.at !== "side") { const thin = [r[0] + 2, r[1] + 3, r[2] - 2, r[3] - 3]; for (let j = 1; j < N; j++) { if (here[j][1] < 0.5) continue; const dim = want[j] < 0.5 ? 0.15 : 1, p = spots[j], o = spots[up[j]], m = half[j] + 2; if (j !== i && hit(r, [p[0] - m, p[1] - m, p[0] + m, p[1] + m])) v += 8 * dim; if (runs(p[0], p[1], o[0], o[1], thin)) v += 10 * dim } } if (v < least) { least = v; best = { k, r, sx } } })
      if (!best) continue; const swap = n.a > 0.02 && n.pick !== undefined && best.k !== n.pick; if (!swap) { n.pick = best.k; n.sx = best.sx; n.dx = best.r[0] + 4 - x; n.dy = (best.r[1] + best.r[3]) / 2 - y; const d = n.drawn; if (d && n.a > 0.04 && !calm() && Math.abs(d.dx - n.dx) + Math.abs(d.dy - n.dy) > 14) { n.old = { ...d, a: n.a }; n.a = 0; n.drawn = null } } taken.push(best.r)
      n.goal = swap ? 0 : i === one || i === into ? 1 : leaving >= 0 ? (inside(one, i) ? 1 : 0) : one > 0 ? (inside(one, i) ? 1 : inside(i, one) ? 0.92 : kind[i] === KIND.part && up[i] !== into && chapter(i) === chapter(one) ? 0.5 : 0.3) : kind[i] === KIND.part ? mix(0.76, 1, smooth(-150 * u, 60 * u, spots[i][2])) : into && !inside(into, i) ? 0.55 : 1 }
    // while boxes travel no name is read: they go out at once and come back when their box is nearly there
    names.forEach((n, i) => { const away = calm() ? 0 : Math.hypot(P[i][0] - T[i][0], P[i][1] - T[i][1]), g = away > 24 * u ? 0 : n.goal * (age < 2.7 && !calm() ? smooth(0.55, 0.95, grown(i, age - 0.25)) * (i ? 1 : smooth(0.1, 0.5, age)) : 1), d = (n.old ? 0 : g) - n.a; if (n.old) { const o = n.old, [ox, oy] = spots[i], left = ox + o.dx; say_(o.font); c.textAlign = o.sx < 0 ? "right" : o.sx ? "left" : "center"; c.globalAlpha = o.a; c.fillStyle = "#efefef"; o.lines.forEach((l, k) => c.fillText(l, o.sx < 0 ? left + o.w : o.sx ? left : left + o.w / 2, oy + o.dy + (k - (o.lines.length - 1) / 2) * o.line)); o.a *= Math.exp(-dt * 18); if (o.a < 0.02) n.old = null; moves = true }
      if (Math.abs(d) < 0.01) n.a = n.old ? 0 : g; else { n.a += d * (calm() ? 1 : 1 - Math.exp(-dt * (g > n.a ? 8 : 16))); moves = true } n.r = null; if (n.a < 0.02 || !n.lines) return; n.drawn = { lines: n.lines, font: n.font, line: n.line, w: n.w, sx: n.sx, dx: n.dx, dy: n.dy }
      const [x, y] = spots[i], X = x + n.dx, Y = y + n.dy; if (n.goal) n.r = [X - 6, Y - n.h / 2 - 1, X + n.w + 6, Y + n.h / 2 + 1]; say_(n.font); c.textAlign = n.sx < 0 ? "right" : n.sx ? "left" : "center"; const at = n.sx < 0 ? X + n.w : n.sx ? X : X + n.w / 2; c.globalAlpha = n.a; c.fillStyle = "#efefef"
      n.lines.forEach((l, k) => { const line = Y + (k - (n.lines.length - 1) / 2) * n.line; if (n.at === "free" && i) { c.strokeStyle = ground; c.lineWidth = 6; c.lineJoin = "round"; c.strokeText(l, at, line) } c.fillText(l, at, line) }) }); c.globalAlpha = 1; return moves
  }

  // ---------- hands ----------
  const hands = new Map(); let gone = 0
  function find(x, y, slack = 9) { const k = names.findIndex((n, i) => n.r && n.a > 0.2 && here[i][1] && x > n.r[0] && x < n.r[2] && y > n.r[1] && y < n.r[3]); if (k >= 0) return k; let best = -1, least = slack; for (let i = 0; i < N; i++) { if (here[i][1] < 0.5) continue; const s = spots[i], d = Math.max(Math.abs(x - s[0]), Math.abs(y - s[1])) - half[i] * (i ? 1 : 1.5); if (d < least) { least = d; best = i } } return best }
  const spot = (e) => { const r = canvas.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top] }
  canvas.addEventListener("pointerdown", (e) => { if (e.button) return; canvas.setPointerCapture(e.pointerId); hands.set(e.pointerId, spot(e)); if (hands.size === 1) gone = 0; canvas.style.cursor = "grabbing" })
  canvas.addEventListener("pointermove", (e) => { const p = hands.get(e.pointerId), q = spot(e); mouse = e.pointerType === "mouse" ? q : null; if (mouse) over = true; quiet = 0; if (!p) return wake(); const dx = q[0] - p[0], dy = q[1] - p[1]; gone += Math.abs(dx) + Math.abs(dy); hands.set(e.pointerId, q); if (gone < 5 || hands.size > 1) return; if (hover >= 0) { hover = -1; light() } turn.dragYaw += dx * 0.005; turn.dragPitch = clamp(turn.dragPitch - dy * (tall ? 0 : 0.004), -0.9, 0.9); wake() })
  const end = (e) => { const was = hands.delete(e.pointerId); canvas.style.cursor = ""; if (was && e.type === "pointerup" && gone < 5 && !hands.size) { const finger = e.pointerType !== "mouse", i = find(...spot(e), finger ? 24 : 9); if (i >= 0) choose(i, finger); else if (held >= 0) { held = -1; light() } else if (into) go(tall ? up[into] : 0) } wake() }
  canvas.addEventListener("pointerup", end); canvas.addEventListener("pointercancel", end)
  canvas.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse") { over = true; quiet = 0; wake() } }); canvas.addEventListener("pointerleave", () => { over = false; mouse = null; if (hover >= 0) { hover = -1; light() } wake() })
  /** Escape goes back, also after a click, when nothing has the focus. Whatever else has it (a search field, a dialog) keeps its own Escape */
  const escape = (e) => { const at = document.activeElement, mine = element.contains(at) || box.parentElement?.closest("section")?.contains(at); if (e.key !== "Escape" || e.defaultPrevented || !into || !(mine || !at || at === document.body)) return; const r = box.getBoundingClientRect(); if (r.bottom < 80 || r.top > innerHeight - 80) return; const from = entry(into), inList = list.contains(at); go(0); if (inList) list.querySelector(`[data-i="${from}"]`)?.focus() }; document.addEventListener("keydown", escape)

  take(data); const watch = new ResizeObserver(() => { const r = box.getBoundingClientRect(); if (Math.abs(r.width - w) > 0.5 || Math.abs(r.height - h) > 0.5) measure() }), see = new IntersectionObserver(([e]) => { seen = e.isIntersecting && (born >= 0 || e.intersectionRatio > 0.45 || e.intersectionRect.height > innerHeight * 0.45); if (seen) { quiet = 0; wake() } }, { threshold: [0, 0.1, 0.2, 0.3, 0.46, 0.6] })
  const shown = () => { back(); wake() }; watch.observe(box); see.observe(box); document.addEventListener("visibilitychange", shown); addEventListener("pageshow", back); document.fonts?.ready.then(() => { for (const n of names) n.key = ""; if (w) measure() })
  return {
    /** the same net with other words, or a new one */ renew(next, more = {}) { Object.assign(say, more); take(next) },
    /** into an entry by its id; without one: the whole net */ go: (id, still) => go(Math.max(0, nodes.findIndex((n) => n.id === id)), still),
    /** one step out */ out: () => go(0),
    get running() { return running }, get at() { return nodes[into].id }, get nodes() { return nodes.map((n, i) => ({ id: n.id, up: up[i], kids: kids[i].length, x: spots[i][0], y: spots[i][1], z: spots[i][2], half: half[i], shown: here[i][1] > 0.5, want: want[i], name: names[i].goal > 0 && names[i].a > 0.05 ? names[i].r : null })) },
    stop() { watch.disconnect(); see.disconnect(); document.removeEventListener("visibilitychange", shown); document.removeEventListener("keydown", escape); removeEventListener("pageshow", back); box.remove() },
  }
}
