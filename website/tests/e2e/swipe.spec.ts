import { expect, test } from '@playwright/test';

/** A phone's browser hides its bars while the page scrolls, and the window grows. The page must neither move with that nor be scrolled by the browser itself. */
test('one swipe is one screen, and the bars of a phone move nothing', async ({ page }) => {
  test.skip(test.info().project.name !== 'phone', 'real touches can only be sent to Chrome');
  await page.goto('/');
  await page.waitForFunction(() => 'ready' in document.documentElement.dataset);
  const hand = await page.context().newCDPSession(page);
  const swipe = async (from: number, to: number) => {
    await hand.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 195, y: from }] });
    for (let i = 1; i <= 8; i++) await hand.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: 195, y: from + ((to - from) * i) / 8 }] });
    await hand.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await page.waitForTimeout(700);
  };
  const seen = () => page.evaluate(() => ({ screen: scrollY / document.querySelector<HTMLElement>('main > section')!.offsetHeight, high: document.querySelector<HTMLElement>('.stage')!.offsetHeight, marks: Math.round(document.querySelector('.line')!.getBoundingClientRect().top) }));
  const first = await seen();
  expect(first).toMatchObject({ screen: 0, high: 844 });
  for (const n of [1, 2, 3]) {
    await swipe(600, 120);
    expect(await seen()).toEqual({ ...first, screen: n });
  }
  await swipe(200, 700);
  expect(await seen()).toEqual({ ...first, screen: 2 });

  // The window changes under a resting finger: nothing moves. When the finger has gone, the page takes the new height, on the same screen
  await hand.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 195, y: 500 }] });
  await page.setViewportSize({ width: 390, height: 744 });
  await page.waitForTimeout(500);
  expect(await seen()).toMatchObject({ high: first.high, marks: first.marks });
  await hand.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await expect.poll(async () => (await seen()).high).toBe(744);
  expect((await seen()).screen).toBeCloseTo(2, 2);

  // Down to the foot of the page and back
  for (let n = 3; n <= 9; n++) await swipe(600, 120);
  expect((await seen()).screen).toBeCloseTo(9, 2);
  await swipe(600, 120);
  expect((await seen()).screen).toBeGreaterThan(9.1);
  await swipe(120, 700);
  expect((await seen()).screen).toBeCloseTo(9, 2);
});

/** Safari opens a link from another app in a page that has no window yet: its size is 0 until it is shown. */
test('a page that is loaded before it has a window becomes the moving page, not the plain one', async ({ page }) => {
  await page.addInitScript(() => {
    if (window.top !== window) return;
    const real = { innerWidth: Object.getOwnPropertyDescriptor(window, 'innerWidth')!, innerHeight: Object.getOwnPropertyDescriptor(window, 'innerHeight')! };
    for (const name of ['innerWidth', 'innerHeight'] as const) Object.defineProperty(window, name, { configurable: true, get: () => 0 });
    (window as unknown as { show: () => void }).show = () => {
      Object.defineProperties(window, real);
      dispatchEvent(new Event('resize'));
    };
  });
  await page.goto('/');
  await page.waitForTimeout(800);
  expect(await page.evaluate(() => 'plain' in document.documentElement.dataset)).toBe(false);
  await page.evaluate(() => (window as unknown as { show: () => void }).show());
  await page.waitForFunction(() => 'ready' in document.documentElement.dataset);
  expect(await page.evaluate(() => 'plain' in document.documentElement.dataset)).toBe(false);
  await expect(page.getByRole('heading', { level: 1 })).toBeInViewport({ ratio: 1 });
});

/** Every page but the first one scrolls as usual. They share the style file of the first page, whose stage takes the swipes itself. */
for (const path of ['/largelanguagemind/', '/largelanguagemind/?de', '/largelanguagemind/the-concept-of-bias/', '/legal/', '/de/legal/', '/brain/aws/', '/brain/topic/software/'])
  test(`a finger scrolls ${path}`, async ({ page }) => {
    test.skip(!test.info().project.name.endsWith('phone'), 'only where fingers are');
    await page.goto(path);
    await page.waitForTimeout(500);
    const allowed = await page.evaluate(() => {
      const wrong: string[] = [];
      for (let e = document.elementFromPoint(innerWidth / 2, innerHeight * 0.6); e; e = e.parentElement) {
        const { touchAction } = getComputedStyle(e);
        if (!/auto|pan-y|manipulation/.test(touchAction)) wrong.push(`${e.tagName} ${touchAction}`);
      }
      return wrong;
    });
    expect(allowed).toEqual([]);
    if (test.info().project.name !== 'phone') return; // real touches can only be sent to Chrome
    const hand = await page.context().newCDPSession(page);
    const top = () => page.evaluate(() => Math.max(scrollY, ...[...document.querySelectorAll('main, article')].map((e) => e.scrollTop)));
    const room = await page.evaluate(() => Math.max(document.documentElement.scrollHeight - innerHeight, ...[...document.querySelectorAll('main, article')].map((e) => e.scrollHeight - e.clientHeight)));
    await hand.send('Input.synthesizeScrollGesture', { x: 195, y: 560, yDistance: -400, gestureSourceType: 'touch', speed: 1600 });
    if (room > 100) await expect.poll(top).toBeGreaterThan(80);
  });
