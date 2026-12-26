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
