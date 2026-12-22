import { test, expect, type Page } from '@playwright/test';
import { stubThirdParty, tap, toFooter } from './fixtures';

const opened = async (page: Page): Promise<void> => {
  await expect(page.locator('.ice')).toHaveClass(/is-open/);
  expect(await page.locator('.den').getAttribute('inert')).toBeNull();
};

test.beforeEach(async ({ page }) => {
  await stubThirdParty(page);
});

test('three taps open the room', async ({ page }) => {
  await page.goto('/?nointro');
  for (let i = 0; i < 3; i++) await tap(page);
  await opened(page);
  await expect(page.locator('.den__player')).toHaveAttribute('src', /open\.spotify\.com\/embed\/playlist\/1dnaitU5H8EzK7V2vPyXnt/);
  await expect(page.locator('.dota__rank')).toHaveText('Legend III');
  await expect(page.locator('.dota__as')).toHaveText('Playing as Radhan');
  await expect(page.locator('.dota__form')).toBeVisible();
  await expect(page.locator('.dota__form span')).toHaveText('Won 7 of the last 10');
  await expect(page.locator('.dota__form i')).toHaveCount(10);
});

test('the room is fully visible once the ice breaks, even when it makes the footer taller', async ({ page }) => {
  await page.goto('/?nointro');
  for (let i = 0; i < 3; i++) await tap(page);
  await opened(page);
  await page.waitForTimeout(600); // the footer's scroll animation re-measures after the room opens
  expect(await page.locator('.den').evaluate((el) => getComputedStyle(el).opacity)).toBe('1');
});

test('nothing third-party before breaking', async ({ page }) => {
  const hosts: string[] = [];
  page.on('request', (r) => hosts.push(new URL(r.url()).host));
  await page.goto('/?nointro');
  await toFooter(page);
  await page.waitForTimeout(500);
  expect(hosts.filter((h) => h === 'open.spotify.com' || h === 'api.opendota.com')).toEqual([]);
  for (let i = 0; i < 3; i++) await tap(page);
  // the stubbed hosts are hit once the ice breaks, so the empty list above meant something
  await expect.poll(() => ['open.spotify.com', 'api.opendota.com'].every((h) => hosts.includes(h))).toBe(true);
});

test('resize after one tap keeps state', async ({ page }) => {
  await page.goto('/?nointro');
  await tap(page);
  const cells = await page.locator('.ice__cracks path').count();
  await page.setViewportSize({ width: 1000, height: 900 });
  await page.waitForTimeout(300);
  expect(await page.locator('.ice__cracks path').count()).toBe(cells); // no rebuild
  // crossing 860px while at the bottom leaves .practice pinned over the footer (the spike does the same):
  // a pass through the top lets ScrollTrigger release it
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(300);
  await tap(page);
  await page.waitForTimeout(1200); // long enough for a premature collapse to show
  expect(await page.locator('.ice').getAttribute('class')).not.toContain('is-open'); // the count survived: two breaks are not three
  await tap(page);
  await opened(page);
});

test('freeze it over', async ({ page }) => {
  await page.goto('/?nointro');
  for (let i = 0; i < 3; i++) await tap(page);
  await opened(page);
  await page.locator('.den__freeze').click();
  await expect(page.locator('.ice')).not.toHaveClass(/is-open/);
  expect(await page.locator('.shard').count()).toBe(0); // counted once: a retrying check would wait out stray shards
  await expect(page.locator('.den')).toHaveAttribute('inert', '');
  await expect(page.locator('.ice__break')).toBeFocused();
});

test('freezing puts a pulled-out book back', async ({ page }) => {
  await page.goto('/?nointro');
  for (let i = 0; i < 3; i++) await tap(page);
  await opened(page);
  await page.locator('.spine').first().click();
  await expect(page.locator('.book')).toBeVisible();
  await page.locator('.den__freeze').click();
  await expect(page.locator('.book')).toBeHidden();
  await expect(page.locator('.shelf')).not.toHaveClass(/is-out/);
});

test('keyboard break', async ({ page }) => {
  await page.goto('/?nointro');
  await toFooter(page);
  await page.focus('.ice__break');
  await page.keyboard.press('Enter');
  await opened(page);
});

test.describe('reduced motion', () => {
  test.use({ reducedMotion: 'reduce' });

  test('three taps open the room instantly', async ({ page }) => {
    await page.goto('/?nointro');
    for (let i = 0; i < 3; i++) await tap(page);
    await opened(page);
    await page.waitForTimeout(100);
    await expect(page.locator('.shard')).toHaveCount(0);
  });
});

test('room visible through frost', async ({ page }) => {
  await page.goto('/?nointro');
  await toFooter(page);
  const ice = (await page.locator('.ice').boundingBox())!;
  for (const sel of ['.den__books', '.den__dota']) {
    const b = (await page.locator(sel).boundingBox())!;
    expect(b, sel).not.toBeNull();
    expect(b.x < ice.x + ice.width && b.x + b.width > ice.x && b.y < ice.y + ice.height && b.y + b.height > ice.y, sel).toBe(true);
  }
  expect(await page.locator('.ice__frost').evaluate((el) => getComputedStyle(el).backdropFilter)).toContain('blur(10px)');
});
