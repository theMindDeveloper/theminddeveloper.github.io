// Pictures, films, sound and papers of the notes. A picture becomes a WebP of a sensible size: that also takes out what a camera hides in it, such as the place.
// An SVG stays sharp as it is, if nothing in it can run or load something. Any other SVG becomes a WebP too.
// Beside picture.svg may stand picture.phone.svg, for narrow screens. It is found by its name.
import fs from "node:fs"; import path from "node:path"; import { createHash } from "node:crypto"; import { sharp } from "./tools.mjs"; import { slugOf, PICTURE, FILM, PAPER } from "./markdown.mjs"
const MOST = 1800
const RUNS = /<(?:script|foreignObject|iframe|animate|set|image|a)\b|<!ENTITY|\son\w+\s*=|javascript:|@import|href\s*=\s*["'](?!#)|url\(\s*["']?(?!#|data:font\/)/i
/** an SVG that may stay one, with its size. grey: only greys in it, for the journal */
function calmSvg(data, grey) {
  const s = data.toString("utf8"), open = /<svg\b[^>]*>/i.exec(s)?.[0]; if (!open || RUNS.test(s)) return null
  if (grey && [...s.matchAll(/#([0-9a-f]{6}|[0-9a-f]{3})\b/gi)].some(([, h]) => { const c = (h.length === 3 ? [...h].map((x) => x + x) : h.match(/../g)).map((x) => parseInt(x, 16)); return Math.max(...c) - Math.min(...c) > 16 })) return null
  const at = (k) => +(new RegExp(`\\s${k}="([\\d.]+)(?:px)?"`).exec(open)?.[1] ?? 0), box = /\sviewBox="([^"]+)"/i.exec(open)?.[1].trim().split(/[\s,]+/).map(Number), width = at("width") || box?.[2], height = at("height") || box?.[3]; return width && height ? { width: Math.round(width), height: Math.round(height) } : null
}
/** picture.svg -> picture.phone.svg, if it is there */
const beside = (root, file, mark) => { const f = file.replace(/(\.\w+)$/, `${mark}$1`); return fs.existsSync(path.join(root, f)) ? f : null }
/** width and height of an mp4 or mov, read from its header */
function filmSize(b) { for (let i = b.indexOf("tkhd"); i > 0; i = b.indexOf("tkhd", i + 4)) { const v = b[i + 4], at = i + 4 + (v ? 88 : 76); if (at + 8 > b.length) break; const w = b.readUInt32BE(at) >>> 16, h = b.readUInt32BE(at + 4) >>> 16; if (w && h) return { width: w, height: h } } return {} }
/** root: the folder with the notes. put(name, Buffer or { from }) keeps a file. old: the folder of the last run, for what is there already */
export function mediaOf({ root, address, put, old }) {
  const made = new Map()
  const one = (file, grey, say) => { const id = [file, grey].join("|"); if (!made.has(id)) made.set(id, make(file, grey, say)); return made.get(id) }
  return async (file, wish, { grey = false, say }) => {
    const narrow = PICTURE.test(file) && beside(root, file, ".phone"), phone = narrow && (await one(narrow, grey, say))
    return one(file, grey, say).then((m) => { if (!m) return null; const out = { ...m, ...(phone && { phone }) }; if (wish && m.width) { out.width = Math.min(wish.width, m.width); out.height = wish.height ?? Math.max(1, Math.round((m.height / m.width) * out.width)) } else if (wish) { out.width = wish.width; out.height = wish.height ?? Math.round((wish.width * 9) / 16) } return out })
  }
  async function make(file, grey, say) {
    const from = path.join(root, file); if (!fs.realpathSync(from).startsWith(fs.realpathSync(root) + path.sep)) { say(`the file ${file} lies outside the notes folder. It is left out`); return null }
    const data = fs.readFileSync(from), name = `${slugOf(path.basename(file).replace(/\.\w+$/, "")).slice(0, 50) || "file"}-${createHash("sha256").update(data).update(grey ? "grey" : "").digest("hex").slice(0, 8)}`
    const calm = /\.svg$/i.test(file) && calmSvg(data, grey); if (calm) { const to = `pictures/${name}.svg`; put(to, data); return { src: address + to, ...calm } }
    if (PICTURE.test(file)) try {
      const to = `pictures/${name}.webp`, before = old && path.join(old, to); if (before && fs.existsSync(before)) { const m = await sharp(before).metadata(); put(to, fs.readFileSync(before)); return { src: address + to, width: m.width, height: m.pageHeight ?? m.height } }
      const svg = /\.svg$/i.test(file); let s = sharp(data, { animated: /\.(gif|webp)$/i.test(file), ...(svg && { density: 192 }) }).autoOrient(); if (grey) s = s.grayscale().linear(1, -6)
      const { data: out, info } = await s.resize({ width: MOST, withoutEnlargement: true }).webp({ quality: 82 }).toBuffer({ resolveWithObject: true }); put(to, out); return { src: address + to, width: info.width, height: info.pageHeight ?? info.height }
    } catch (e) { say(`the picture ${file} cannot be read (${String(e.message).split("\n")[0]}). It is left out. Save it again as PNG or JPG`); return null }
    if (data.length > 25e6) say(`the file ${file} has ${(data.length / 1e6).toFixed(0)} MB and loads slowly. Make it smaller, below 25 MB`)
    const to = `files/${name}${path.extname(file).toLowerCase()}`; put(to, { from }); return { src: address + to, ...(FILM.test(file) && filmSize(data)) }
  }
}
/** the same file for the zip: as it is, but without what a camera hides in it */
export async function plainFile(from) { const data = fs.readFileSync(from); if (/\.(jpe?g|png|webp|tiff?|avif)$/i.test(from)) try { return await sharp(data, { animated: /\.webp$/i.test(from) }).autoOrient().toBuffer() } catch {} return data }
