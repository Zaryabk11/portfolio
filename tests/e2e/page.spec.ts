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
    await expect(page.locator('.card')).toHaveCount(3);
    await expect(page.locator('.spine')).toHaveCount(5);
  });

  test('hero call to action', async ({ page }) => {
    await page.goto('/?nointro');
    await expect(page.locator('.hero a[href="#work"]')).toHaveText('See my work');
    await expect(page.locator('.hero a[href="#write"][data-write]')).toHaveText('Write to me');
    await expect(page.locator('.hero__sub')).toContainText('first sketch all the way to deployment');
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

test.describe('motion core', () => {
  test('no WebGL, no crash', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    await page.addInitScript(() => {
      const g = HTMLCanvasElement.prototype.getContext as (this: HTMLCanvasElement, t: string, ...a: unknown[]) => unknown;
      // @ts-expect-error test stub: force getContext to return null for any webgl request
      HTMLCanvasElement.prototype.getContext = function (t: string, ...a: unknown[]) { return /webgl/.test(t) ? null : g.call(this, t, ...a); };
    });
    await page.goto('/?nointro');
    await page.waitForLoadState('networkidle');
    expect(errors).toEqual([]);
    await expect(page.locator('.hero__title')).toBeVisible();
    for (const img of await page.locator('.card__cover--base').all()) {
      const src = await img.getAttribute('src');
      if (src) continue;
      const bg = await img.evaluate((el) => getComputedStyle(el.parentElement!).backgroundColor);
      expect(bg).toBe('rgb(31, 42, 37)');
    }
  });

  test('covers load', async ({ page }) => {
    await page.goto('/?nointro');
    const covers = page.locator('.card__cover--base');
    await expect(covers).toHaveCount(3);
    for (const img of await covers.all()) {
      await expect(img).toHaveAttribute('src', /^\/work\/.+\.jpg$/);
      await img.scrollIntoViewIfNeeded();
      await expect.poll(() => img.evaluate((el) => (el as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
    }
  });

  test('hero "See my work" scrolls to the projects', async ({ page }) => {
    await page.goto('/?nointro');
    await page.locator('.hero__btn').click();
    await expect.poll(() => page.locator('#work').evaluate((el) => Math.abs(el.getBoundingClientRect().top)), { timeout: 15000 }).toBeLessThan(4);
  });

  test('hero "Write to me" opens the contact sheet', async ({ page }) => {
    await page.goto('/?nointro');
    await page.locator('.hero__link').click();
    await expect(page.locator('dialog.write')).toHaveAttribute('open', '');
  });

  test('handoff drag', async ({ page }) => {
    await page.goto('/?nointro');
    await page.fill('.handoff input', '20');
    expect(await page.locator('.handoff').evaluate((el) => (el as HTMLElement).style.getPropertyValue('--split'))).toBe('20%');
  });
});

test.describe('intro and scroll choreography', () => {
  const hidden = (el: Element): boolean => getComputedStyle(el).display === 'none';

  test('intro plays and hides', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('.intro__name').first()).toBeVisible();
    await expect.poll(() => page.locator('.intro').evaluate(hidden), { timeout: 10000 }).toBe(true);
    const ty = await page.locator('.hero__title .line, .hero__title .line *').evaluateAll((els) =>
      els.map((el) => { const t = getComputedStyle(el).transform; return t === 'none' ? 0 : new DOMMatrix(t).m42; }));
    expect(ty.length).toBeGreaterThan(0);
    for (const y of ty) expect(y).toBe(0);
    await expect.poll(() => page.locator('.hero__underline path').evaluate((el) => getComputedStyle(el).strokeDashoffset), { timeout: 5000 }).toMatch(/^0(px)?$/);
    await expect.poll(() => page.locator('.hero__cta').evaluate((el) => getComputedStyle(el).opacity)).toBe('1');
  });

  test('intro skips on key', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('.intro__name').first()).toBeVisible();
    await page.waitForTimeout(500);
    await page.keyboard.press('Space');
    await expect.poll(() => page.locator('.intro').evaluate(hidden), { timeout: 8000 }).toBe(true);
  });

  test('nointro never shows the intro', async ({ page }) => {
    await page.goto('/?nointro');
    for (let i = 0; i < 5; i++) {
      await expect(page.locator('.intro')).toBeHidden();
      await page.waitForTimeout(200);
    }
  });

  test.describe('reduced motion', () => {
    test.use({ reducedMotion: 'reduce' });

    test('shows the finished page without choreography', async ({ page }) => {
      await page.goto('/');
      await expect(page.locator('html')).toHaveClass(/no-intro/);
      await page.evaluate(() => document.fonts.ready);
      await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
      await page.waitForTimeout(300);
      const ops = await page.locator('.ice__content > *').evaluateAll((els) => els.map((el) => getComputedStyle(el).opacity));
      expect(ops.length).toBeGreaterThan(0);
      for (const o of ops) expect(o).toBe('1');
      const st = await page.locator('.statement__text, .statement__text *').evaluateAll((els) =>
        els.map((el) => { const s = getComputedStyle(el); return s.opacity === '1' && (s.transform === 'none' || new DOMMatrix(s.transform).m42 === 0); }));
      expect(st.every(Boolean)).toBe(true);
      await expect(page.locator('.pin-spacer')).toHaveCount(0);
      // the underline and the call to action are there at once, and nothing loops
      expect(await page.locator('.hero__underline path').evaluate((el) => getComputedStyle(el).strokeDashoffset)).toMatch(/^0(px)?$/);
      expect(await page.locator('.hero__cta').evaluate((el) => getComputedStyle(el).opacity)).toBe('1');
      await page.waitForTimeout(3000); // past the point where the cue's drip would have started
      expect(await page.locator('.hero__cue path').evaluate((el) => getComputedStyle(el).strokeDashoffset)).toMatch(/^0(px)?$/);
    });
  });

  test('story canvas draws', async ({ page }) => {
    await page.goto('/?nointro');
    await page.waitForFunction(() => document.querySelector('.practice')?.classList.contains('is-3d'));
    const top = await page.evaluate(() => {
      const el = document.querySelector('.pin-spacer:has(> .practice)') ?? document.querySelector('.practice')!;
      return el.getBoundingClientRect().top + scrollY;
    });
    // progress ~.3 of the pinned range (+=480%): the Idea stage, particles have landed
    await page.evaluate((y) => window.scrollTo(0, y + innerHeight * 4.8 * 0.3), top);
    await page.waitForTimeout(800);
    const painted = await page.locator('canvas.story').evaluate((cv) => {
      const c = cv as HTMLCanvasElement, g = c.getContext('2d')!;
      const d = g.getImageData(0, Math.floor(c.height * 0.4), c.width, Math.max(1, Math.floor(c.height * 0.2))).data;
      let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 0) n++;
      return n;
    });
    expect(painted).toBeGreaterThan(0);
  });
});
