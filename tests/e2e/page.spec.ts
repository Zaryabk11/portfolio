import { test, expect } from '@playwright/test';

test('serves the built page', async ({ page }) => {
  const res = await page.goto('/?nointro');
  expect(res!.status()).toBe(200);
  expect((await page.request.get('/covers/felice.jpg')).status()).toBe(200);
  // origin check, proves the Worker runs
  expect((await page.request.post('/api/contact', { data: {} })).status()).toBe(403);
});

test.describe('static markup (no JS)', () => {
  test.use({ javaScriptEnabled: false });

  test('hero, cards, spines', async ({ page }) => {
    await page.goto('/?nointro');
    const h1 = await page.locator('h1').innerText();
    expect(h1).toContain('I design products,');
    expect(h1).toContain('then I build them.');
    await expect(page.locator('.card')).toHaveCount(4);
    await expect(page.locator('.spine')).toHaveCount(5);
  });

  test('den is inert and the player is lazy', async ({ page }) => {
    await page.goto('/?nointro');
    await expect(page.locator('.den')).toHaveAttribute('inert', '');
    const player = page.locator('.den__player');
    await expect(player).toHaveAttribute('data-src', /.+/);
    expect(await player.getAttribute('src')).toBeNull();
  });

  test('links, privacy, turnstile key', async ({ page }) => {
    await page.goto('/?nointro');
    await expect(page.locator('a[href="https://github.com/Zaryabk11"]')).toHaveCount(2);
    await expect(page.locator('a[href="https://www.linkedin.com/in/Zaryab-Hassan99"]')).toHaveCount(2);
    await expect(page.locator('a[href^="mailto:"]')).toHaveCount(0);
    await expect(page.locator('.write__form')).toHaveAttribute('data-sitekey', '0x4AAAAAAG4JChyLe3FyYamZ');
    expect(await page.content()).not.toMatch(/[a-z0-9._-]+@[a-z0-9-]+\.[a-z]{2,}/i);
  });
});

test('no horizontal overflow', async ({ page }) => {
  await page.goto('/?nointro');
  const o = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, iw: innerWidth }));
  expect(o.sw).toBeLessThanOrEqual(o.iw);
});
