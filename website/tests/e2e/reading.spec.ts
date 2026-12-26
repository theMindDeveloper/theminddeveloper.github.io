import { readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';

/** The brain without 3D: the index on /brain/, a page for every category and for every note. The notes are English only. */
type Note = { id: string; title: string; topic: string; kind: string; link?: string; file: string };
type Notes = { index: { zip?: { file: string } }; topics: { id: string; name: string; file: string }[]; notes: Note[] };
const read = (file: string) => JSON.parse(readFileSync(`dist${file}`, 'utf8'));
const english = read('/brain/pinned/notes-real.json') as Notes;
const own = english.notes.filter((one) => one.kind === 'note');
const note = own.find(({ title }) => !english.topics.some(({ name }) => name === title))!;
const words = (id: string) => read(own.find((one) => one.id === id)!.file).html.replace(/<[^>]+>/g, ' ').trim().split(/\s+/).length;

function watch(page: Page) {
  const wrong: string[] = [];
  page.on('pageerror', (error) => wrong.push(error.message));
  page.on('console', (message) => message.type() === 'error' && wrong.push(message.text()));
  page.on('response', (answer) => answer.status() >= 400 && wrong.push(`${answer.status()} ${answer.url()}`));
  return wrong;
}
const data = async (page: Page) => (await page.locator('script[type="application/ld+json"]').allTextContents()).map((text) => JSON.parse(text));

test('without script /brain/ is an index: every category, every note, and all of it can be reached', async ({ browser }) => {
  const page = await (await browser.newContext({ javaScriptEnabled: false })).newPage();
  const all = english;
  for (const [path, topics] of [['/brain/', 'Topics'], ['/de/brain/', 'Themen']]) {
    await page.goto(path);
    await expect(page.locator('h1')).toHaveCount(1 + 1); // the second one is empty: the place for the title of a note in 3D
    await expect(page.locator('.note-page .title')).toHaveText('Index');
    await expect(page.locator('.note-page .side')).toHaveAttribute('aria-label', topics);
    await expect(page.locator('.contents h2:visible, .contents h3:visible')).toHaveCount(all.topics.length);
    const links = page.locator('.contents .rows a:visible');
    await expect(links).toHaveCount(all.notes.filter((one) => one.kind !== 'part').length);
    for (const hidden of ['#words', '#panel', '#small', '#take']) await expect(page.locator(hidden)).toBeHidden();
    // Down to its end: the page scrolls.
    await links.last().scrollIntoViewIfNeeded();
    await expect(links.last()).toBeInViewport();
    for (const to of new Set(await page.locator('.note-page a').evaluateAll((list) => list.map((one) => (one as HTMLAnchorElement).pathname)))) expect((await page.request.get(to)).status(), to).toBe(200);
  }
});

test('with script /brain/ is the 3D brain, and the index is never seen', async ({ page }) => {
  test.setTimeout(60_000);
  const wrong = watch(page);
  await page.addInitScript(() => {
    const look = () => {
      const index = document.querySelector('.note-page');
      if (index?.getClientRects().length) document.documentElement.dataset.flashed = '';
      requestAnimationFrame(look);
    };
    look();
  });
  await page.goto('/brain/');
  await expect(page.locator('body:not(.coming)')).toBeAttached({ timeout: 40_000 });
  await expect(page.locator('html')).not.toHaveAttribute('data-flashed');
  await expect(page).toHaveTitle('My brain in 3D, with notes · theMindDev');
  await expect(page.locator('meta[name=robots]')).toHaveCount(0);
  expect(wrong).toEqual([]);
});

test('if the script of the brain is missing, the index appears', async ({ page }) => {
  await page.route('**/_astro/*.js', (route) => route.abort());
  await page.goto('/brain/');
  await expect(page.locator('.note-page .title')).toBeVisible();
  await expect(page.locator('#words')).toBeHidden();
});

test('a note has a page of its own, in English, and leads into the brain in both languages', async ({ page }) => {
  test.setTimeout(90_000);
  const wrong = watch(page);
  await page.goto(`/brain/${note.id}/`);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(note.title);
  await expect(page).toHaveTitle(`${note.title} · theMindDev`);
  await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href', new RegExp(`/brain/${note.id}/$`));
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await expect(page.locator('link[rel=alternate]')).toHaveCount(0);
  expect((await page.request.get(`/de/brain/${note.id}/`)).status()).toBe(404);
  const [{ '@graph': [crumbs, article] }] = await data(page);
  expect(article).toMatchObject({ '@type': 'Article', headline: note.title, inLanguage: 'en' });
  expect(crumbs['@type']).toBe('BreadcrumbList');
  expect(crumbs.itemListElement.at(-1).item).toMatch(new RegExp(`/brain/${note.id}/$`));
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  // DE leads to the same note in the German brain.
  if (await page.locator('.top .menu').isVisible()) await page.locator('.top .menu').click();
  await page.locator('.lang a[hreflang=de]:visible').click();
  await expect(page).toHaveURL(`/de/#brain/${note.id}`);
  const inside = page.frameLocator('dialog.head iframe');
  await expect(inside.locator('#note h1')).toHaveText(note.title, { timeout: 40_000 });
  await expect(inside.locator('html')).toHaveAttribute('lang', 'de');
  await expect(inside.getByRole('button', { name: 'Zurück zum Gehirn' })).toBeAttached();
  await expect(inside.locator('#note h1')).toHaveAttribute('lang', 'en');
  await page.goto(`/brain/${note.id}/`);
  await page.getByRole('link', { name: 'Open in the brain' }).click();
  await expect(page.frameLocator('dialog.head iframe').locator('#note h1')).toHaveText(note.title, { timeout: 40_000 });
  expect(wrong).toEqual([]);
});

test('a category lists its pages; without words of its own search engines leave it out', async ({ page }) => {
  test.setTimeout(90_000);
  const wrong = watch(page);
  const map = readFileSync('dist/sitemap-0.xml', 'utf8');
  for (const topic of english.topics) {
    const html = readFileSync(`dist/brain/topic/${topic.id}/index.html`, 'utf8');
    const words = read(topic.file).html !== '';
    expect(/<meta name="robots" content="noindex, follow"/.test(html), topic.id).toBe(!words);
    expect(map.includes(`/brain/topic/${topic.id}/<`), topic.id).toBe(words);
  }
  // A note with hardly any words is left out too.
  for (const { id } of own) if (Math.abs(words(id) - 80) > 5) {
    expect(map.includes(`/brain/${id}/<`), id).toBe(words(id) > 80);
    expect(readFileSync(`dist/brain/${id}/index.html`, 'utf8').includes('content="noindex, follow"'), id).toBe(words(id) < 80);
  }
  const topic = english.topics.find(({ id }) => id === note.topic)!;
  await page.goto(`/brain/topic/${topic.id}/`);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(topic.name);
  await expect(page.locator('.contents section').first().locator('.rows a')).toHaveCount(english.notes.filter((one) => one.topic === topic.id && one.kind !== 'part').length);
  await page.getByRole('link', { name: 'Open in the brain' }).click();
  await expect(page.frameLocator('dialog.head iframe').locator('#note h1')).toHaveText(topic.name, { timeout: 40_000 });
  expect(wrong).toEqual([]);
});

test('the download of the brain is there', async ({ page }) => {
  const { zip } = english.index;
  test.skip(!zip, 'there is no download');
  const answer = await page.request.get(zip!.file);
  expect(answer.status()).toBe(200);
  expect((await answer.body()).subarray(0, 2).toString()).toBe('PK');
});

test('the search of the journal finds a note and leads to its page', async ({ page }) => {
  const wrong = watch(page);
  for (const path of ['/largelanguagemind/', '/largelanguagemind/?de']) {
    await page.goto(path);
    const field = page.locator('.entries input[type=search], input[type=search]').first();
    await field.fill(note.title);
    await expect(page.locator(`.found a[href="/brain/${note.id}/"]`)).toBeVisible();
  }
  // A page of the site is found too, and its address is the German one.
  const place = english.notes.find((one) => one.kind === 'page' && one.link!.startsWith('/#'))!;
  await page.locator('input[type=search]').first().fill(place.title);
  await expect(page.locator(`.found a[href="/de${place.link}"]`)).toBeVisible();
  await page.locator('input[type=search]').first().fill(note.title);
  await page.locator(`.found a[href="/brain/${note.id}/"]`).click();
  await expect(page).toHaveURL(`/brain/${note.id}/`);
  expect(wrong).toEqual([]);
});

test('search engines are told who made the site, and when an entry was written', async ({ page }) => {
  await page.goto('/');
  const [{ '@graph': [site, profile] }] = await data(page);
  expect([site['@type'], profile['@type'], profile.mainEntity['@type']]).toEqual(['WebSite', 'ProfilePage', 'Person']);
  await expect(page.locator('.words[data-screen=contact] .full')).toHaveText(profile.mainEntity.name.replace(' ', '\u00a0'));
  expect((await page.request.get(new URL(profile.mainEntity.image).pathname)).status()).toBe(200);
  const entry = english.notes.find((one) => one.kind === 'entry')!;
  await page.goto('/largelanguagemind/');
  expect((await data(page))[0]).toMatchObject({ '@type': 'Blog', name: 'Large Language Mind' });
  await page.goto(entry.link!);
  const [posting] = await data(page);
  expect(posting).toMatchObject({ '@type': 'BlogPosting', inLanguage: 'en' });
  expect(posting.datePublished).toMatch(/^\d{4}-\d\d-\d\d$/);
});
