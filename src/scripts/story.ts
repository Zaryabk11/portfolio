/* One booking problem, followed from what guests said, to a sketch, to working software.
   Drawn in screen space so it travels with you while the floor glides underneath. */
type Pt = [number, number];
type Outline = Pt[] & { over?: boolean };
interface StrokeOpts {
  fill?: string; text?: string; after?: string; font?: string; x?: number; y?: number;
  dim?: boolean; label?: string; pick?: boolean; button?: boolean;
}
interface Stroke extends StrokeOpts { c: Pt[]; r: Pt[] }
interface Particle { a: Pt; b: Pt; c: Pt; c1: Pt; c2: Pt; d: number; ph: number }
interface Quote { t: string; x: number; y: number }

export function makeStory(cv: HTMLCanvasElement): { layout(): void; draw(T: number, time: number): void } {
  const cx = cv.getContext('2d')!;
  let W = 0, H = 0, N = 0, P: Particle[] = [], quotes: Quote[] = [], lines: string[] = [], strokes: Stroke[] = [];
  let code: { x: number; y: number; font: string; lh: number } | null = null;
  const PINE = '#17201C', KLEIN = '#2433FF', LICHEN = '#D5D8CF';
  let qFont = '', pFont = '', pLine = 0, pY = 0;
  const QUOTES = ['“Double-booked again.”', '“I had to call just to move it.”', '“A no-show fee for being late?”',
    '“Where do I even change the time?”', '“The app only says confirmed.”', '“I gave up and rang them.”'];
  const PROBLEM = 'Guests can’t change a booking without calling the restaurant.';
  const CODE = ['async function changeTime(booking, slot) {', '  const held = await tables.hold(slot)', '  if (!held) return suggestNearby(slot)',
    '  await booking.update({ time: slot })', "  notify(booking.guest, 'Moved to ' + slot)", '}'];
  function sm(a: number, b: number, x: number): number { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }
  function cl(x: number): number { return Math.min(1, Math.max(0, x)); }
  function ease(u: number): number { return u < .5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2; }
  let seed = 7; function R(): number { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }

  function glyphs(draw: (g: CanvasRenderingContext2D) => void, step: number): Pt[] { // the pixels of some text, as points the particles can sit on
    const o = document.createElement('canvas'); o.width = Math.ceil(W); o.height = Math.ceil(H);
    const g = o.getContext('2d')!; g.fillStyle = '#000'; draw(g);
    const d = g.getImageData(0, 0, o.width, o.height).data, pts: Pt[] = [];
    for (let y = 0; y < o.height; y += step) for (let x = 0; x < o.width; x += step) if (d[(y * o.width + x) * 4 + 3] > 120) pts.push([x, y]);
    return pts;
  }
  function fit(list: Pt[], n: number): Pt[] { // exactly n points, ordered left to right so particles travel without tangling
    const out: Pt[] = [];
    for (let i = 0; i < n; i++) { const q = list.length >= n ? list[Math.floor(i * list.length / n)] : list[i % list.length];
      out.push([q[0] + (list.length < n ? (R() - .5) * 1.6 : 0), q[1]]); }
    return out.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  }
  function wrap(text: string, maxW: number): string[] {
    const ws = text.split(' '), out: string[] = []; let cur = '';
    ws.forEach((w) => { const t = cur ? cur + ' ' + w : w; if (cx.measureText(t).width > maxW && cur) { out.push(cur); cur = w; } else cur = t; });
    out.push(cur); return out;
  }
  // Sketch shapes: each has a clean outline and a hand-drawn one; the build step morphs one into the other.
  function rr(x: number, y: number, w: number, h: number, r: number): Outline {
    const pts: Outline = [];
    function seg(ax: number, ay: number, bx: number, by: number): void { const n = Math.max(2, Math.ceil(Math.hypot(bx - ax, by - ay) / 7)); for (let i = 0; i < n; i++) pts.push([ax + (bx - ax) * i / n, ay + (by - ay) * i / n]); }
    function arc(ox: number, oy: number, a0: number): void { for (let i = 0; i < 5; i++) { const a = a0 + i / 5 * Math.PI / 2; pts.push([ox + Math.cos(a) * r, oy + Math.sin(a) * r]); } }
    seg(x + r, y, x + w - r, y); arc(x + w - r, y + r, -Math.PI / 2); seg(x + w, y + r, x + w, y + h - r); arc(x + w - r, y + h - r, 0);
    seg(x + w - r, y + h, x + r, y + h); arc(x + r, y + h - r, Math.PI / 2); seg(x, y + h - r, x, y + r); arc(x + r, y + r, Math.PI);
    pts.push([x + r + 6, y - 1.5]); // a pen overshoots where it closes a shape
    pts.over = true; return pts;
  }
  function circ(ox: number, oy: number, r: number): Pt[] { const pts: Pt[] = []; for (let i = 0; i <= 22; i++) { const a = i / 20 * Math.PI * 2; pts.push([ox + Math.cos(a) * r, oy + Math.sin(a) * r]); } return pts; }
  function hline(x: number, y: number, len: number): Pt[] { const pts: Pt[] = []; for (let i = 0; i <= len; i += 5) pts.push([x + i, y]); return pts; }
  function shape(pts: Outline, o: StrokeOpts): Stroke {
    const p1 = R() * 6, p2 = R() * 6, a = o.text ? 0 : 2.2;
    const s: Stroke = Object.assign(o, {
      c: pts.over ? pts.slice(0, -1).concat([pts[0]]) : pts,
      r: pts.map((q, i): Pt => o.text ? [q[0], q[1] + 3.2 * Math.sin(i * .95 + p1)] // text is a scribbled wave in the sketch
        : [q[0] + a * Math.sin(i * .31 + p1), q[1] + a * Math.sin(i * .27 + p2)]),
    });
    strokes.push(s); return s;
  }

  function layout(): void {
    const r = cv.getBoundingClientRect(); W = r.width; H = r.height; if (!W || !H) return;
    const dpr = Math.min(2, devicePixelRatio || 1); cv.width = W * dpr; cv.height = H * dpr; cx.setTransform(dpr, 0, 0, dpr, 0, 0);
    seed = 7; const narrow = W < 560;
    // 1. What guests said
    const qf = narrow ? 13 : 16; qFont = 'italic 400 ' + qf + 'px Newsreader, serif'; cx.font = qFont;
    const spots: Pt[] = narrow ? [[.02, .05], [.4, .2], [0, .38], [.35, .55], [.04, .72], [.3, .9]] : [[0, .04], [.5, .14], [.06, .34], [.46, .48], [0, .68], [.42, .86]];
    quotes = QUOTES.map((q, i) => ({ t: q, x: Math.max(0, Math.min(spots[i][0] * W, W - cx.measureText(q).width - 4)), y: spots[i][1] * H + qf }));
    let A = glyphs((g) => { g.font = qFont; quotes.forEach((q) => { g.fillText(q.t, q.x, q.y); }); }, 2);
    // 2. The one problem underneath all of it
    const pf = Math.max(22, Math.min(54, W * (narrow ? .08 : .066))); pFont = '600 ' + pf + 'px "Bricolage Grotesque", sans-serif'; cx.font = pFont;
    lines = wrap(PROBLEM, W * .96); pLine = pf * 1.08; pY = H / 2 - lines.length * pLine / 2 + pf * .8;
    let B = glyphs((g) => { g.font = pFont; lines.forEach((l, i) => { g.fillText(l, 0, pY + i * pLine); }); }, 3);
    // 3. The screen that solves it
    strokes = [];
    const pw = Math.min(narrow ? W * .6 : 250, H * .94 / 1.9), ph = pw * 1.9, x0 = narrow ? (W - pw) / 2 : W * .02, y0 = (H - ph) / 2;
    const X = (f: number): number => x0 + f * pw, Y = (f: number): number => y0 + f * ph;
    const big = '600 ' + (pw * .085).toFixed(1) + 'px "Bricolage Grotesque", sans-serif', mid = '500 ' + (pw * .062).toFixed(1) + 'px "Bricolage Grotesque", sans-serif',
      small = '400 ' + (pw * .058).toFixed(1) + 'px Newsreader, serif', tiny = '500 ' + (pw * .05).toFixed(1) + 'px "Bricolage Grotesque", sans-serif';
    shape(rr(X(0), Y(0), pw, ph, pw * .12), { fill: '#E6E9E1' });
    shape(hline(X(.09), Y(.095), pw * .5), { text: 'Your booking', font: big, x: X(.09), y: Y(.1) });
    shape(rr(X(.07), Y(.145), pw * .86, ph * .25, pw * .05), { fill: '#F1F2EC' });
    shape(circ(X(.19), Y(.225), pw * .07), { fill: PINE });
    shape(hline(X(.31), Y(.2), pw * .46), { text: 'Lark, Fri 13 Dec', font: mid, x: X(.31), y: Y(.21) });
    shape(hline(X(.31), Y(.25), pw * .36), { text: '8:00 pm, 2 guests', after: '8:30 pm, 2 guests', font: small, x: X(.31), y: Y(.255) });
    shape(hline(X(.12), Y(.34), pw * .5), { text: 'Window table', font: small, x: X(.12), y: Y(.345) });
    shape(hline(X(.09), Y(.47), pw * .44), { text: 'Pick a new time', font: tiny, x: X(.09), y: Y(.475), dim: true });
    ['7:30', '8:30', '9:00'].forEach((t, i) => {
      shape(rr(X(.07 + i * .3), Y(.51), pw * .26, ph * .07, ph * .035), { fill: '#F1F2EC', label: t, font: tiny, pick: i === 1 });
    });
    shape(rr(X(.07), Y(.85), pw * .86, ph * .085, ph * .0425), { fill: KLEIN, label: 'Change time', font: mid, button: true });
    code = !narrow && W - (x0 + pw) > 300 ? { x: x0 + pw + 40, y: Y(.24), font: '400 12.5px ui-monospace, "SF Mono", Menlo, Consolas, monospace', lh: 22 } : null;
    let C: Pt[] = []; strokes.forEach((s) => { C = C.concat(s.r); });
    // Particles: one per glyph pixel of the problem sentence, and each knows where it sits in all three stages.
    N = Math.max(900, Math.min(2400, B.length));
    A = fit(A, N); B = fit(B, N); C = fit(C, N); P = [];
    for (let i = 0; i < N; i++) {
      const c1: Pt = [(A[i][0] + B[i][0]) / 2 + (R() - .5) * W * .3, (A[i][1] + B[i][1]) / 2 + (R() - .5) * H * .4],
        c2: Pt = [(B[i][0] + C[i][0]) / 2 + (R() - .5) * W * .3, (B[i][1] + C[i][1]) / 2 + (R() - .5) * H * .4];
      P.push({ a: A[i], b: B[i], c: C[i], c1, c2, d: R(), ph: R() * 6.28 });
    }
  }

  function qb(p: Pt, c: Pt, q: Pt, u: number): Pt { const v = 1 - u; return [v * v * p[0] + 2 * v * u * c[0] + u * u * q[0], v * v * p[1] + 2 * v * u * c[1] + u * u * q[1]]; }
  function path(pts: Pt[]): void { cx.beginPath(); cx.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) cx.lineTo(pts[i][0], pts[i][1]); }
  function particles(from: 'a' | 'b', ctrl: 'c1' | 'c2', to: 'b' | 'c', t0: number, color: string, alpha: number, T: number, time: number): void {
    if (alpha <= 0) return;
    cx.fillStyle = color; cx.globalAlpha = alpha;
    for (let i = 0; i < N; i++) {
      const p = P[i], u = ease(cl((T - t0 - p.d * .25) / .38)), q = qb(p[from], p[ctrl], p[to], u), w = 1.4 * (1 - u) * (u > 0 ? 1 : .6);
      cx.fillRect(q[0] + Math.sin(time * 1.4 + p.ph) * w * 2, q[1] + Math.cos(time * 1.1 + p.ph) * w * 2, 1.7, 1.7);
    }
    cx.globalAlpha = 1;
  }
  function sentence(alpha: number): void {
    if (alpha <= 0) return;
    cx.globalAlpha = alpha; cx.fillStyle = PINE; cx.font = pFont;
    lines.forEach((l, i) => { cx.fillText(l, 0, pY + i * pLine); }); cx.globalAlpha = 1;
  }

  function draw(T: number, time: number): void {
    if (!W) return;
    cx.clearRect(0, 0, W, H); cx.lineCap = cx.lineJoin = 'round'; cx.textBaseline = 'alphabetic';
    if (T < 2) {
      // Idea: quotes dissolve into dust, and the dust settles into the problem they share.
      const qa = 1 - sm(.12, .38, T);
      if (qa > 0) { cx.font = qFont; cx.fillStyle = PINE; cx.globalAlpha = .78 * qa; quotes.forEach((q) => { cx.fillText(q.t, q.x, q.y); }); cx.globalAlpha = 1; }
      particles('a', 'c1', 'b', .3, PINE, sm(.1, .3, T) * (1 - sm(.86, 1, T)), T, time);
      sentence(sm(.84, .98, T));
      return;
    }
    if (T < 4) {
      // Design: the sentence comes apart and the pen sketches the screen that answers it.
      sentence(1 - sm(2, 2.1, T));
      const dr = sm(2.4, 2.9, T);
      if (dr > 0) {
        let total = 0; strokes.forEach((s) => { total += s.r.length; });
        let left = dr * total; cx.strokeStyle = KLEIN; cx.lineWidth = 2;
        strokes.forEach((s) => { if (left <= 1) return; const n = Math.min(s.r.length, Math.ceil(left)); left -= n; path(s.r.slice(0, n)); cx.stroke(); });
      }
      particles('b', 'c2', 'c', 2.05, KLEIN, sm(2, 2.08, T) * (1 - sm(2.6, 2.9, T)), T, time);
      return;
    }
    // Build: the sketch firms up into the real screen while the code that runs it is written.
    const m = ease(sm(4, 4.4, T)), f = sm(4.28, 4.55, T), ta = sm(4.35, 4.6, T), done = sm(4.82, 4.94, T);
    strokes.forEach((s) => {
      const pts = s.c.map((q, i): Pt => [s.r[i][0] + (q[0] - s.r[i][0]) * m, s.r[i][1] + (q[1] - s.r[i][1]) * m]);
      if (s.fill && f > 0) {
        path(pts); cx.closePath(); cx.globalAlpha = f;
        cx.fillStyle = s.pick && done > 0 ? KLEIN : s.fill; cx.globalAlpha = s.pick ? f * (done > 0 ? 1 : 1) : f; cx.fill();
        if (s.pick && done < 1) { cx.globalAlpha = f * (1 - done); cx.fillStyle = s.fill; cx.fill(); }
        cx.globalAlpha = 1;
      }
      if (s.text) { if (ta < 1) { cx.globalAlpha = 1 - ta; cx.strokeStyle = KLEIN; cx.lineWidth = 2; path(pts); cx.stroke(); cx.globalAlpha = 1; } }
      else if (!s.button) { cx.globalAlpha = 1 - m * .75; cx.strokeStyle = m < .5 ? KLEIN : PINE; cx.lineWidth = 2 - m; path(pts); cx.stroke(); cx.globalAlpha = 1; }
      else if (m < 1) { cx.globalAlpha = 1 - m; cx.strokeStyle = KLEIN; cx.lineWidth = 2; path(pts); cx.stroke(); cx.globalAlpha = 1; }
      if (ta > 0 && (s.text || s.label)) {
        cx.globalAlpha = ta * (s.dim ? .6 : 1); cx.font = s.font!;
        cx.fillStyle = s.button || (s.pick && done > .5) ? LICHEN : PINE;
        if (s.text) cx.fillText(s.after && done > .5 ? s.after : s.text, s.x!, s.y!);
        else { const b = s.c, x1 = Math.min(...b.map((q) => q[0])), x2 = Math.max(...b.map((q) => q[0])),
          y1 = Math.min(...b.map((q) => q[1])), y2 = Math.max(...b.map((q) => q[1]));
          cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.fillText(s.label!, (x1 + x2) / 2, (y1 + y2) / 2 + 1); cx.textAlign = 'left'; cx.textBaseline = 'alphabetic'; }
        cx.globalAlpha = 1;
      }
    });
    if (done > 0) { // the guest taps Change time: the booking moves and says so
      const fr = strokes[0].c, px1 = fr[0][0] - strokes[0].c[0][0] + Math.min(...fr.map((q) => q[0])), pwid = Math.max(...fr.map((q) => q[0])) - px1,
        pyy = Math.min(...fr.map((q) => q[1])) + (Math.max(...fr.map((q) => q[1])) - Math.min(...fr.map((q) => q[1]))) * .69;
      cx.globalAlpha = done; cx.fillStyle = PINE; path(rr(px1 + pwid * .1, pyy - 8 * (1 - done), pwid * .8, pwid * .14, pwid * .07)); cx.fill();
      cx.fillStyle = LICHEN; cx.font = strokes[1].font!.replace(/[\d.]+px/, (pwid * .056).toFixed(1) + 'px'); cx.textAlign = 'center'; cx.textBaseline = 'middle';
      cx.fillText('✓  Moved to 8:30 pm', px1 + pwid / 2, pyy - 8 * (1 - done) + pwid * .07 + 1); cx.textAlign = 'left'; cx.textBaseline = 'alphabetic'; cx.globalAlpha = 1;
    }
    if (code) {
      const all = CODE.join('\n'), typed = Math.round(sm(4.06, 4.78, T) * all.length), shown = all.slice(0, typed).split('\n');
      cx.font = code.font; cx.fillStyle = PINE; cx.globalAlpha = .88;
      shown.forEach((l, i) => { cx.fillText(l, code!.x, code!.y + i * code!.lh); });
      cx.globalAlpha = 1;
      if (typed > 0 && typed < all.length) { const last = shown[shown.length - 1]; cx.fillStyle = KLEIN;
        cx.fillRect(code.x + cx.measureText(last).width + 2, code.y + (shown.length - 1) * code.lh - 11, 7, 14); }
    }
  }

  layout();
  return { layout, draw };
}
