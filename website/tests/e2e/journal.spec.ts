import { readdirSync, readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';

type Entry = { slug: string; old: string; title: string };
const entries: Entry[] = JSON.parse(readFileSync('src/journal/entries.json', 'utf8'));

function watch(page: Page) {
  const wrong: string[] = [];
  page.on('pageerror', (error) => wrong.push(error.message));
  page.on('console', (message) => message.type() === 'error' && wrong.push(message.text()));
  page.on('response', (answer) => answer.status() >= 400 && wrong.push(`${answer.status()} ${answer.url()}`));
  return wrong;
}

test('the journal opens from the page, and an entry from the journal', async ({ page }) => {
  const wrong = watch(page);
  await page.goto('/#minds');
  const way = page.locator('.words[data-screen=minds] a[href^="/largelanguagemind/"]');
  await expect(page.locator('.words[data-screen=minds]')).toHaveCSS('opacity', '1', { timeout: 20_000 });
  await way.click();
  await expect(page).toHaveURL('/largelanguagemind/');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(/Large\s+Language Mind/);
  await expect(page.locator('.entries li')).toHaveCount(entries.length);
  await page.locator('.entries li a').first().click();
  await expect(page).toHaveURL(`/largelanguagemind/${entries[0].slug}/`);
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  // Everything the text shows is there, also a picture further down.
  for (const picture of await page.locator('main img').all()) {
    await picture.scrollIntoViewIfNeeded();
    await expect.poll(() => picture.evaluate((one: HTMLImageElement) => one.complete && one.naturalWidth)).toBeGreaterThan(0);
  }
  expect(wrong).toEqual([]);
});

test('"Send a signal" sends a light through the two neurons, also with the keyboard; calm there is none', async ({ page }) => {
  const wrong = watch(page);
  const send = page.getByRole('button', { name: 'Send a signal' });
  const light = () => page.locator('.lit img').evaluate((one: HTMLElement) => Number(one.style.opacity));
  await page.clock.install();
  await page.goto('/largelanguagemind/');
  await expect(page.locator('.opening[data-ready]')).toBeAttached();
  await page.clock.pauseAt(Date.now() + 60_000);
  // The first light comes by itself. When it has gone, there is a rest of 1.4 seconds before the next.
  for (let i = 0; i < 80 && !(await light()); i++) await page.clock.runFor(100);
  for (let i = 0; i < 80 && (await light()); i++) await page.clock.runFor(100);
  await page.clock.runFor(2700);
  expect(await light()).toBe(0);
  await send.focus();
  await page.keyboard.press('Enter');
  await page.clock.runFor(500);
  expect(await light()).toBeGreaterThan(0);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(send).toBeHidden();
  expect(wrong).toEqual([]);
});

test('every link of the journal leads somewhere on this site', async ({ page }) => {
  for (const path of ['/largelanguagemind/', ...entries.map(({ slug }) => `/largelanguagemind/${slug}/`)]) {
    await page.goto(path);
    const links = await page.locator('a[href]').evaluateAll((all) => [...new Set((all as HTMLAnchorElement[]).filter((a) => a.origin === location.origin).map((a) => a.pathname))]);
    for (const one of links) expect((await page.request.get(one)).status(), `${path} leads to ${one}`).toBe(200);
  }
});

test('EN DE in the journal: only the frame changes, no page is loaded, the switch stands where it does on the page', async ({ page }) => {
  const wrong = watch(page);
  const place = () =>
    page.evaluate(() => {
      const box = document.querySelector('.top .lang')!.getBoundingClientRect();
      return [Math.round(box.left), Math.round(box.right), Math.round(box.top)];
    });
  const choose = async (language: string) => {
    const link = page.locator(`.lang a[hreflang=${language}]:visible`);
    if (!(await link.count())) await page.locator('.top .menu').click(); // on a phone it stands in the menu
    await link.click();
    await expect(link).toHaveAttribute('aria-current', 'true');
  };
  await page.goto('/');
  await page.waitForFunction(() => 'ready' in document.documentElement.dataset);
  const onPage = await place();
  await page.goto('/largelanguagemind/');
  await page.evaluate(() => document.fonts.ready);
  const there = await place();
  there.forEach((edge, i) => expect(Math.abs(edge - onPage[i])).toBeLessThan(2));

  await page.goto(`/largelanguagemind/${entries[0].slug}/`);
  const text = await page.locator('article').innerText();
  const before = await place();
  await page.evaluate(() => Object.assign(window, { mark: true })); // gone as soon as a page is loaded
  await choose('de');
  await expect(page).toHaveURL(/\/\?de$/);
  await expect(page.locator('.contents')).toHaveAttribute('aria-label', 'Inhalt');
  await expect(page.locator('.contents .open')).toContainText('Inhalt');
  expect(await page.locator('article').innerText()).toBe(text);
  expect(await place()).toEqual(before);
  // The way back to the page stays German.
  await expect(page.locator('.top a.name')).toHaveAttribute('href', '/de/');
  await expect(page.locator('.top a[data-from=contact]')).toHaveAttribute('href', '/de/#contact');
  expect(await page.evaluate(() => 'mark' in window)).toBe(true);
  await page.reload();
  await expect(page.locator('.contents')).toHaveAttribute('aria-label', 'Inhalt');
  await choose('en');
  await expect(page).toHaveURL(`/largelanguagemind/${entries[0].slug}/`);
  await expect(page.locator('.contents')).toHaveAttribute('aria-label', 'Contents');
  await expect(page.locator('.top a.name')).toHaveAttribute('href', '/');
  expect(await page.context().cookies()).toEqual([]);
  expect(wrong).toEqual([]);
});

test('from the German page the journal opens in German', async ({ page }) => {
  await page.goto('/de/#minds');
  await expect(page.locator('.words[data-screen=minds]')).toHaveCSS('opacity', '1', { timeout: 20_000 });
  await page.locator('.words[data-screen=minds] a[href^="/largelanguagemind/"]').click();
  await expect(page).toHaveURL('/largelanguagemind/?de');
  await expect(page.locator('.top .lang a[hreflang=de]')).toHaveAttribute('aria-current', 'true');
});

test('one address for search engines, in both languages', async ({ page }) => {
  const address = async () => new URL((await page.locator('link[rel=canonical]').getAttribute('href'))!);
  for (const path of ['/largelanguagemind/', `/largelanguagemind/${entries[0].slug}/`]) for (const more of ['', '?de']) {
    await page.goto(path + more);
    const { pathname, search } = await address();
    expect(pathname + search).toBe(path);
  }
  const map = readdirSync('dist').filter((file) => /^sitemap-\d+\.xml$/.test(file)).map((file) => readFileSync(`dist/${file}`, 'utf8')).join('');
  for (const { slug } of entries) expect(map).toContain(`/largelanguagemind/${slug}/<`);
  for (const old of ['largelanguagemind/notes', 'journal', 'krnl0', 'llm']) expect(map).not.toContain(`/${old}`);
});

test('no page, script or note still names the old address /journal/', () => {
  const old = /(?<![\w.])\/journal\//; // folders such as /assets/journal-…/ have another form
  const files = readdirSync('dist', { recursive: true, encoding: 'utf8' }).filter((file) => /\.(html|js|json|xml|css|txt)$/.test(file));
  expect(files.length).toBeGreaterThan(50);
  expect(files.filter((file) => old.test(readFileSync(`dist/${file}`, 'utf8')))).toEqual([]);
});

test('every old address leads to the new one and keeps the chapter', async ({ page }) => {
  const ways = [
    ['/journal/', '/largelanguagemind/'],
    ['/journal/?de#entries', '/largelanguagemind/?de#entries'],
    [`/journal/${entries[0].slug}/#section-3`, `/largelanguagemind/${entries[0].slug}/#section-3`],
    ['/largelanguagemind/#notes', '/largelanguagemind/#entries'],
    ['/largelanguagemind/#atlas', '/largelanguagemind/#lenses'],
    ['/llm/', '/largelanguagemind/'],
    ['/llm/#notes', '/largelanguagemind/#entries'],
    ...entries.flatMap(({ slug, old }) => ['', '#section-3'].map((part) => [`/largelanguagemind/notes/${old}${part}`, `/largelanguagemind/${slug}/${part}`])),
  ];
  for (const [old, now] of ways) {
    await page.goto('about:blank');
    await page.goto(old).catch(() => {}); // the page leads on while it is still loading
    await expect(page).toHaveURL(now);
    const part = new URL(now, 'http://x').hash;
    if (part) await expect(page.locator(part)).toBeInViewport();
  }
});

test('the old addresses of KRNL0 lead to its own site, with and without script', async ({ browser }) => {
  for (const javaScriptEnabled of [true, false]) {
    const page = await (await browser.newContext({ javaScriptEnabled })).newPage();
    // Nothing is asked from the real site.
    await page.route('https://krnl0.com/**', (route) => route.fulfill({ contentType: 'text/html', body: '<h1>There</h1>' }));
    for (const [old, now] of [
      ['/krnl0/', 'https://krnl0.com/'],
      ['/krnl0/privacy.html', 'https://krnl0.com/privacy.html'],
      ['/krnl0-website/', 'https://krnl0.com/'],
      ['/krnl0-website/privacy.html', 'https://krnl0.com/privacy.html'],
      ...(javaScriptEnabled ? [['/krnl0/?from=mail#download', 'https://krnl0.com/?from=mail#download']] : []),
    ]) {
      await page.goto('about:blank');
      await page.goto(old).catch(() => {});
      await expect(page).toHaveURL(now);
    }
  }
});

test('without script the old address still leads on, and the journal can be read', async ({ browser }) => {
  const page = await (await browser.newContext({ javaScriptEnabled: false })).newPage();
  for (const old of ['/llm/', '/journal/']) {
    await page.goto(old).catch(() => {});
    await expect(page).toHaveURL('/largelanguagemind/');
  }
  await page.goto(`/largelanguagemind/notes/${entries[0].old}`).catch(() => {});
  await expect(page).toHaveURL(`/largelanguagemind/${entries[0].slug}/`);
  await expect(page.locator('article h2').first()).toBeVisible();
});

test('the net of the journal comes, and its list stands there without it', async ({ page, browser }) => {
  const wrong = watch(page);
  await page.goto('/largelanguagemind/');
  await page.locator('.net').scrollIntoViewIfNeeded();
  await expect(page.locator('.net .place canvas').first()).toBeAttached({ timeout: 15_000 });
  await expect(page.locator('.net .list')).toBeHidden();
  await page.locator('.net .as').click();
  await expect(page.locator('.net .list')).toBeVisible();
  for (const link of await page.locator('.net .list a').all()) {
    const to = new URL((await link.getAttribute('href'))!, page.url());
    const text = await (await page.request.get(to.pathname)).text();
    if (to.hash) expect(text, to.href).toContain(`id="${decodeURIComponent(to.hash.slice(1))}"`);
  }
  expect(wrong).toEqual([]);
  const plain = await (await browser.newContext({ javaScriptEnabled: false })).newPage();
  await plain.goto(`${test.info().project.use.baseURL}/largelanguagemind/`);
  await expect(plain.locator('.net .list a').first()).toBeVisible();
  await plain.close();
});

test('the figure of the Perceptron is our own drawing, one for both pages: entries are English only', async ({ page }) => {
  const old = await page.request.get('/largelanguagemind/neuromorphic-hardware-vs-software-simulated-neurons/');
  expect(await old.text()).not.toContain('picture-1-perceptron');
  for (const end of ['', '?de']) {
    await page.goto(`/largelanguagemind/neuromorphic-hardware-vs-software-simulated-neurons/${end}`);
    const figure = page.locator('img[src*="note-perceptron"]:visible');
    await expect(figure).toHaveCount(1);
    await figure.scrollIntoViewIfNeeded();
    // It comes when one gets there: decode() would stop with an error if the picture has only just begun to load.
    await expect.poll(() => figure.evaluate((e: HTMLImageElement) => (e.complete ? e.naturalWidth : 0))).toBeGreaterThan(300);
    expect(await figure.evaluate((e: HTMLImageElement) => e.currentSrc)).toMatch(/note-perceptron-(?!.*de-)/);
  }
});

test('in German an English entry says so, and its text is marked as English', async ({ page }) => {
  const [entry] = entries;
  const line = (at: string) => page.locator(at).getByText('Dieser Eintrag ist auf Englisch.');
  await page.goto(`/largelanguagemind/${entry.slug}/`);
  await expect(line('main').first()).toBeHidden();
  await page.goto(`/largelanguagemind/${entry.slug}/?de`);
  await expect(line('main').first()).toBeVisible();
  // The page itself stays an English one (journal.js); every German word in it is marked as German, and the text of the entry as English
  await expect(line('main').first()).toHaveAttribute('lang', 'de');
  await expect(page.locator('article.prose')).toHaveAttribute('lang', 'en');
  await page.goto('/largelanguagemind/?de');
  await expect(line('.entries').first()).toBeVisible();
});
