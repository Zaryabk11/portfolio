# Portfolio in Astro: Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Rebuild the approved spike (`spike/index.html` + `api/contact.js`) as an Astro site. It should look and move exactly like the spike, with the content in editable files and the motion code in typed modules. It deploys to the same Cloudflare Worker.

**Architecture:**
- **Pages:** Astro builds static HTML into `dist/`. Each page section is an `.astro` component with no framework runtime. The work cards and case studies come from a content collection (one Markdown file per project).
- **Motion:** each behaviour (WebGL paint, cursor, intro, scroll choreography, ice, shelf, case overlay, contact sheet) is one TypeScript module under `src/scripts/`. They share a single `motion.ts` (GSAP, eases, Lenis) and are started from one entry script.
- **Server:** the existing Worker (`api/contact.js`) is kept unchanged except for a new assets directory. Cloudflare serves `dist/` and runs the Worker only for `/api/contact`.

**Why Astro, not React:** the page is static content with imperative GSAP choreography over the DOM. React would add hydration, refs and effect cleanup around code that only needs `querySelector`, and would ship a runtime for no gain. Astro ships zero JS except the modules above, and its content collections fit "add a real case study" later.

**Tech Stack:**
- Astro (current stable, static output) with TypeScript (strict)
- GSAP 3.13.0 (ScrollTrigger, SplitText, CustomEase) and Lenis 1.3.4, from npm instead of CDN
- Vitest for unit tests and @playwright/test for browser tests
- Wrangler 4.176.0 and Cloudflare Workers + KV, Turnstile, Resend

**Spec:** there is no separate design doc. The approved spike is the spec:
- `spike/index.html` is the reference for markup, copy, CSS and motion. Line numbers below refer to it as it stands on 2026-12-20.
- `api/contact.js` is the reference for the contact endpoint.
- `wrangler.jsonc` holds the deploy config.

The user's decisions (from the conversation) are recorded in Global Constraints.

## Global Constraints

- **Parity first.** Every visible string, colour, size, easing, duration and breakpoint is copied verbatim from `spike/index.html`. This plan changes structure, not design. A deliberate change is listed in its task.
- **Palette:**
  - `--paper: #D5D8CF`
  - `--pine: #17201C`
  - `--klein: #2433FF`
  - `--paper-rgb: 213 216 207`
  - `--pine-rgb: 23 32 28`
  - `--pine-2: #1F2A25`
  - The first CSS rule is `html, body { background: #17201C; }` (no white flash).
- **Fonts:** Bricolage Grotesque (opsz 12–96, wdth 75–100, wght 300–700) and Newsreader (opsz 6–72, wght 300–500, italic 300–400). Load them with the exact Google Fonts `<link>` and preconnects at spike lines 18–20.
- **Eases:** `CustomEase.create('arrive', '0.22,1,0.36,1')` and `CustomEase.create('open', '0.7,0,0.22,1')`.
- **Motion flags:**
  - `D = reduce ? 0 : 1` multiplies every duration.
  - `?nointro` in the URL skips the intro.
  - `prefers-reduced-motion: reduce` skips the intro, Lenis and all scroll choreography, and still shows the finished page.
- **Pre-paint script.** The inline script at spike lines 8–17 runs in `<head>` before first paint, unchanged. Use `<script is:inline>` so Astro does not bundle or defer it.
- **Breakpoint:** 860px (`@media (max-width: 860px)`, `innerWidth < 860`).
- **Backdrop-filter rule:** no `mix-blend-mode`, `mask` or `clip-path` on any ancestor of an element with `backdrop-filter`. Clip-path and mask go directly on `.ice__frost`.
- **Frost:**
  - `.ice__frost` and `.shard` use `backdrop-filter: blur(10px) saturate(1.15)` with a tint from `rgb(32 46 42 / .55)` to `rgb(var(--pine-rgb) / .78)`.
  - The room must stay visible through the ice.
- **Personal content** is only what the user actually does: Dota, books, the Spotify playlist. Do not invent hobbies or "recently played" data.
- **Privacy:**
  - No email address appears anywhere in `src/`, `public/` or `dist/`.
  - The contact inbox lives only in the `TO_EMAIL` Cloudflare secret.
  - Links: GitHub `https://github.com/Zaryabk11` and LinkedIn `https://www.linkedin.com/in/Zaryab-Hassan99`. Both use `target="_blank" rel="noopener"`.
  - "Write to me" is `<a href="#write" data-write data-cursor="Write">`.
- **Third-party content** (the Spotify iframe and OpenDota requests) loads only after the ice is broken. The Turnstile script loads only when the contact sheet opens.
- **Secrets:**
  - Never commit secrets. `.dev.vars` keeps Cloudflare's test values only.
  - Production secrets are `RESEND_API_KEY`, `TO_EMAIL` and `TURNSTILE_SECRET`, already set on the Worker. The user enters secrets themselves with `npx wrangler secret put NAME`.
- **Turnstile:**
  - Site key: `0x4AAAAAAG4JChyLe3FyYamZ`.
  - On `localhost` or `127.0.0.1` use the test key `1x00000000000000000000AA`.
- **Dependencies:**
  - Allowed: `astro`, `@astrojs/check`, `typescript`, `gsap@3.13.0`, `lenis@1.3.4`, `vitest`, `@playwright/test`, `wrangler@4.176.0`.
  - Pin exact versions in `package.json`. Add nothing else.
- **Browsers for tests:** Playwright uses the installed Edge: `channel: 'msedge'` with launch args `['--use-angle=swiftshader', '--enable-unsafe-swiftshader']`, so WebGL renders headless. No browser download.
- **Commits** end with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

## Review Focus

These are failure modes the spike implies but never exercised. Each one has a test in the task that owns it.

1. **The Turnstile script is blocked** (ad blockers, privacy extensions). Today the form says "Still checking that you're human" forever.
   - Expected: if the script fails to load, the status says `The human check couldn't load. Turn off content blockers for this page, or find me on LinkedIn.`
   - Owned by Task 8.
2. **WebGL is unavailable** (old GPU, blocked context).
   - Expected: the page still renders fully, with no uncaught error.
   - Cards fall back to a flat `--pine-2` cover, and the hero shows on the plain pine background.
   - Owned by Task 5.
3. **The window resizes after the ice is partly broken** (phone rotation).
   - Expected: blocks are not rebuilt, the broken count is kept, and the room can still be opened.
   - Owned by Task 7.
4. **The contact form is submitted twice quickly.**
   - Expected: exactly one `POST /api/contact`. The button is disabled while sending.
   - Owned by Task 8.
5. **Reduced motion.**
   - Expected: no intro overlay, and all content is visible at full opacity without scrolling choreography.
   - The ice still breaks (instantly), the book still pulls out, and the sheets still open and close.
   - Owned by Tasks 6–8.

---

## File Structure

```
astro.config.mjs            static output, no integrations
package.json                scripts: dev, build, preview, test, test:e2e, deploy
tsconfig.json               extends astro/tsconfigs/strict
vitest.config.ts            unit tests in tests/unit
playwright.config.ts        e2e in tests/e2e against wrangler dev on :8787
wrangler.jsonc              assets.directory → ./dist (only change)
api/contact.js              unchanged Worker
public/covers/*.jpg         moved from spike/covers
src/
  content.config.ts         projects collection schema
  content/projects/*.md     atlas, kiln, tidewater, margin (samples)
  data/site.ts              links, playlist, dota id, books
  layouts/Base.astro        <head>, pre-paint script, fonts, global CSS, entry script
  pages/index.astro         composes the sections
  components/               Intro, Hero, About, Practice, Work, CaseOverlay, Footer, Den, WriteSheet, Chrome (gl canvas, dim, cursor)
  styles/                   base.css, intro-hero.css, sheets.css, work.css, case.css, footer.css, write.css, mobile.css
  scripts/
    main.ts                 entry: starts every module in order
    motion.ts               flags, gsap registration, eases, lenis
    gl.ts                   painter, page canvas loop, card covers
    cursor.ts  handoff.ts  intro.ts  scroll.ts  story.ts
    ice.ts  den.ts  shelf.ts  case.ts  write.ts
  lib/
    ice-geometry.ts         pure Voronoi and polygon helpers
    dota.ts                 pure rank and form formatting
    contact-messages.ts     error code → message map
tests/unit/                 contact.test.ts, ice-geometry.test.ts, dota.test.ts, content.test.ts
tests/e2e/                  page.spec.ts, ice.spec.ts, shelf.spec.ts, write.spec.ts, case.spec.ts
```

**CSS** is global (imported once in `Base.astro`), not Astro-scoped. Reason: JS-created elements (shards, the case clone, Turnstile) never get Astro's scope attributes. Split the spike's `<style>` (lines 21–335) by these line ranges:

| File | Spike lines | Contents |
|---|---|---|
| `base.css` | 21–55 | tokens, reset, gl |
| `intro-hero.css` | 56–89 | cursor, intro, hero |
| `sheets.css` | 90–153 | sheets, statement, handoff, practice |
| `work.css` | 154–182 | work |
| `case.css` | 183–200 | case |
| `footer.css` | 201–296 | footer, ice, den, shelf |
| `write.css` | 297–320 | the contact sheet |
| `mobile.css` | 321–335 | the 860px block, imported last |

Line 174's `@media (hover: none)` rule stays inside `work.css`.

---

### Task 1: Scaffold Astro and the toolchain, keep the Worker, prove the build serves

**Files:**
- Create: `astro.config.mjs`, `tsconfig.json`, `vitest.config.ts`, `playwright.config.ts`, `src/pages/index.astro` (temporary one-line page), `tests/e2e/page.spec.ts`
- Modify: `package.json`, `wrangler.jsonc` (`assets.directory`), `.gitignore`
- Move: `spike/covers/*` → `public/covers/` (keep `spike/index.html` as the reference until Task 9)

**Interfaces:**
- Produces:
  - `npm run build` → `dist/`
  - `npm run preview` = `astro build && wrangler dev` on `http://localhost:8787`
  - `npm test` = `vitest run`
  - `npm run test:e2e` = `playwright test`
  - `npm run deploy` = `astro build && wrangler deploy`

- [ ] **Step 1:** In `c:\Portfolio`, run `git init` and make a first commit of the current state (spike, Worker, config). Check `git status` first: `.dev.vars`, `node_modules/` and `.wrangler/` must not be listed.
- [ ] **Step 2:** Install the dependencies from Global Constraints with exact versions (`npm i -E`). Set `astro.config.mjs` to `output: 'static'`. Add `dist/`, `test-results/` and `playwright-report/` to `.gitignore`.
- [ ] **Step 3:** Set up `playwright.config.ts`:
  - `webServer: { command: 'npm run preview', url: 'http://localhost:8787', reuseExistingServer: true, timeout: 120000 }`
  - projects `desktop` (1440×900) and `mobile` (390×844), both with the msedge channel and swiftshader args
- [ ] **Step 4: Write the failing test** `tests/e2e/page.spec.ts` › `serves the built page`:
  ```ts
  const res = await page.goto('/?nointro');
  expect(res!.status()).toBe(200);
  expect((await page.request.get('/covers/felice.jpg')).status()).toBe(200);
  expect((await page.request.post('/api/contact', { data: {} })).status()).toBe(403); // origin check, proves the Worker runs
  ```
- [ ] **Step 5:** Run `npx playwright test page.spec.ts`. Expected: FAIL, because `wrangler.jsonc` still points at `./spike`, which has no built page.
- [ ] **Step 6:** Change `"assets": { "directory": "./dist" }` in `wrangler.jsonc`. Update the first comment line in `api/contact.js` from `./spike` to `./dist`.
- [ ] **Step 7:** Run `npx playwright test page.spec.ts`. Expected: PASS on both projects.
- [ ] **Step 8:** Commit: `chore: scaffold Astro, serve dist from the contact Worker`.

### Task 2: Pin the contact Worker's behaviour with unit tests

The Worker is not rewritten. These tests lock in its behaviour so the move cannot break it.

**Files:**
- Create: `tests/unit/contact.test.ts`
- Modify: none, unless a test exposes a bug (then fix it in `api/contact.js` and say so in the commit)

**Interfaces:**
- Consumes: `import worker from '../../api/contact.js'`, then `worker.fetch(req: Request, env): Promise<Response>`.
- The `env` fixture is:
  - `{ TURNSTILE_SECRET: 's', TO_EMAIL: 'owner@test.invalid', RESEND_API_KEY: 'k', TURNSTILE_HOSTNAMES: 'site.test', DAILY_LIMIT: '20', HOURLY_PER_SENDER: '2', LIMITS: fakeKV() }`
  - `fakeKV()` is a `Map` behind `get(key)` and `put(key, value, opts)`.
- Stub `fetch` with `vi.stubGlobal`. Siteverify returns `{ success: true, hostname: 'site.test', action: 'contact' }` unless a test overrides it, and Resend returns `200 {}`.
- Requests go to `https://site.test/api/contact` with `origin: https://site.test`, a `cf-connecting-ip` header, and body `{ email: 'a@b.co', subject: 'Hi', message: 'Hello there', website: '', elapsed: 5000, token: 't' }`.

- [ ] **Step 1: Write the tests.** One `it` per row, each asserting status and JSON `error`:

  | Case | Expected |
  |---|---|
  | path `/x` | 404 |
  | GET | 405 `method` |
  | missing origin | 403 `origin` |
  | foreign origin | 403 `origin` |
  | non-JSON body | 400 `invalid` |
  | `website: 'x'` | 200 `{ ok: true }` and Resend **not** called |
  | `elapsed: 1000` | 200 `{ ok: true }` and Resend not called |
  | `email: 'nope'` | 400 `invalid` |
  | subject of 151 chars | 400 `invalid` |
  | message `'a'` | 400 `invalid` |
  | siteverify `success: false` | 403 `captcha` |
  | hostname `evil.test` | 403 `captcha` |
  | action `other` | 403 `captcha` |
  | action `other` with `metadata.result_with_testing_key: true` | passes the captcha stage |
  | third send from the same IP in the hour | 429 `slow` |
  | KV `day:<date>` preset to `'20'` | 429 `limit` |
  | Resend 500 | 502 `send` |
  | happy path | 200 `{ ok: true }` |

  Also assert the happy-path Resend call body:
  - `from: 'Portfolio contact <onboarding@resend.dev>'`
  - `to: ['owner@test.invalid']`
  - `reply_to: 'a@b.co'`
  - `subject: 'Portfolio: Hi'`
  - a subject sent as `'Hi\r\nBcc: x'` arrives as `'Portfolio: Hi Bcc: x'` (newlines stripped)
  - no response body contains `owner@test.invalid`

- [ ] **Step 2:** Run `npx vitest run tests/unit/contact.test.ts`. Expected: PASS. These are characterization tests. If a row fails, read the Worker before changing either side; the Worker is the spec except for real bugs.
- [ ] **Step 3:** Commit: `test: pin contact Worker behaviour`.

### Task 3: Content files for projects and the room

**Files:**
- Create:
  - `src/content.config.ts`
  - `src/content/projects/{atlas,kiln,tidewater,margin}.md`
  - `src/data/site.ts`
  - `tests/unit/content.test.ts`

**Interfaces:**
- Produces the `projects` collection (glob loader over `src/content/projects/*.md`):
  - schema `{ title: string, desc: string, role: string, stack: string, year: number, seed: number, theme: 0 | 1, order: number, sample: boolean }`
  - the body is the case-study prose
- Produces `src/data/site.ts`:
  ```ts
  export const links: { github: string; linkedin: string };
  export const playlist: { title: string; embed: string };
  export const dota: { id: string; rank: string; persona: string; profile: string };
  export interface Book { title: string; author: string | null; note: 'Reading it now.' | 'Read.'; cover: string | null; height: number; bg?: string; fg?: string; outline?: boolean; reading?: boolean }
  export const books: Book[];
  export const shelfCaption: string;
  ```

- [ ] **Step 1:** Write the failing test `content.test.ts`:
  - every `books[i].cover` that is not null exists under `public/covers/`
  - `books.map(b => b.title)` equals `['Letters to Felice', 'The Art of Psychology', 'To Kill a Mockingbird', 'The Richest Man in Babylon', 'The Subtle Art of Not Giving a F*ck']`
  - exactly one book has `reading: true`
  - `JSON.stringify(await import('../../src/data/site.ts'))` has no match for `/@[a-z0-9-]+\.[a-z]/i`
- [ ] **Step 2:** Run it. Expected: FAIL, module not found.
- [ ] **Step 3:** Fill `site.ts` from spike lines 467–514:
  - spine heights, colours and `data-book` text
  - `dota.id` `'1145934966'`, rank `'Legend III'`, persona `'Radhan'`
  - the playlist embed URL
  - The Art of Psychology: `author: null`, `cover: null`, `bg: '#3B4A42'`
- [ ] **Step 4:** Write the four project files from the card `data-*` attributes at spike lines 436–460. Set `sample: true`, and use the two sample paragraphs at spike lines 545–548 as each body.
- [ ] **Step 5:** Run `npx vitest run tests/unit/content.test.ts` and `npx astro check`. Expected: PASS, with 0 errors.
- [ ] **Step 6:** Commit: `feat: content collection for projects, data file for the room`.

### Task 4: Static markup and CSS, every section, no scripts yet

**Files:**
- Create:
  - `src/layouts/Base.astro`
  - `src/components/{Chrome,Intro,Hero,About,Practice,Work,CaseOverlay,Footer,Den,WriteSheet}.astro`
  - all `src/styles/*.css` per the File Structure table
- Modify: `src/pages/index.astro`, `tests/e2e/page.spec.ts`

**Interfaces:**
- Consumes: `getCollection('projects')` sorted by `order`, and everything from `src/data/site.ts`.
- **Produces:** the DOM contract the scripts query. Class names, `data-*` attributes, `inert`, `hidden`, `aria-*` and `tabindex` are exactly as in spike lines 340–553.
  - `Work.astro` renders each card's `data-title/desc/role/stack/year/seed/theme` from frontmatter.
  - `CaseOverlay.astro` additionally renders `<template data-case="{slug}">` holding the rendered Markdown body for each project. Task 8 reads it.
  - `Den.astro` builds each spine's `style`, `data-cover` and `data-book` (`"{title}, {author}. {note}"`, or `"{title}. {note}"` when `author` is null) from `books`.

- [ ] **Step 1: Write the failing tests** in `page.spec.ts`, all on `/?nointro` with JavaScript disabled (`test.use({ javaScriptEnabled: false })` in a `describe`):
  - `h1` text includes `I design products,` and `then I build them.`
  - `.card` count is 4
  - `.spine` count is 5
  - `.den` has the `inert` attribute
  - `.den__player` has `data-src` and **no** `src`
  - `a[href="https://github.com/Zaryabk11"]` and `a[href="https://www.linkedin.com/in/Zaryab-Hassan99"]` each appear twice
  - `a[href^="mailto:"]` count is 0
  - `.write__form` has `data-sitekey="0x4AAAAAAG4JChyLe3FyYamZ"`
  - `await page.content()` has no match for `/[a-z0-9._-]+@[a-z0-9-]+\.[a-z]{2,}/i`
  - with JS on, at both viewports, `document.documentElement.scrollWidth <= innerWidth`
- [ ] **Step 2:** Run `npx playwright test page.spec.ts`. Expected: FAIL.
- [ ] **Step 3:** Build `Base.astro`:
  - the `<head>` from spike lines 4–20, with the pre-paint script as `is:inline`
  - global CSS imports
  - `<slot/>`
  - `<script>import '../scripts/main.ts'</script>` (create `main.ts` empty for now)
- [ ] **Step 4:** Port the markup into the components, and the CSS into the style files by the line-range table. Change only `covers/` → `/covers/` in URLs.
- [ ] **Step 5:** Run `npx playwright test page.spec.ts`. Expected: PASS.
- [ ] **Step 6:** Screenshot `/?nointro` at both viewports, with JS off, next to the spike served the same way (`npx wrangler dev` on the last commit, or open `spike/index.html?nointro` with JS off). Compare by eye. Layout, type and colour must match; motion-driven states will differ until Tasks 5–8.
- [ ] **Step 7:** Commit: `feat: static Astro markup and CSS ported from the spike`.

### Task 5: Motion core, WebGL paint, cursor, handoff slider

**Files:**
- Create: `src/scripts/{motion,gl,cursor,handoff}.ts`, `tests/e2e/page.spec.ts` (new cases)
- Modify: `src/scripts/main.ts`

**Interfaces:**
- Produces `motion.ts`:
  ```ts
  export const root: HTMLElement;
  export const reduce: boolean;
  export const D: 0 | 1;
  export const anim: boolean;      // !reduce
  export const lenis: Lenis | null; // created only when !reduce; wired to ScrollTrigger.update and gsap.ticker with lagSmoothing(0), as at spike lines 943–948
  export function stopScroll(): void;
  export function startScroll(): void; // both no-ops when lenis is null
  export { gsap, ScrollTrigger, SplitText };
  ```
  It registers the plugins and both eases on import.
- Produces `gl.ts`:
  ```ts
  export const canvas: HTMLCanvasElement;
  export const paint: { prog: number };
  export function initGL(): boolean;    // false when WebGL is unavailable
  export function paintCovers(): void;
  ```
  The body is the spike's painter at lines 564–684: `FS`, `makePainter(cv, keep)`, resize, the frame loop and the IntersectionObserver.
- Produces `cursor.ts`: `export function initCursor(): void` (spike 686–707, runs only when `root.classList.contains('has-cursor')`).
- Produces `handoff.ts`: `export function initHandoff(): { setSplit(v: number): void; userMoved(): boolean }` (spike 709–714).
- `main.ts` calls, in order: `initGL()`, `paintCovers()`, `initCursor()`, then `initHandoff()`. It holds the handoff handle for Task 6.

- [ ] **Step 1: Write the failing tests:**
  - **`no WebGL, no crash`:** with `page.addInitScript(() => { const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (t, ...a) { return /webgl/.test(t) ? null : g.call(this, t, ...a); }; })`, collect `pageerror` and console errors on `/?nointro`. Expect an empty list, `.hero__title` visible, and every `.card__cover--base` either has no `src` or a computed background of `rgb(31, 42, 37)`.
  - **`covers painted`:** with normal WebGL, every `.card__cover--base` has a `src` starting with `data:image/jpeg`.
  - **`handoff drag`:** `page.fill('.handoff input', '20')`, then `.handoff`'s `--split` style property is `20%`.
- [ ] **Step 2:** Run them. Expected: FAIL.
- [ ] **Step 3:** Implement the modules by porting the spike's code with types. In `gl.ts`, wrap context creation so a null context returns `false`. In `work.css`, give `.card__media` `background: var(--pine-2)` so a missing cover shows flat pine-2. (This is new; the spike had no fallback.)
- [ ] **Step 4:** Run `npx playwright test page.spec.ts`. Expected: PASS.
- [ ] **Step 5:** Commit: `feat: motion core, WebGL paint field, cursor, handoff slider`.

### Task 6: Intro and scroll choreography, including the floor story

**Files:**
- Create: `src/scripts/{intro,scroll,story}.ts`
- Modify: `src/scripts/main.ts`, `tests/e2e/page.spec.ts`

**Interfaces:**
- Consumes: `motion.ts`, `gl.ts` (`paint`, `canvas`), and the `initHandoff()` handle.
- Produces:
  - `intro.ts`: `export function runIntro(heroLines: Element[]): void`. Both branches (no-intro, and the full timeline with skip on click or keydown) come from spike lines 953–991.
  - `story.ts`: `export function makeStory(cv: HTMLCanvasElement): { layout(): void; draw(T: number, time: number): void }`, from spike lines 1015–1195.
  - `scroll.ts`: `export function initScroll(handoff): void`. It covers transitions 1–3, the statement reveal, the floor tilt with `layoutFloor`, `travelAt` and `renderFloor`, the drift loop, and the card stack (spike 994–1261).
- `main.ts`: `document.fonts.ready.then(() => { const lines = SplitText.create('.hero__title .line', { type: 'lines', mask: 'lines' }).lines; runIntro(lines); if (!reduce) initScroll(handoff); })`.

- [ ] **Step 1: Write the failing tests:**
  - **`intro plays and hides`:** on `/`, `.intro__name` becomes visible. Within 6s, `.intro` has computed `display: none` and `.hero__title .line` has a transform of `none` or a matrix with ty 0.
  - **`intro skips on key`:** on `/`, press `Space` at 500ms, and `.intro` is hidden within 2s.
  - **`nointro`:** on `/?nointro`, `.intro` is never visible.
  - **`reduced motion`:** with `test.use({ reducedMotion: 'reduce' })` on `/`:
    - `html` has `no-intro`
    - scroll to the bottom, then `.ice__content > *` are opacity 1
    - `.statement__text` is fully visible
    - no `pin-spacer` elements exist
  - **`story canvas draws`:** scroll `.practice` into its pinned range, and `canvas.story` has non-transparent pixels (`getImageData` on a sample row).
- [ ] **Step 2:** Run them. Expected: FAIL.
- [ ] **Step 3:** Port the three modules. Replace the spike's `if (!hasGsap)` fallback with nothing, because GSAP is bundled now.
- [ ] **Step 4:** Run `npx playwright test page.spec.ts`. Expected: PASS on both projects.
- [ ] **Step 5:** Record a scroll-through of the spike and the build at 1440×900 with Playwright `video: 'on'`, scrolling in 10 equal steps. Compare the frames at each step side by side. Pinning points, tilt and story stages must line up within one step.
- [ ] **Step 6:** Commit: `feat: intro and scroll choreography`.

### Task 7: The ice footer, the room, the shelf

**Files:**
- Create:
  - `src/lib/ice-geometry.ts`, `src/lib/dota.ts`
  - `src/scripts/{ice,den,shelf}.ts`
  - `tests/unit/ice-geometry.test.ts`, `tests/unit/dota.test.ts`
  - `tests/e2e/ice.spec.ts`, `tests/e2e/shelf.spec.ts`
- Modify: `src/scripts/main.ts`

**Interfaces:**
- Produces `ice-geometry.ts` (pure; lifted from spike lines 722–757):
  ```ts
  export type Pt = [number, number];
  export function clipHalf(poly: Pt[], a: Pt, b: Pt): Pt[];
  export function voronoiCells(seeds: Pt[], W: number, H: number): Pt[][];
  export function seedGrid(W: number, H: number, rand: () => number): Pt[]; // 5×3 when W > 700, else 3×4
  export function inside(poly: Pt[], x: number, y: number): boolean;
  export function pathD(poly: Pt[]): string;
  ```
- Produces `dota.ts`:
  ```ts
  export function rankName(tier: number): string; // 53 → 'Legend III', 80 → 'Immortal'
  export function form(matches: { player_slot: number; radiant_win: boolean }[]): { wins: boolean[]; label: string } | null;
  ```
- Produces `shelf.ts`: `export function initShelf(): { putBack(instant?: boolean): void }` (spike 837–869).
- Produces `den.ts`: `export function loadDen(): void`. It is idempotent and uses `rankName` and `form` (spike 817–836).
- Produces `ice.ts`: `export function initIce(opts: { onOpen(): void; onFreeze(): void }): void` (spike 717–815). `reveal()` calls `opts.onOpen()`. `freeze()` calls `opts.onFreeze()` first.
- `main.ts`: `const shelf = initShelf(); initIce({ onOpen: loadDen, onFreeze: () => shelf.putBack(true) });`

- [ ] **Step 1: Write the failing unit tests:**
  - `voronoiCells` over `seedGrid(1000, 600, seeded rand)` returns 15 polygons. The sum of their shoelace areas is within 1% of `1004 × 604`, and every seed is `inside` its own cell and in no other.
  - `seedGrid(500, 600)` has length 12.
  - `pathD([[0,0],[1,0],[1,1]])` is `'M0.0 0.0 L1.0 0.0 L1.0 1.0 Z'`.
  - `rankName(53)` is `'Legend III'`, `rankName(80)` is `'Immortal'`, and `rankName(11)` is `'Herald I'`.
  - `form([])` is `null`.
  - `form` of 3 matches with 2 wins gives `label` `'Won 2 of the last 3'`.
  - `form` truncates to 10 matches.
- [ ] **Step 2:** Run `npx vitest run tests/unit`. Expected: FAIL.
- [ ] **Step 3:** Implement the two lib files by moving the spike's functions with types.
- [ ] **Step 4:** Run `npx vitest run tests/unit`. Expected: PASS.
- [ ] **Step 5: Write the failing e2e tests.** All are on `/?nointro`, scrolled to the bottom, with `page.route('https://api.opendota.com/**', r => r.fulfill({ json: … }))` fixtures. Click the ice at block centres computed in the page.
  - **`ice.spec › three taps open the room`:** after 3 taps:
    - `.ice` has `is-open`
    - `.den` is not `inert`
    - `.den__player` `src` contains `open.spotify.com/embed/playlist/1dnaitU5H8EzK7V2vPyXnt`
    - `.dota__rank` is `Legend III`
  - **`ice.spec › nothing third-party before breaking`:** record requests from page load until just before the first tap. None go to `open.spotify.com` or `api.opendota.com`.
  - **`ice.spec › resize after one tap keeps state`:** tap once, set the viewport to 1000×900, then tap twice. The room opens. (This is Review Focus 3.)
  - **`ice.spec › freeze it over`:** after opening, click `.den__freeze`:
    - `.ice` loses `is-open`, `.den` is `inert`, and `.shard` count is 0
    - focus is on `.ice__break`
  - **`ice.spec › keyboard break`:** `focus('.ice__break')`, press `Enter`, and the room opens.
  - **`ice.spec › reduced motion`:** the same three taps open the room, with no `.shard` left after 100ms.
  - **`ice.spec › room visible through frost`:** before any tap, at both viewports:
    - `.den__books` and `.den__dota` bounding boxes intersect the ice box
    - `.ice__frost`'s computed `backdrop-filter` contains `blur(10px)`
  - **`shelf.spec › pull and put back`:** after opening the room, click the first spine:
    - `.book` is visible with a background image ending in `/covers/felice.jpg`
    - `.shelf` has `is-out`
    - press `Escape`: `.book` is hidden and focus is back on the first spine
    - click spine 2 (no cover): `.book` shows the typographic cover text `The Art of Psychology`
    - click the cover: it goes back
- [ ] **Step 6:** Run them. Expected: FAIL.
- [ ] **Step 7:** Port `ice.ts`, `den.ts` and `shelf.ts` onto the lib functions and wire `main.ts`.
- [ ] **Step 8:** Run `npx playwright test ice.spec.ts shelf.spec.ts` and `npx vitest run`. Expected: PASS on both projects.
- [ ] **Step 9:** Commit: `feat: ice footer, room and shelf`.

### Task 8: Case-study overlay and the contact sheet

**Files:**
- Create:
  - `src/scripts/{case,write}.ts`, `src/lib/contact-messages.ts`
  - `tests/e2e/case.spec.ts`, `tests/e2e/write.spec.ts`
- Modify: `src/scripts/main.ts`, `src/components/WriteSheet.astro` only if markup must change (it should not)

**Interfaces:**
- Produces `case.ts`: `export function initCase(): void` (spike 1263–1311). One change from the spike: the body comes from `document.querySelector('template[data-case="' + slug + '"]')`, cloned into `.case__body`, instead of the fixed sample paragraphs. Each card carries `data-slug`.
- Produces `contact-messages.ts`:
  ```ts
  export const MSG: Record<'invalid' | 'captcha' | 'limit' | 'slow' | 'send' | 'pending' | 'blocked', string>;
  ```
  Copy the text verbatim from spike lines 908–914. `pending` is `Still checking that you’re human. Send again in a moment.`, and `blocked` is the Review Focus 1 sentence.
- Produces `write.ts`: `export function initWrite(): void` (spike 872–933). Two changes:
  - (a) the injected Turnstile `<script>` gets an `onerror` that sets the status to `MSG.blocked` and marks the check as failed, so later submits show `MSG.blocked` again
  - (b) submit returns early while `send.disabled` is true
- `main.ts` calls `initCase()` and `initWrite()`.

- [ ] **Step 1: Write the failing tests.** For the sends, stub `/api/contact` with `page.route` and count the calls.
  - **`case.spec › open and close`:** click the first card:
    - `.case` has `is-open` and `#case-title` is `Atlas`
    - `.case__body` contains the first sample paragraph's text
    - focus is on `.case__close`
    - press `Escape`: `.case` loses `is-open` and focus is back on the card
  - **`case.spec › keyboard open`:** focus the card and press `Enter`; the overlay opens.
  - **`write.spec › open, fill, send`:**
    - click `.ice__links [data-write]`, and the dialog is open
    - wait for `[name="cf-turnstile-response"]` to have a value (the localhost test key)
    - fill the fields and wait 3.1s
    - submit with the route answering `{ ok: true }`: the request body has `email`, `subject`, `message`, `website: ''`, `elapsed >= 3000` and a non-empty `token`, and `.write__done` shows `I’ll reply to someone@example.com.`
  - **`write.spec › each error code shows its message`:** for each of `invalid`, `captcha`, `limit`, `slow` and `send`, the route answers `{ ok: false, error: code }` and `.write__status` equals `MSG[code]`.
  - **`write.spec › double submit sends once`:** the route delays its `{ ok: true }` by 1s, and `form.requestSubmit()` is called twice in one `evaluate`. Expect exactly 1 call. (Review Focus 4.)
  - **`write.spec › blocked Turnstile`:** `page.route('https://challenges.cloudflare.com/**', r => r.abort())`, open, fill and submit. `.write__status` is `MSG.blocked`, and no `/api/contact` call is made. (Review Focus 1.)
  - **`write.spec › Esc and backdrop close it`:**
    - Esc closes it and the ice state is unchanged
    - reopening and clicking at (5, 5) closes it
  - **`write.spec › reduced motion`:** the sheet opens and closes, both instantly.
- [ ] **Step 2:** Run them. Expected: FAIL.
- [ ] **Step 3:** Implement `case.ts`, `contact-messages.ts` and `write.ts`. Add `data-slug` in `Work.astro`.
- [ ] **Step 4:** Run `npx playwright test`. Expected: the whole e2e suite passes on both projects. Then run `npx vitest run`: all pass.
- [ ] **Step 5:** Commit: `feat: case-study overlay and contact sheet`.

### Task 9: Parity sign-off, retire the spike, deploy

**Files:**
- Delete: `spike/` (only after the user confirms the side-by-side review)
- Modify: `package.json` (`deploy` script), the memory note `contact-backend-deployed.md` (assets now come from `dist/`)

- [ ] **Step 1:** Run `npm run build`, then `grep -rEo "[a-z0-9._-]+@[a-z0-9-]+\.[a-z]{2,}" dist/` (Windows: `Select-String`). Expected: no output. If anything prints, stop; never ship it.
- [ ] **Step 2:** Run `npx astro check`, `npx vitest run` and `npx playwright test`. Expected: 0 errors, and all tests pass.
- [ ] **Step 3:** Show the user a side-by-side of the spike and the build at 1440×900 and 390×844: the hero after the intro, the statement, the floor at each story stage, the work stack, the footer frozen, and the room open with a book out. Wait for their approval. Note any difference they flag as a fix before continuing.
- [ ] **Step 4:** After approval, `git rm -r spike` and commit: `chore: retire the spike now the Astro build matches it`.
- [ ] **Step 5:** **Ask the user before deploying** (it replaces the live site). Then run `npm run deploy` and check the live URL:
  - `curl -s -o /dev/null -w "%{http_code}" https://zaryab-portfolio.zaryab-hassan.workers.dev/` returns `200`
  - `/covers/felice.jpg` returns `200`
  - a POST with a foreign origin returns `{"ok":false,"error":"origin"}`
- [ ] **Step 6:** Ask the user to send one real message from the live page and confirm it arrives. This is the only end-to-end check of Turnstile, Resend and the secrets together.
- [ ] **Step 7:** Commit any config or memory updates: `chore: deploy the Astro build`.

---

## Left to the builder

- Internal names inside modules, and how the spike's long functions are split into helpers, as long as each module's exported interface is the one above.
- Whether `story.ts` keeps the spike's `var`-style closures or becomes a small class. Behaviour and output must not change.
- The test fixtures' exact OpenDota JSON, kept to the fields the code reads (`rank_tier`, `profile.personaname`, `player_slot`, `radiant_win`).

## Out of scope (later, separately)

- Buying `zaryabhassan.dev`, the Worker route, adding the domain to `TURNSTILE_HOSTNAMES` and the Turnstile widget, and verifying the domain in Resend so mail stops coming from `onboarding@resend.dev`.
- Real case studies (replacing the four samples), and the cover and author for "The Art of Psychology".
- Per-project pages (`/work/[slug]`). The overlay stays the only case-study view for now.
