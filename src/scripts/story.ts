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
  }

  function draw(T: number, time: number): void {
  }

  layout();
  return { layout, draw };
}
