import { defineConfig } from "@playwright/test"

// The most used real sizes. iPhone and iPad run in WebKit, the engine under Safari. isMobile matters:
// a narrow desktop window hides the most common phone fault.
const touch = { isMobile: true, hasTouch: true }
export default defineConfig({
  testDir: "gate",
  outputDir: "gate-output/failed",
  workers: 4,
  reporter: [["list"]],
  webServer: { command: "pnpm astro preview --port 4499", url: "http://localhost:4499", reuseExistingServer: false },
  use: { baseURL: "http://localhost:4499" },
  projects: [
    { name: "smallest", use: { browserName: "webkit", viewport: { width: 320, height: 568 }, ...touch } }, // also what a desktop user sees at 400% zoom
    { name: "android", use: { browserName: "chromium", viewport: { width: 360, height: 800 }, ...touch } },
    { name: "iphone", use: { browserName: "webkit", viewport: { width: 390, height: 664 }, ...touch } },
    { name: "phone-sideways", use: { browserName: "webkit", viewport: { width: 844, height: 390 }, ...touch } }, // the low height breaks first screens
    { name: "ipad", use: { browserName: "webkit", viewport: { width: 768, height: 1024 }, ...touch } },
    { name: "ipad-sideways", use: { browserName: "webkit", viewport: { width: 1180, height: 746 }, ...touch } }, // as wide as a laptop, but used with fingers
    { name: "foldable", use: { browserName: "chromium", viewport: { width: 984, height: 1016 }, ...touch } },
    { name: "laptop", use: { browserName: "chromium", viewport: { width: 1366, height: 768 } } },
    { name: "desktop", use: { browserName: "chromium", viewport: { width: 1920, height: 1080 } } },
  ],
})
