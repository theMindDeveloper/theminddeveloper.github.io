// The packages the note tool uses. It installs none of its own: it takes those of the website, wherever that lies above this folder.
import fs from "node:fs"; import path from "node:path"; import { createRequire } from "node:module"; import { pathToFileURL } from "node:url"
const up = []; for (let d = import.meta.dirname; ; d = path.dirname(d)) { up.push(path.join(d, "website"), d); if (d === path.dirname(d)) break }
const SITE = up.find((d) => fs.existsSync(path.join(d, "node_modules/katex"))); if (!SITE) throw Error("The packages of the website are missing. Run pnpm install in the folder website first.")
const store = ["node_modules/satteri", "node_modules/.pnpm/node_modules/satteri"].map((p) => path.join(SITE, p)).find((p) => fs.existsSync(p)), need = createRequire(path.join(SITE, "x.js")), beside = createRequire(path.join(fs.realpathSync(path.dirname(store)), "x.js"))
export const { markdownToHtml } = await import(pathToFileURL(path.join(store, "dist/index.js")).href)
export const katex = need("katex"), sharp = need("sharp")
export const yaml = (() => { for (const r of [need, beside, createRequire(path.join(path.dirname(store), "x.js"))]) try { return r("yaml") } catch {} throw Error("The package yaml is missing in website/node_modules.") })()
