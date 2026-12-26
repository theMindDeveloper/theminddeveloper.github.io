import { existsSync, readdirSync, readFileSync } from "node:fs"
import { gzipSync } from "node:zlib"
import AxeBuilder from "@axe-core/playwright"
import { expect, test, type Page } from "@playwright/test"

/** Every page that was built, so a new page can never be forgotten. */
// With a server adapter, the built pages sit in dist/client.
const built = existsSync("dist/client") ? "dist/client" : "dist"
const pages = readdirSync(built, { recursive: true, encoding: "utf8" })
  .filter((file) => file.endsWith(".html"))
  // An old address that leads to another site: the gate would judge that site. Where it leads is tested in tests/e2e/journal.spec.ts.
  .filter((file) => !/http-equiv="refresh" content="0; ?url=https:/.test(readFileSync(`${built}/${file}`, "utf8")))
  .map((file) => "/" + file.replaceAll("\\", "/").replace(/index\.html$/, ""))

const MOST_SCRIPT_KB = 100

async function open(page: Page, path: string) {
  const problems: string[] = []
  page.on("pageerror", (error) => problems.push(`script error: ${error.message}`))
  page.on("console", (message) => message.type() === "error" && problems.push(`console: ${message.text()}`))
  // The 404 page answers 404 on purpose; anything else that fails is a fault.
  page.on("response", (answer) => answer.status() >= 400 && !(path.startsWith("/404") && answer.request().isNavigationRequest()) && problems.push(`${answer.status()} ${answer.url()}`))
  await page.goto(path, { waitUntil: "load" })
  // Walks down the page, so that everything that waits for scrolling is loaded.
  await page.evaluate(async () => {
    for (let y = 0; y < document.body.scrollHeight; y += innerHeight * 0.7) {
      scrollTo(0, y)
      await new Promise((done) => setTimeout(done, 60))
    }
    scrollTo(0, 0)
  })
  return problems
}

/** Finds what a person would see as broken, measured in the real browser. */
function layoutFaults() {
  const faults: string[] = []
  const name = (element: Element) =>
    `<${element.tagName.toLowerCase()}> "${(element.textContent ?? "").trim().slice(0, 40)}"`
  const hiddenBox = (element: Element) => {
    for (let up = element.parentElement; up; up = up.parentElement) {
      const { clipPath, overflow } = getComputedStyle(up)
      if (clipPath === "inset(50%)" && overflow === "hidden" && up.getBoundingClientRect().width <= 1) return true
    }
    return false
  }
  const width = document.documentElement.clientWidth
  // Missing this one line is a common reason why pages break on phones.
  const viewport = document.querySelector<HTMLMetaElement>("meta[name=viewport]")?.content ?? ""
  if (!/width\s*=\s*device-width/.test(viewport)) faults.push("the viewport tag is missing, so phones show a tiny desktop page")
  if (/user-scalable\s*=\s*(no|0)|maximum-scale\s*=\s*[1-4]/.test(viewport)) faults.push("people are not allowed to zoom")
  if (document.documentElement.scrollWidth > width) faults.push(`page is ${document.documentElement.scrollWidth} px wide on a ${width} px screen`)
  for (const element of document.body.querySelectorAll("*")) {
    const style = getComputedStyle(element)
    const box = element.getBoundingClientRect()
    // A 1 px box is the usual "visible to screen readers only" trick, such as a skip link before it is focused.
    if (box.width <= 1 || box.height <= 1 || style.visibility === "hidden" || element.closest("[data-may-overflow]")) continue
    // The same for a whole list inside such a box: nobody sees or points at it, only the keyboard and screen readers use it.
    if (hiddenBox(element)) continue
    if (box.right > width + 1 || box.left < -1) faults.push(`sticks out of the screen: ${name(element)}`)
    const hasText = [...element.childNodes].some((node) => node.nodeType === 3 && node.textContent?.trim())
    if (hasText && style.overflow !== "visible" && (element.scrollWidth > element.clientWidth + 1 || element.scrollHeight > element.clientHeight + 2)) faults.push(`text is cut off: ${name(element)}`)
    if (hasText && parseFloat(style.fontSize) < 12) faults.push(`text smaller than 12 px: ${name(element)}`)
    const inSentence = style.display === "inline" && element.closest("p, figcaption")
    if (element.matches("a, button, input, select, summary") && !inSentence && (box.width < 24 || box.height < (matchMedia("(pointer: coarse)").matches ? 44 : 24))) faults.push(`hard to hit, ${Math.round(box.width)} x ${Math.round(box.height)} px: ${name(element)}`)
    if (element.matches("input:not([type=checkbox], [type=radio], [type=range], [type=hidden]), select, textarea") && parseFloat(style.fontSize) < 16) faults.push(`form text under 16 px, so iPhones zoom in: ${name(element)}`)
    const under = (picture: HTMLImageElement) => {
      const still = picture.getBoundingClientRect()
      return picture.naturalWidth > 0 && Math.abs(still.left - box.left) < 4 && Math.abs(still.top - box.top) < 4 && still.width > box.width * 0.9
    }
    if (element instanceof HTMLVideoElement && ![...document.images].some(under)) faults.push(`film without a still picture under it: ${element.currentSrc || element.src}`)
    if (element instanceof HTMLImageElement && element.complete && !element.naturalWidth) faults.push(`picture missing: ${element.src}`)
  }
  for (const link of document.querySelectorAll<HTMLAnchorElement>("a[href^='#']")) {
    if (link.hash.length > 1 && !document.getElementById(link.hash.slice(1))) faults.push(`leads nowhere: ${name(link)} ${link.hash}`)
  }
  return [...new Set([...faults, ...textOnText()])]

  /** Both texts must really be painted where they cross, not lie in a closed menu. */
  function textOnText() {
    const texts: { element: Element; box: DOMRect; text: string }[] = []
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
    while (walker.nextNode()) {
      const element = walker.currentNode.parentElement
      const text = walker.currentNode.textContent?.trim() ?? ""
      if (text.length < 2 || !element?.checkVisibility({ opacityProperty: true, visibilityProperty: true }) || element.closest("script, style, svg, [aria-hidden=true], [inert]")) continue
      const range = document.createRange()
      range.selectNodeContents(walker.currentNode)
      for (const box of range.getClientRects()) if (box.width > 3 && box.height > 3) texts.push({ element, box, text: text.slice(0, 20) })
    }
    const found: string[] = []
    const start = scrollY
    texts.forEach((one, index) => {
      for (const other of texts.slice(index + 1)) {
        if (one.element.contains(other.element) || other.element.contains(one.element)) continue
        const across = Math.min(one.box.right, other.box.right) - Math.max(one.box.left, other.box.left)
        const down = Math.min(one.box.bottom, other.box.bottom) - Math.max(one.box.top, other.box.top)
        if (across <= 4 || down <= 0.35 * Math.min(one.box.height, other.box.height)) continue
        const x = Math.max(one.box.left, other.box.left) + across / 2
        const y = Math.max(one.box.top, other.box.top) + down / 2
        scrollTo({ top: y + start - innerHeight / 2, behavior: "instant" })
        const there = document.elementsFromPoint(x, y - (scrollY - start))
        if (there.includes(one.element) && there.includes(other.element)) found.push(`text on top of text: "${one.text}" and "${other.text}"`)
      }
    })
    scrollTo({ top: start, behavior: "instant" })
    return found
  }
}

for (const path of pages) {
  test(`${path} fits, reads and works`, async ({ page }, info) => {
    const problems = await open(page, path)
    // Before the picture: in WebKit, taking it adds a style that a site with script protection refuses.
    expect.soft([...problems], "errors while loading").toEqual([])
    await page.screenshot({ path: `gate-output/seen${path.replaceAll("/", "-")}${info.project.name}.png`, fullPage: true })
    expect.soft(await page.evaluate(layoutFaults), "layout").toEqual([])
    // Set on the element, not as a <style> tag: the site's script protection (CSP) blocks added tags.
    await page.evaluate(() => document.documentElement.style.setProperty("font-size", "200%", "important"))
    expect.soft(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), "sideways scrolling with text at 200%").toBeLessThanOrEqual(0)
  })

  test(`${path} passes the accessibility check`, async ({ page }) => {
    await open(page, path)
    // Without naming wcag22aa, the rule about the size of buttons never runs.
    const rules = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"]
    const { violations } = await new AxeBuilder({ page }).withTags(rules).analyze()
    expect(violations.map((fault) => `${fault.impact}: ${fault.help} (${fault.nodes[0].target})`)).toEqual([])
  })

  test(`${path} is light and calm when asked`, async ({ browser, page }) => {
    let script = 0
    page.on("response", async (answer) => {
      if (answer.request().resourceType() === "script") script += gzipSync(await answer.body().catch(() => Buffer.alloc(0))).length
    })
    await open(page, path)
    expect.soft(script / 1024, `script after compression, at most ${MOST_SCRIPT_KB} KB`).toBeLessThan(MOST_SCRIPT_KB)
    const calm = await browser.newPage({ reducedMotion: "reduce" })
    await open(calm, path)
    // Calm mode usually shortens every transition to 0.01 ms; those end at once and are not motion.
    expect(await calm.evaluate(() => [...document.querySelectorAll("video")].filter((video) => !video.paused).length), "films playing").toBe(0)
    expect(await calm.evaluate(() => document.getAnimations().filter((motion) => motion.playState === "running" && Number(motion.effect?.getTiming().duration) > 1).length), "animations running").toBe(0)
    await calm.close()
  })
}

test("a scroll film follows the visitor", async ({ page }) => {
  await open(page, "/")
  const film = page.locator("[data-stage] video")
  if ((await film.count()) === 0) test.skip()
  const canPlay = await film.evaluate((video: HTMLVideoElement) => new Promise<boolean>((done) => {
    const answer = () => done(video.readyState >= 2)
    if (video.readyState >= 2) answer()
    video.addEventListener("loadeddata", answer)
    setTimeout(answer, 4000)
  }))
  test.skip(!canPlay, "this test browser has no decoder; the still picture is shown")
  const times: number[] = []
  for (const part of [0, 0.5, 1]) {
    await page.evaluate((part) => {
      const stage = document.querySelector("[data-stage]")!
      const top = stage.getBoundingClientRect().top + scrollY
      scrollTo(0, top + (stage.clientHeight - innerHeight) * part)
    }, part)
    await expect.poll(() => film.evaluate((video: HTMLVideoElement) => !video.seeking && video.currentTime / video.duration)).toBeGreaterThanOrEqual(part * 0.9)
    times.push(await film.evaluate((video: HTMLVideoElement) => video.currentTime))
    await page.screenshot({ path: `gate-output/scroll-${test.info().project.name}-${part}.png` })
  }
  expect(times[0]).toBeLessThan(times[1])
  expect(times[1]).toBeLessThan(times[2])
})
