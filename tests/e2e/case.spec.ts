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

test('keyboard open', async ({ page }) => {
  await page.goto('/?nointro');
  await page.locator('.card').first().focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('.case')).toHaveClass(/is-open/);
});
