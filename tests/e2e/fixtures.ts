import { expect, type Page } from '@playwright/test';

// 7 wins in 10: slots < 128 are Radiant, so a win is (slot < 128) === radiant_win
export const matches = Array.from({ length: 10 }, (_, i) => ({ player_slot: i % 2 ? 130 : 1, radiant_win: i < 7 ? i % 2 === 0 : i % 2 === 1 }));

/** Stub every third-party host the room touches, so tests never hit the network. */
export async function stubThirdParty(page: Page): Promise<void> {
  await page.route('https://api.opendota.com/**', (r) =>
    r.fulfill({ json: r.request().url().endsWith('/recentMatches') ? matches : { rank_tier: 53, profile: { personaname: 'Radhan' } } }));
  await page.route('https://open.spotify.com/**', (r) => r.fulfill({ body: '' }));
}

export async function toFooter(page: Page): Promise<void> {
  await page.evaluate(() => document.fonts.ready);
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await page.waitForTimeout(400);
}

const live = (page: Page): Promise<number> => page.locator('.ice__cracks path:not(.fresh)').count();

/** Tap the centre of a live ice block that is on screen and not a link or button, then wait for it to break. */
export async function tap(page: Page): Promise<void> {
  await toFooter(page);
  const before = await live(page);
  const pt = await page.evaluate(() => {
    const box = document.querySelector('.ice')!, r = box.getBoundingClientRect();
    for (const p of document.querySelectorAll('.ice__cracks path:not(.fresh)')) {
      const n = (p.getAttribute('d')!.match(/-?\d+(\.\d+)?/g) ?? []).map(Number);
      let x = 0, y = 0;
      for (let i = 0; i < n.length; i += 2) { x += n[i]; y += n[i + 1]; }
      // cells are convex, so the vertex mean lies inside; the hit test works in unscaled box px
      const cx = r.left + x / (n.length / 2), cy = r.top + y / (n.length / 2);
      if (cy < 0 || cy > innerHeight || cx < r.left || cx > r.right || cy > r.bottom) continue;
      const el = document.elementFromPoint(cx, cy);
      if (el && box.contains(el) && !el.closest('a, button')) return [cx, cy];
    }
    return null;
  });
  expect(pt, 'a tappable live block').not.toBeNull();
  await page.mouse.click(pt![0], pt![1]);
  await expect.poll(async () => (await page.locator('.ice').evaluate((b) => b.classList.contains('is-open'))) || (await live(page)) < before).toBe(true);
}
