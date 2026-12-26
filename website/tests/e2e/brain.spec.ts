import { readFileSync } from 'node:fs';
import { expect, test, type FrameLocator, type Page } from '@playwright/test';

type Note = { id: string; title: string; short?: string; topic: string; links: string[]; link?: string; kind: string; lang?: string };
type Notes = { topics: { id: string; name: string }[]; notes: Note[] };
const english = JSON.parse(readFileSync('dist/brain/pinned/notes-real.json', 'utf8')) as Notes; // the notes are English only
const note = english.notes.find((one) => one.kind === 'note')!;
const topicOf = (all: Notes, one: Note) => all.topics.find(({ id }) => id === one.topic)!.name;

/** Everything that goes wrong while the page is used, also what the script protection stops. */
function watch(page: Page) {
  const wrong: string[] = [];
  page.on('pageerror', (error) => wrong.push(error.message));
  page.on('console', (message) => message.type() === 'error' && wrong.push(message.text()));
  page.on('response', (answer) => answer.status() >= 400 && wrong.push(`${answer.status()} ${answer.url()}`));
  return wrong;
}

/** A picture of the page. In WebKit, taking one adds a style that the script protection refuses: only messages of that moment are forgiven. */
async function photo(page: Page, name: string, wrong: string[]) {
  const before = wrong.length;
  await page.screenshot({ path: `test-results/${name}-${test.info().project.name}.png` });
  const during = wrong.splice(before);
  wrong.push(...during.filter((text) => !text.startsWith('Refused to apply a stylesheet')));
}

/** On a phone the topics come up as a sheet, elsewhere they always stand beside the brain. */
async function openTopics(brain: FrameLocator) {
  const button = brain.locator('#sheet');
  if (await button.isVisible()) await button.click();
}

test('on a phone the topics are a sheet: it opens, and the cross, Escape and a tap beside it close it', async ({ page }) => {
  test.skip(!test.info().project.name.endsWith('phone'), 'elsewhere the topics always stand beside the brain');
  await page.goto('/#brain');
  const brain = page.frameLocator('dialog.head iframe');
  await expect(brain.locator('body:not(.coming)')).toBeAttached({ timeout: 40_000 });
  const button = brain.locator('#sheet');
  const first = brain.locator('#all > li > button').first();
  const shut = [() => brain.locator('#shut').click(), () => page.keyboard.press('Escape'), () => page.mouse.click(190, 90)];
  await expect(first).toBeHidden();
  for (const close of shut) {
    await button.click();
    await expect(button).toHaveAttribute('aria-expanded', 'true');
    await expect(first).toBeInViewport({ ratio: 1 });
    await expect(brain.locator('#take')).toBeInViewport({ ratio: 0.9 });
    await page.waitForTimeout(400);
    await close();
    await expect(first).toBeHidden();
    await expect(page.locator('dialog.head')).toHaveAttribute('open'); // only the sheet has gone, not the brain
  }
});

test('open the head, search a note, read it, go back', async ({ page }) => {
  test.setTimeout(60_000);
  test.skip(!note, 'there is no note yet');
  const wrong = watch(page);
  await page.goto('/');
  await page.locator('.do [data-open-head]').click();
  const brain = page.frameLocator('dialog.head iframe');
  await expect(brain.locator('body:not(.coming)')).toBeAttached({ timeout: 30_000 });
  await photo(page, 'brain', wrong);
  await brain.getByRole('searchbox').fill(note.title);
  await brain.locator('#all li li button:visible').first().click();
  await expect(brain.locator('#note h1')).toHaveText(note.title);
  await expect(brain.locator('#note h1')).toBeVisible();
  await page.waitForTimeout(1500);
  await photo(page, 'note', wrong);
  await page.keyboard.press('Escape');
  await expect(brain.locator('#note')).toBeHidden();
  // It was opened from the whole brain, so that is what one comes back to.
  await expect(brain.locator('#all > li.open')).toHaveCount(0);
  // Opened from its topic, the topic is one step back, and the whole brain one more.
  const topic = brain.locator('#all > li > button').filter({ hasText: topicOf(english, note) });
  await openTopics(brain);
  await topic.click();
  await expect(brain.locator('#all > li.open')).toContainText(topicOf(english, note));
  await brain.locator('#all > li.open li button').filter({ hasText: note.short ?? note.title }).first().click();
  await expect(brain.locator('#note h1')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(brain.locator('#note')).toBeHidden();
  await expect(brain.locator('#all > li.open')).toContainText(topicOf(english, note));
  await brain.getByRole('button', { name: 'Whole brain' }).click();
  await expect(brain.locator('#all > li.open')).toHaveCount(0);
  await page.getByRole('button', { name: 'Leave my mind' }).click();
  await expect(page.locator('dialog.head')).not.toHaveAttribute('open');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  expect(wrong).toEqual([]);
});

test('from topic to note to note, and an entry of the journal leads to its page', async ({ page }) => {
  test.setTimeout(90_000);
  const entry = english.notes.find((one) => one.kind === 'entry' && one.links.length > 0);
  test.skip(!entry, 'there is no entry in the journal yet');
  const wrong = watch(page);
  await page.goto('/#brain');
  const brain = page.frameLocator('dialog.head iframe');
  await expect(brain.locator('body:not(.coming)')).toBeAttached({ timeout: 40_000 });
  // Every topic is in the list, and one that is chosen shows its notes.
  for (const { name } of english.topics) await expect(brain.locator('#all .name').getByText(name, { exact: true })).toBeAttached();
  const topic = brain.locator('#all > li > button').filter({ hasText: topicOf(english, entry!) });
  await openTopics(brain);
  await topic.click();
  await expect(topic).toHaveAttribute('aria-expanded', 'true');
  await brain.locator('#all li li button:visible').filter({ hasText: entry!.short ?? entry!.title }).click();
  const title = brain.locator('#note h1');
  await expect(title).toHaveText(entry!.title);
  const way = brain.locator('.source a');
  await expect(way).toContainText('Read it in the journal');
  await expect(way).toHaveAttribute('href', entry!.link!);
  expect((await page.request.get(entry!.link!)).status()).toBe(200);
  // Every neighbour stands in one of the two lists, once, and leads on.
  const near = brain.locator('#note .ends .rows a');
  await expect(near).toHaveCount(entry!.links.length);
  const next = english.notes.find((one) => one.id === entry!.links[0])!;
  await near.filter({ hasText: next.short ?? next.title }).first().click();
  await expect(title).toHaveText(next.title);
  // The way at the top: the page of the category, then the index of everything.
  await brain.locator(`#note .way a[href="#brain/topic/${next.topic}"]`).click();
  await expect(brain.locator('#note')).toHaveClass(/category/); // a note may have the name of its category
  await expect(title).toHaveText(topicOf(english, next));
  await expect(brain.locator('#note .contents .rows a')).toHaveCount(english.notes.filter((one) => one.topic === next.topic).length);
  await brain.locator('#note .way').getByRole('link', { name: 'Index' }).click();
  await expect(title).toHaveText('Index');
  await brain.getByRole('button', { name: 'Back to the brain' }).click();
  await expect(brain.locator('#note')).toBeHidden();
  expect(wrong).toEqual([]);
});

// Where the way back ends: on Minds the brain begins with the cut that stands there, so one comes back to it.
// From anywhere else the way begins in the head of the first screen, so that is where one stands afterwards.
for (const [from, path, name, leave] of [
  ['Minds', '/#minds', 'Read my mind', 'Leave my mind'],
  ['the footer', '/de/', 'Gedanken lesen', 'Kopf verlassen'],
]) test(`the brain opened from ${from} leads back to the ${from === 'Minds' ? 'same place' : 'head it began in'}`, async ({ page }) => {
  test.setTimeout(90_000);
  const wrong = watch(page);
  await page.goto(path);
  await page.waitForFunction(() => 'ready' in document.documentElement.dataset);
  const part = page.locator(from === 'Minds' ? '.words[data-screen=minds]' : 'footer.foot');
  if (from === 'Minds') await expect(part).toHaveCSS('opacity', '1');
  else await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
  const link = part.getByRole('link', { name });
  await expect(link).toBeInViewport({ ratio: 1 });
  await page.waitForTimeout(1500); // the stage has come to rest
  const place = () => page.evaluate(() => Math.round(scrollY));
  const before = from === 'Minds' ? await place() : 0;
  const back = from === 'Minds' ? link : page.locator('.do [data-open-head]');
  await link.click();
  await expect(page.frameLocator('dialog.head iframe').locator('body:not(.coming)')).toBeAttached({ timeout: 30_000 });
  await page.waitForTimeout(1500);
  await photo(page, `brain-from-${from === 'Minds' ? 'minds' : 'footer'}`, wrong);
  await page.getByRole('button', { name: leave }).click();
  await expect(page.locator('dialog.head')).not.toHaveAttribute('open');
  await page.waitForTimeout(1500);
  expect(Math.abs((await place()) - before)).toBeLessThan(3);
  await expect(back).toBeInViewport({ ratio: 1 });
  await expect(back).toBeFocused();
  expect(wrong).toEqual([]);
});

test('calm: the brain is there at once', async ({ page }) => {
  test.setTimeout(60_000);
  const wrong = watch(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await page.locator('.do [data-open-head]').click();
  await expect(page.frameLocator('dialog.head iframe').locator('body:not(.coming)')).toBeAttached({ timeout: 30_000 });
  expect(wrong).toEqual([]);
});

test('without script every word is there, in order, and the ways in the header lead to it', async ({ browser }) => {
  const page = await (await browser.newContext({ javaScriptEnabled: false })).newPage();
  await page.goto('/');
  const titles = page.locator('main h2');
  expect(await titles.count()).toBeGreaterThan(5);
  for (const title of await titles.all()) await expect(title).toBeVisible();
  for (const way of await page.locator('.top .ways a[href^="#"]').all()) {
    await way.click();
    await expect(page.locator((await way.getAttribute('href'))!).locator('h2, h3').first()).toBeInViewport();
  }
  await page.screenshot({ path: `test-results/plain-${test.info().project.name}.png`, fullPage: true });
});

test('if a script is missing, the plain page appears', async ({ page }) => {
  await page.route('**/_astro/*.js', (route) => route.abort());
  await page.goto('/');
  for (const title of await page.locator('main h2').all()) await expect(title).toBeVisible();
});

test('a link to a part of the page opens it', async ({ page }) => {
  const wrong = watch(page);
  await page.goto('/#infrastructure');
  await expect(page.locator('.words[data-screen=infrastructure]')).toHaveCSS('opacity', '1', { timeout: 20_000 });
  expect(wrong).toEqual([]);
});

test('a link to a category of the brain opens it, in both languages', async ({ page }) => {
  const wrong = watch(page);
  for (const [path, back] of [['/#brain/topic/ml', 'Back to the brain'], ['/de/#brain/topic/ml', 'Zurück zum Gehirn']]) {
    await page.goto('about:blank');
    await page.goto(path);
    const brain = page.frameLocator('dialog.head iframe');
    await expect(brain.locator('#note h1')).toHaveText('Machine learning', { timeout: 20_000 });
    await expect(brain.getByRole('button', { name: back })).toBeAttached();
  }
  expect(wrong).toEqual([]);
});

test('Projects opens the projects, and after the last screen comes a normal footer', async ({ page }) => {
  const wrong = watch(page);
  await page.goto('/');
  await page.waitForFunction(() => 'ready' in document.documentElement.dataset);
  const menu = page.locator('.top .menu');
  if (await menu.isVisible()) await menu.click();
  await page.locator('a[data-from=projects]:visible').click();
  const projects = page.locator('.words[data-screen=projects]');
  await expect(projects).toHaveCSS('opacity', '1');
  await expect(page.locator('.words[data-screen=contact]')).toHaveCSS('opacity', '0');
  const links = projects.locator('li a');
  expect(await links.count()).toBeGreaterThan(3);
  for (const link of await links.all()) await expect(link).toBeInViewport({ ratio: 1 });
  // After the last screen the page scrolls on to a normal footer and stays there.
  await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
  const footer = page.locator('footer.foot');
  await expect(footer.getByRole('link', { name: 'GitHub' })).toBeInViewport({ ratio: 1 });
  await page.waitForTimeout(1500);
  await expect(footer.getByRole('link', { name: 'GitHub' })).toBeInViewport({ ratio: 1 });
  await footer.getByRole('button', { name: 'Picture sources' }).click();
  await expect(page.getByRole('dialog', { name: 'Picture sources' })).toBeVisible();
  await page.getByRole('dialog', { name: 'Picture sources' }).getByRole('button').click();
  await expect(footer.getByRole('link', { name: 'GitHub' })).toBeInViewport({ ratio: 1 });
  expect(wrong).toEqual([]);
});

test('a phone fetches the brain only when somebody wants it', async ({ page }) => {
  test.skip(!test.info().project.name.endsWith('phone'));
  test.setTimeout(60_000);
  const asked: string[] = [];
  page.on('request', (one) => asked.push(new URL(one.url()).pathname));
  await page.goto('/');
  await page.waitForFunction(() => 'volume' in document.documentElement.dataset);
  // A swipe that begins on the head only scrolls.
  await page.locator('[data-head] img').dispatchEvent('touchstart');
  await page.waitForTimeout(7000);
  expect(asked.filter((path) => /^\/brain/.test(path))).toEqual([]);
  expect(asked.filter((path) => /\/volume-/.test(path))).toEqual([expect.stringMatching(/-phone\.bin$/)]);
  // A tap asks for it, and on a slow line the page says that it is loading.
  await page.route('**/*.vol', async (route) => {
    await new Promise((done) => setTimeout(done, 4000));
    await route.continue();
  });
  await page.locator('[data-head] img').tap();
  await expect(page.locator('.do [data-open-head]')).toHaveText(/Loading/);
  await expect(page.frameLocator('dialog.head iframe').locator('body:not(.coming)')).toBeAttached({ timeout: 30_000 });
});

test('EN DE changes the words where they stand: no page is loaded, screen, scroll and the open note stay', async ({ page }) => {
  test.setTimeout(90_000);
  const wrong = watch(page);
  const loads: string[] = [];
  page.on('request', (request) => request.isNavigationRequest() && loads.push(new URL(request.url()).pathname));
  const stands = () => page.waitForFunction(() => 'ready' in document.documentElement.dataset);
  const choose = async (language: string) => {
    const menu = page.locator('.top .menu');
    const link = page.locator(`.lang a[hreflang=${language}]:visible`);
    if (!(await link.count())) await menu.click(); // on a phone it stands in the menu, which stays open
    await link.click();
    await expect(page.locator('html')).toHaveAttribute('lang', language);
  };
  const state = () => page.evaluate(() => ({ same: 'mark' in window, scroll: Math.round(scrollY), steps: history.length }));
  /** Where the switch stands: the two must not slide away under the pointer, though the words beside them are longer in one language */
  const place = (inside: string) =>
    page.evaluate((one) => {
      const box = document.querySelector(`${one} .lang`)!.getBoundingClientRect();
      return [Math.round(box.left), Math.round(box.right), Math.round(box.top)];
    }, inside);
  const design = page.locator('.words[data-screen=design]');
  await page.goto('/#design');
  await stands();
  await expect(design).toHaveCSS('opacity', '1');
  await page.evaluate(() => Object.assign(window, { mark: true })); // gone as soon as a page is loaded
  const before = await state();
  const header = await place('.top');
  loads.length = 0;
  await choose('de');
  await expect(page).toHaveURL('/de/#design');
  await expect(design.locator('h2')).toHaveText(/Von Anforderungen/);
  expect(await place('.top')).toEqual(header);
  await expect(design).toHaveCSS('opacity', '1');
  await expect(page).toHaveTitle('Mohammad Alhaj (theMindDev), Softwareentwickler in Berlin');
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute('content', /share-de/);
  await expect(page.locator('.lang a[hreflang=de]:visible')).toHaveAttribute('aria-current', 'true');
  await choose('en');
  await expect(page).toHaveURL('/#design');
  await expect(design.locator('h2')).toHaveText(/From requirements/);
  expect(await state()).toEqual(before);
  // Quickly there and back: the last choice counts
  await page.evaluate(() => ['de', 'en', 'de'].forEach((one) => document.querySelector<HTMLElement>(`.top .lang a[hreflang=${one}]`)!.click()));
  await expect(design.locator('h2')).toHaveText(/Von Anforderungen/);
  await expect(page).toHaveURL('/de/#design');
  expect(await state()).toEqual(before);
  expect(loads).toEqual([]);
  // Loaded again, the address gives the same language and place
  await page.reload();
  await stands();
  await expect(design.locator('h2')).toHaveText(/Von Anforderungen/);
  await expect(design).toHaveCSS('opacity', '1');

  // The brain, a note in it, and the other language
  await page.goto('about:blank'); // otherwise only the hash changes and nothing loads anew
  await page.goto('/#brain/' + note.id);
  const brain = page.frameLocator('dialog.head iframe');
  const title = brain.locator('#note h1');
  await expect(title).toHaveText(note.title, { timeout: 40_000 });
  loads.length = 0;
  const other = note;
  const above = await place('dialog.head');
  await page.locator('dialog.head .lang a[hreflang=de]').click();
  await expect(title).toHaveText(other.title);
  await expect(brain.getByRole('button', { name: 'Zurück zum Gehirn' })).toBeAttached();
  await expect(brain.locator('#note .way li').nth(1)).toHaveText(topicOf(english, other));
  if (other.links.length) await expect(brain.getByRole('heading', { name: 'Verbunden mit' })).toBeVisible();
  await expect(brain.locator('h1.sr')).toHaveText('Mein Gehirn in 3D, mit Notizen');
  expect(await place('dialog.head')).toEqual(above);
  await photo(page, 'note-german', wrong);
  await page.locator('dialog.head .lang a[hreflang=en]').click();
  await expect(title).toHaveText(note.title);
  await expect(brain.getByRole('button', { name: 'Back to the brain' })).toBeAttached();
  await expect(brain.locator('#note .way li').nth(1)).toHaveText(topicOf(english, note));
  expect(loads).toEqual([]);
  expect(wrong).toEqual([]);
  expect(await page.context().cookies()).toEqual([]);
});

test('EN DE stays a real link: if the other page cannot be fetched, it is opened', async ({ page }) => {
  await page.goto('/#design');
  await page.waitForFunction(() => 'ready' in document.documentElement.dataset);
  let refused = 0;
  await page.route('**/de/', (route) => (route.request().isNavigationRequest() ? route.continue() : (refused++, route.abort())));
  await page.evaluate(() => document.querySelector<HTMLElement>('.top .lang a[hreflang=de]')!.click());
  await expect(page).toHaveURL('/de/#design');
  await expect(page.locator('.words[data-screen=design] h2')).toHaveText(/Von Anforderungen/);
  expect(refused).toBeGreaterThan(0);
});

test('the German page stands in the HTML, also without script', async ({ browser }) => {
  const page = await (await browser.newContext({ javaScriptEnabled: false })).newPage();
  await page.goto('/de/');
  await expect(page).toHaveTitle('Mohammad Alhaj (theMindDev), Softwareentwickler in Berlin');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(/Aus.*Ideen mache ich.*funktionierende/);
  for (const title of await page.locator('main h2').all()) await expect(title).toBeVisible();
  await page.screenshot({ path: `test-results/plain-german-${test.info().project.name}.png`, fullPage: true });
});

test('the scan of the brain is unpacked beside the page, not on it', async ({ page }) => {
  const wrong = watch(page);
  const workers: string[] = [];
  const asked: string[] = [];
  page.on('worker', (one) => workers.push(new URL(one.url()).pathname));
  page.on('request', (one) => asked.push(new URL(one.url()).pathname));
  await page.goto('/brain/');
  await expect(page.locator('body:not(.coming)')).toBeAttached({ timeout: 30_000 });
  // Were the worker refused by the site's own protection, the brain would still come, only slower: so this is looked at here.
  expect(workers.length).toBeGreaterThan(0);
  expect(workers.every((path) => /unpack/.test(path))).toBe(true);
  // One scan and only one: the smaller file on a phone, where the look has one.
  const look = /const USE = "(\w+)"/.exec(readFileSync('src/brain/main.js', 'utf8'))![1];
  const files = new RegExp(`\\b${look}: \\{([^}]*)\\}`).exec(readFileSync('src/brain/brain.js', 'utf8'))![1];
  const [large, small] = ['url', 'small'].map((name) => new RegExp(`\\b${name}: "([^"]+)"`).exec(files)?.[1]);
  const wanted = test.info().project.name.endsWith('phone') ? (small ?? large) : large;
  expect(asked.filter((path) => path.endsWith('.vol'))).toEqual([wanted]);
  expect(wrong).toEqual([]);
});
