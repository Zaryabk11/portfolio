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

test('layout: no sideways scroll, title stays beside the body, repo link shown', async ({ page }) => {
  await page.goto('/?nointro');
  await page.locator('.card').first().click();
  await expect(page.locator('.case__close')).toBeFocused();
  const link = page.locator('.case__facts a');
  await expect(link).toHaveAttribute('href', 'https://github.com/Zaryabk11/hissa');
  expect(await page.evaluate(() => { const c = document.querySelector('.case')!; return c.scrollWidth - c.clientWidth; })).toBe(0);
  if (page.viewportSize()!.width < 860) return; // one column on a phone, nothing to stick
  await page.evaluate(() => { document.querySelector('.case')!.scrollTop = 1500; });
  await expect.poll(() => page.locator('.case__title').evaluate((el) => { const r = el.getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight; })).toBe(true);
});

test('keyboard open', async ({ page }) => {
  await page.goto('/?nointro');
  await page.locator('.card').first().focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('.case')).toHaveClass(/is-open/);
});
