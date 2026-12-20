export type Pt = [number, number];

/** Keep the part of poly nearer to seed a than to seed b. */
export function clipHalf(poly: Pt[], a: Pt, b: Pt): Pt[] {
  const out: Pt[] = [], nx = b[0] - a[0], ny = b[1] - a[1], mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
  const side = (q: Pt): number => (q[0] - mx) * nx + (q[1] - my) * ny;
  for (let i = 0; i < poly.length; i++) {
    const p = poly[i], q = poly[(i + 1) % poly.length], sp = side(p), sq = side(q);
    if (sp <= 0) out.push(p);
    if (sp * sq < 0) { const t = sp / (sp - sq); out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); }
  }
  return out;
}

/** Voronoi blocks: every point belongs to its nearest seed. */
export function voronoiCells(seeds: Pt[], W: number, H: number): Pt[][] {
  return seeds.map((sd, i) => {
    let poly: Pt[] = [[-2, -2], [W + 2, -2], [W + 2, H + 2], [-2, H + 2]];
    seeds.forEach((o, j) => { if (j !== i) poly = clipHalf(poly, sd, o); });
    return poly;
  });
}

/** One jittered seed per grid cell: 5×3 on wide boxes, 3×4 on narrow ones. */
export function seedGrid(W: number, H: number, rand: () => number): Pt[] {
  const cols = W > 700 ? 5 : 3, rows = W > 700 ? 3 : 4, seeds: Pt[] = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) seeds.push([(c + .2 + rand() * .6) * W / cols, (r + .2 + rand() * .6) * H / rows]);
  return seeds;
}

/** Even-odd point-in-polygon test. */
export function inside(poly: Pt[], x: number, y: number): boolean {
  let a = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const p = poly[i], q = poly[j];
    if ((p[1] > y) !== (q[1] > y) && x < (q[0] - p[0]) * (y - p[1]) / (q[1] - p[1]) + p[0]) a = !a;
  }
  return a;
}

export function pathD(poly: Pt[]): string {
  return 'M' + poly.map((q) => q[0].toFixed(1) + ' ' + q[1].toFixed(1)).join(' L') + ' Z';
}
