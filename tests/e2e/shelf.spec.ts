import { test, expect } from '@playwright/test';
import { stubThirdParty, tap } from './fixtures';

test('pull and put back', async ({ page }) => {
  await stubThirdParty(page);
  await page.goto('/?nointro');
  for (let i = 0; i < 3; i++) await tap(page);
  await expect(page.locator('.ice')).toHaveClass(/is-open/);
  const spines = page.locator('.spine'), book = page.locator('.book');

  await spines.nth(0).click();
  await expect(book).toBeVisible();
  // the spike shows the cover as an <img> inside .book
  await expect(book.locator('img')).toHaveAttribute('src', /\/covers\/felice\.jpg$/);
  await expect(page.locator('.shelf')).toHaveClass(/is-out/);

  await page.keyboard.press('Escape');
  await expect(book).toBeHidden();
  await expect(spines.nth(0)).toBeFocused();

  await spines.nth(1).click();
  await expect(book).toBeVisible();
  await expect(book.locator('img')).toHaveCount(0);
  await expect(book).toHaveText('The Art of Psychology');

  await book.click();
  await expect(book).toBeHidden();
  await expect(page.locator('.shelf')).not.toHaveClass(/is-out/);
});
