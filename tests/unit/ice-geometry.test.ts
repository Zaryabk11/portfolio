import { describe, expect, it } from 'vitest';
import { inside, pathD, seedGrid, voronoiCells, type Pt } from '../../src/lib/ice-geometry';

function seeded(s: number): () => number { // mulberry32: deterministic tests
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const area = (p: Pt[]): number =>
  Math.abs(p.reduce((s, q, i) => { const n = p[(i + 1) % p.length]; return s + q[0] * n[1] - n[0] * q[1]; }, 0)) / 2;

describe('ice geometry', () => {
  it('tiles the box with one cell per seed', () => {
    const seeds = seedGrid(1000, 600, seeded(7));
    const cells = voronoiCells(seeds, 1000, 600);
    expect(cells).toHaveLength(15);
    const total = cells.reduce((s, c) => s + area(c), 0);
    expect(Math.abs(total - 1004 * 604) / (1004 * 604)).toBeLessThan(0.01);
    seeds.forEach((sd, i) => cells.forEach((c, j) => expect(inside(c, sd[0], sd[1])).toBe(i === j)));
  });

  it('uses a 3x4 grid on narrow boxes', () => {
    expect(seedGrid(500, 600, seeded(1))).toHaveLength(12);
  });

  it('writes an SVG path', () => {
    expect(pathD([[0, 0], [1, 0], [1, 1]])).toBe('M0.0 0.0 L1.0 0.0 L1.0 1.0 Z');
  });
});
