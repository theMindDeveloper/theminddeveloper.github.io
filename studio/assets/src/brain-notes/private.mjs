// Is there something in the public notes that the site hides? In a public repository everybody could read it. Then this ends with 1, and the site is not built.
//   node private.mjs [folder with the notes] [--github]
// Everything in notes/ has to be visible on the site. What is not ready lies in drafts/, beside notes/, which never goes into the repository.
import fs from "node:fs"; import path from "node:path"; import { pathToFileURL } from "node:url"; import { readFolder, lineOf } from "./vault.mjs"; import { commentsIn } from "./markdown.mjs"
/** -> [{ file, line, text }] */
export function hiddenIn(root) {
  const out = [], vault = readFolder(root, () => {}), say = (file, line, text) => out.push({ file, line, text })
  for (const n of vault.notes) if (n.draft) say(n.path, lineOf(fs.readFileSync(path.join(root, n.path), "utf8"), n.hidden || "publish" in n.head ? "publish:" : "draft:") ?? 1, "this note is a draft. The site hides it, but in this folder everybody can read it. Move it into the folder drafts, or make it public by deleting this line")
  for (const f of fs.readdirSync(root, { recursive: true, withFileTypes: true })) { const file = path.relative(root, path.join(f.parentPath, f.name)).split(path.sep).join("/"), name = f.name; if (!f.isFile() || !/\.md$/i.test(name) || file.split("/").some((p) => p[0] === ".") || name === "_template.md") continue
    if (file.split("/").some((p) => p[0] === "_") && !/^_index\.md$/i.test(name)) say(file, 1, "a name that begins with _ keeps this file off the site, but in this folder everybody can read it. Move it into the folder drafts")
    for (const line of commentsIn(fs.readFileSync(path.join(root, file), "utf8"))) say(file, line, "here stands a comment. The site hides it, but in this folder everybody can read it. Delete it, or move it into a note in the folder drafts") }
  const drafts = path.join(root, "../drafts"); if (process.env.GITHUB_ACTIONS && fs.existsSync(drafts)) say("../drafts", 1, "the folder drafts is in the repository, so everybody can read it. Take it out, and put the line drafts/ into the file .gitignore")
  return out.sort((a, b) => (a.file < b.file ? -1 : a.file > b.file ? 1 : a.line - b.line))
}
if (process.argv[1] && import.meta.url === pathToFileURL(fs.realpathSync(process.argv[1])).href) {
  const args = process.argv.slice(2), root = path.resolve(args.find((a) => !a.startsWith("--")) ?? path.join(import.meta.dirname, "notes")), found = hiddenIn(root)
  if (found.length) { console.error(`Stopped: ${found.length === 1 ? "one thing" : found.length + " things"} in the public notes would be hidden on the site, but not in the repository.`); for (const f of found) { console.error(`  ${f.file}, line ${f.line}: ${f.text}.`); if (args.includes("--github")) console.log(`::error file=${path.relative(process.cwd(), path.join(root, f.file))},line=${f.line}::${f.text}`) } process.exitCode = 1 } else console.log("Nothing hidden in the public notes.")
}
