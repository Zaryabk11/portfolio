import { test, expect } from '@playwright/test';

test('open and close', async ({ page }) => {
  await page.goto('/?nointro');
  const card = page.locator('.card').first(), overlay = page.locator('.case');
  await card.click();
  await expect(overlay).toHaveClass(/is-open/);
  await expect(page.locator('#case-title')).toHaveText('Hissa');
  await expect(page.locator('.case__body')).toContainText('Most calorie apps are cold');
  await expect(page.locator('.case__body img').first()).toHaveAttribute('src', '/work/hissa-landing.jpg');
  await expect(page.locator('.case__close')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(overlay).not.toHaveClass(/is-open/);
  await expect(card).toBeFocused();
});

test('layout: no sideways scroll, images beside their text, repo link shown', async ({ page }) => {
  await page.goto('/?nointro');
  await page.locator('.card').first().click();
  await expect(page.locator('.case__close')).toBeFocused();
  await expect(page.locator('[data-repo-link]')).toHaveAttribute('href', 'https://github.com/Zaryabk11/hissa');
  expect(await page.evaluate(() => { const c = document.querySelector('.case')!; return c.scrollWidth - c.clientWidth; })).toBe(0);
  if (page.viewportSize()!.width < 860) return; // one column on a phone
  const sec = page.locator('.case__sec', { has: page.locator('.case__txt') }).first();
  const [txt, fig] = await Promise.all([sec.locator('.case__txt').boundingBox(), sec.locator('.case__fig').boundingBox()]);
  expect(fig!.x).toBeGreaterThan(txt!.x + txt!.width); // side by side, not stacked
});

test('Replay AI links its live demo and its repo; Hissa has no live row', async ({ page }) => {
  await page.goto('/?nointro');
  await page.locator('.card').nth(1).click();
  await expect(page.locator('#case-title')).toHaveText('Replay AI');
  await expect(page.locator('.case__facts a[href="https://replay-ai-mauve.vercel.app/"]')).toBeVisible();
  await expect(page.locator('.case__facts a[href="https://github.com/Zaryabk11/replay-ai"]')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('.case')).not.toHaveClass(/is-open/);
  await page.locator('.card').first().click();
  await expect(page.locator('#case-title')).toHaveText('Hissa');
  await expect(page.locator('[data-live-row]').first()).toBeHidden();
});

test('the hero scrolls with the text from the first frame', async ({ page }) => {
  await page.goto('/?nointro');
  await page.locator('.card').first().click();
  await expect(page.locator('.case')).toHaveClass(/is-open/);
  // still mid-animation: the close button has not finished fading in
  expect(await page.locator('.case__img').evaluate((el) => getComputedStyle(el).position)).toBe('absolute');
});

test('keyboard open', async ({ page }) => {
  await page.goto('/?nointro');
  await page.locator('.card').first().focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('.case')).toHaveClass(/is-open/);
});
