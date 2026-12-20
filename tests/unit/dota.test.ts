import { describe, expect, it } from 'vitest';
import { form, rankName } from '../../src/lib/dota';

const m = (win: boolean) => ({ player_slot: 0, radiant_win: win });

describe('dota', () => {
  it('names the rank', () => {
    expect(rankName(53)).toBe('Legend III');
    expect(rankName(80)).toBe('Immortal');
    expect(rankName(11)).toBe('Herald I');
  });

  it('has no form without matches', () => {
    expect(form([])).toBeNull();
  });

  it('counts wins', () => {
    const f = form([m(true), m(false), { player_slot: 130, radiant_win: false }]);
    expect(f).toEqual({ wins: [true, false, true], label: 'Won 2 of the last 3' });
  });

  it('keeps the last 10', () => {
    const f = form(Array.from({ length: 14 }, () => m(true)))!;
    expect(f.wins).toHaveLength(10);
    expect(f.label).toBe('Won 10 of the last 10');
  });
});
