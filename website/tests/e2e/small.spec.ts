import { readFileSync } from 'node:fs';
/** A wrong address, imprint and privacy, the ways to them and back, and the page without script. */
import { expect, test, type Page } from '@playwright/test';

/** Everything the page asks for arrives, and nothing is reported */
function watch(page: Page, wrong: string) {
  const bad: string[] = [];
  page.on('console', (one) => { if (one.type() === 'error' && !(one.text().includes('404') && one.location().url.endsWith(wrong))) bad.push(one.text()); });
  page.on('pageerror', (e) => bad.push(String(e)));
  page.on('response', (one) => { if (one.status() > 399 && !one.url().endsWith(wrong)) bad.push(one.url()); });
  return bad;
}
const drawn = (page: Page) => page.locator('main.lost .brain').evaluate((e: HTMLImageElement) => e.decode().then(() => e.naturalWidth));

for (const [path, language, headline] of [
  ['/nowhere', 'en', 'I haven’t thought of this yet'],
  ['/deep/down/nowhere/', 'en', 'I haven’t thought of this yet'],
  ['/de/nirgends', 'de', 'Daran habe ich noch nicht gedacht'],
] as const) {
  test(`a wrong address: ${path}`, async ({ page }) => {
    const bad = watch(page, path);
    const answer = await page.goto(path);
    expect(answer!.status()).toBe(404);
    await expect(page.locator('html')).toHaveAttribute('lang', language);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(headline);
    expect(await drawn(page)).toBeGreaterThan(600);
    await expect(page.locator('meta[name=robots]')).toHaveAttribute('content', 'noindex, follow');
    await expect(page.locator('link[rel=canonical]')).toHaveCount(0);
    await expect(page.locator('.foot a[href$="/legal/"]')).toHaveAttribute('href', language === 'de' ? '/de/legal/' : '/legal/');
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    expect(bad).toEqual([]);
    await page.screenshot({ path: `test-results/lost-${language}-${test.info().project.name}.png` });
  });
}

test('a wrong address changes its language in place', async ({ page }) => {
  await page.goto('/nowhere');
  const phone = await page.locator('.top .menu').isVisible() && !(await page.locator('.top .lang').isVisible());
  if (phone) await page.locator('.top .menu').click();
  await page.locator(phone ? '.ways-all .lang a[hreflang=de]' : '.top .lang a[hreflang=de]').click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Daran habe ich noch nicht gedacht');
  await expect(page).toHaveURL(/\/nowhere\?de$/);
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('lang', 'de');
});

test('the signs in header and footer of a small page are drawn', async ({ page }) => {
  for (const path of ['/legal/', '/nowhere']) {
    await page.goto(path);
    const empty = await page.locator('svg use').evaluateAll((all) => all.map((e) => e.getAttribute('href')!).filter((id) => !id.startsWith('#') || !document.querySelector(id)));
    expect(empty).toEqual([]);
  }
});

test('imprint and privacy: both languages, one address each', async ({ page }) => {
  const bad = watch(page, '-');
  await page.goto('/legal/#privacy');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Imprint and privacy');
  await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href', /\/legal\/$/);
  await expect(page.locator('link[hreflang=de]')).toHaveAttribute('href', /\/de\/legal\/$/);
  await expect(page.locator('.draft')).toHaveCount(0);
  await page.evaluate(() => { (window as never as { stays: boolean }).stays = true; });
  const phone = !(await page.locator('.top .lang').isVisible());
  if (phone) await page.locator('.top .menu').click();
  await page.locator(phone ? '.ways-all .lang a[hreflang=de]' : '.top .lang a[hreflang=de]').click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Impressum und Datenschutz');
  await expect(page).toHaveURL(/\/de\/legal\/#privacy$/);
  await expect(page).toHaveTitle('Impressum und Datenschutz | theMindDev');
  expect(await page.evaluate(() => (window as never as { stays: boolean }).stays)).toBe(true); // not loaded anew
  expect(bad).toEqual([]);
});

test('menu and picture sources open on the small pages', async ({ page }) => {
  await page.goto('/legal/');
  await page.locator('.foot [data-sources]').click();
  await expect(page.locator('dialog.sheet')).toBeVisible();
  await page.locator('dialog.sheet button').click();
  await expect(page.locator('dialog.sheet')).toBeHidden();
  if (await page.locator('.top .menu').isVisible()) {
    await page.locator('.top .menu').click();
    await expect(page.locator('dialog.ways-all')).toBeVisible();
    await page.keyboard.press('Escape');
  }
  await expect(page.locator('dialog.ways-all')).toBeHidden();
});

for (const path of ['/', '/de/', '/largelanguagemind/', '/largelanguagemind/the-concept-of-bias/']) {
  test(`the footer of ${path} leads to imprint and privacy`, async ({ page }) => {
    await page.goto(path);
    const link = page.locator('.foot a[href$="/legal/"]');
    await expect(link).toHaveCount(1);
    await link.scrollIntoViewIfNeeded();
    await link.click();
    await expect(page).toHaveURL(path === '/de/' ? /\/de\/legal\/$/ : /[^e]\/legal\/$/);
  });
}
test('the German journal leads to the German imprint', async ({ page }) => {
  await page.goto('/largelanguagemind/?de');
  await expect(page.locator('.foot a[href$="/legal/"]')).toHaveAttribute('href', '/de/legal/');
  await expect(page.locator('.foot a[href$="/legal/"]')).toHaveText('Impressum und Datenschutz');
});

test('without script: a wrong address, imprint, and the brain with its way home', async ({ browser }) => {
  const page = await (await browser.newContext({ javaScriptEnabled: false })).newPage();
  const { baseURL } = test.info().project.use;
  await page.goto(`${baseURL}/nowhere`);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('I haven’t thought of this yet');
  await expect(page.locator('.also')).toBeVisible(); // the one line of German
  await expect(page.locator('.top .menu')).toBeHidden();
  await page.goto(`${baseURL}/de/legal/`);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Impressum und Datenschutz');
  for (const [path, home] of [['/brain/', '/'], ['/de/brain/', '/de/']]) {
    await page.goto(baseURL + path);
    const link = page.locator('a.home');
    await expect(link).toBeVisible();
    await expect(link).toHaveAttribute('href', home);
    await expect(link).toHaveText('theMindDev');
  }
  await page.close();
});

test('the page without script: one left edge, own squares, two still scans', async ({ browser }) => {
  const page = await (await browser.newContext({ javaScriptEnabled: false, viewport: page_size() })).newPage();
  await page.goto(`${test.info().project.use.baseURL}/`);
  const left = (what: string) => page.locator(what).first().evaluate((e) => Math.round(e.getBoundingClientRect().left));
  const edge = await left('.top .name');
  for (const what of ['#concept h2', '#infrastructure h2', '#minds h2', '#projects h2', '#contact h2', '.foot .name']) expect(await left(what), what).toBe(edge);
  await expect(page.locator('#engineering .met')).toHaveCSS('list-style-type', 'none');
  await expect(page.locator('#minds [data-open-head]')).toBeHidden(); // it needs script
  for (const id of ['#analysis', '#minds']) {
    const address = await page.locator(id).evaluate((e) => /url\("([^"]+)"\)/.exec(getComputedStyle(e, '::after').backgroundImage)?.[1]);
    expect((await page.request.get(address!)).status()).toBe(200);
  }
  await page.close();
});
function page_size() {
  return test.info().project.use.viewport!;
}

test('in the frame of the page the brain shows no way home', async ({ page }) => {
  await page.goto('/brain/');
  await expect(page.locator('a.home')).toBeVisible();
  await page.goto('/');
  await page.evaluate(() => { const frame = document.createElement('iframe'); frame.src = '/brain/'; frame.id = 'test'; document.body.append(frame); });
  await expect(page.frameLocator('#test').locator('body')).toHaveClass(/framed/);
  await expect(page.frameLocator('#test').locator('a.home')).toBeHidden();
});

test('a picture cannot be saved by right click or dragged away, a link keeps its menu', async ({ page }) => {
  const entry = JSON.parse(readFileSync('dist/brain/pinned/notes-real.json', 'utf8')).notes.find((one: { kind: string }) => one.kind === 'entry').link;
  const note = JSON.parse(readFileSync('dist/brain/pinned/notes-real.json', 'utf8')).notes.find((one: { kind: string }) => one.kind === 'note').id;
  for (const path of ['/', '/largelanguagemind/', entry, '/brain/', `/brain/${note}/`, '/legal/', '/nowhere']) {
    await page.goto(path);
    /** What the page does with the event on this element; a page without a picture gets one, as a note may have any day. */
    const stopped = (kind: string, what: string) =>
      page.evaluate(([name, on]) => {
        const at = document.querySelector(on) ?? document.body.appendChild(document.createElement(on));
        return !at.dispatchEvent(new MouseEvent(name, { bubbles: true, cancelable: true }));
      }, [kind, what]);
    await expect.poll(() => stopped('contextmenu', 'img'), path).toBe(true);
    expect(await stopped('dragstart', 'img'), path).toBe(true);
    expect(await stopped('contextmenu', 'a[href]'), path).toBe(false);
    await expect(page.locator('img').last(), path).toHaveCSS('-webkit-user-drag', 'none');
  }
});
