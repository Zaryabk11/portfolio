import { test, expect } from '@playwright/test';

test('serves the built page', async ({ page }) => {
  const res = await page.goto('/?nointro');
  expect(res!.status()).toBe(200);
  expect((await page.request.get('/covers/felice.jpg')).status()).toBe(200);
  // origin check, proves the Worker runs
  expect((await page.request.post('/api/contact', { data: {} })).status()).toBe(403);
});
