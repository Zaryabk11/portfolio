import { test, expect, type Page, type Route } from '@playwright/test';
import { toFooter } from './fixtures';
import { MSG } from '../../src/lib/contact-messages';

type Turnstile = { turnstile?: { getResponse(): string | undefined } };

/** Count the posts to /api/contact and answer each with `reply()`. */
async function stubContact(page: Page, reply: () => object, delay = 0): Promise<{ bodies: Record<string, unknown>[] }> {
  const seen = { bodies: [] as Record<string, unknown>[] };
  await page.route('**/api/contact', async (r: Route) => {
    seen.bodies.push(r.request().postDataJSON());
    const json = reply();
    if (delay) await new Promise((res) => setTimeout(res, delay));
    await r.fulfill({ json });
  });
  return seen;
}

async function openSheet(page: Page): Promise<void> {
  await page.goto('/?nointro');
  await toFooter(page);
  await page.locator('.ice__links [data-write]').click();
  await expect(page.locator('.write')).toHaveAttribute('open', '');
}

// the localhost test key passes on its own; reset() after each send clears it, so wait for a fresh one
const tokenReady = (page: Page): Promise<void> =>
  expect.poll(() => page.evaluate(() => (window as unknown as Turnstile).turnstile?.getResponse() ?? ''), { timeout: 20000 }).not.toBe('');

async function fill(page: Page): Promise<void> {
  await page.fill('.write [name="email"]', 'someone@example.com');
  await page.fill('.write [name="subject"]', 'A project');
  await page.fill('.write [name="message"]', 'Hello, I have an idea for a site.');
}

test('open, fill, send', async ({ page }) => {
  const seen = await stubContact(page, () => ({ ok: true }));
  await openSheet(page);
  await expect(page.locator('[name="cf-turnstile-response"]')).not.toHaveValue('', { timeout: 20000 });
  await fill(page);
  await page.waitForTimeout(3100);
  await page.locator('.write__send').click();
  await expect(page.locator('.write__done')).toBeVisible();
  await expect(page.locator('.write__done .write__lede')).toHaveText('I’ll reply to someone@example.com.');
  expect(seen.bodies).toHaveLength(1);
  const b = seen.bodies[0];
  expect(b).toMatchObject({ email: 'someone@example.com', subject: 'A project', message: 'Hello, I have an idea for a site.', website: '' });
  expect(b.elapsed).toBeGreaterThanOrEqual(3000);
  expect(typeof b.token === 'string' && b.token.length > 0).toBe(true);
});

test('each error code shows its message', async ({ page }) => {
  test.setTimeout(120000); // five sends, and Turnstile solves again after each reset
  let code = '';
  await stubContact(page, () => ({ ok: false, error: code }));
  await openSheet(page);
  await fill(page);
  for (const c of ['invalid', 'captcha', 'limit', 'slow', 'send'] as const) {
    code = c;
    await tokenReady(page);
    await page.locator('.write__send').click();
    await expect(page.locator('.write__status')).toHaveText(MSG[c]);
  }
});

test('double submit sends once', async ({ page }) => {
  const seen = await stubContact(page, () => ({ ok: true }), 1000);
  await openSheet(page);
  await fill(page);
  await tokenReady(page);
  await page.evaluate(() => {
    const f = document.querySelector<HTMLFormElement>('.write__form')!;
    f.requestSubmit(); f.requestSubmit();
  });
  await expect(page.locator('.write__done')).toBeVisible();
  await page.waitForTimeout(300);
  expect(seen.bodies).toHaveLength(1);
});

test('blocked Turnstile', async ({ page }) => {
  await page.route('https://challenges.cloudflare.com/**', (r) => r.abort());
  const seen = await stubContact(page, () => ({ ok: true }));
  await openSheet(page);
  await fill(page);
  await page.locator('.write__send').click();
  await expect(page.locator('.write__status')).toHaveText(MSG.blocked);
  await page.locator('.write__send').click(); // still blocked on a second try, and still no call
  await expect(page.locator('.write__status')).toHaveText(MSG.blocked);
  expect(seen.bodies).toHaveLength(0);
});

test('Esc and backdrop close it', async ({ page }) => {
  await openSheet(page);
  const ice = page.locator('.ice'), before = await ice.getAttribute('class');
  const cells = await page.locator('.ice__cracks path').count();
  await page.keyboard.press('Escape');
  await expect(page.locator('.write')).not.toHaveAttribute('open');
  expect(await ice.getAttribute('class')).toBe(before);
  expect(await page.locator('.ice__cracks path').count()).toBe(cells);

  await page.locator('.ice__links [data-write]').click();
  await expect(page.locator('.write')).toHaveAttribute('open', '');
  await page.mouse.click(5, 5);
  await expect(page.locator('.write')).not.toHaveAttribute('open');
});

test.describe('reduced motion', () => {
  test.use({ reducedMotion: 'reduce' });

  test('the sheet opens and closes instantly', async ({ page }) => {
    await page.goto('/?nointro');
    await toFooter(page);
    // one synchronous run: no frame passes between the click and the check
    const r = await page.evaluate(() => {
      const d = document.querySelector<HTMLDialogElement>('.write')!;
      document.querySelector<HTMLElement>('.ice__links [data-write]')!.click();
      const opened = d.open, transform = getComputedStyle(d).transform;
      d.querySelector<HTMLElement>('.write__close')!.click();
      return { opened, transform, closed: !d.open };
    });
    expect(r).toEqual({ opened: true, transform: 'none', closed: true });
  });
});
