const MEDAL = ['Herald', 'Guardian', 'Crusader', 'Archon', 'Legend', 'Ancient', 'Divine', 'Immortal'], ROMAN = ['', 'I', 'II', 'III', 'IV', 'V'];

/** OpenDota rank_tier (tens = medal, units = star) to a name: 53 → 'Legend III'. */
export function rankName(tier: number): string {
  const m = Math.floor(tier / 10), st = tier % 10;
  return MEDAL[m - 1] + (m < 8 && st ? ' ' + ROMAN[st] : '');
}

/** Recent form over the last 10 matches; null when match data is private or empty. */
export function form(matches: { player_slot: number; radiant_win: boolean }[]): { wins: boolean[]; label: string } | null {
  if (!Array.isArray(matches) || !matches.length) return null;
  const wins = matches.slice(0, 10).map((m) => (m.player_slot < 128) === m.radiant_win);
  return { wins, label: 'Won ' + wins.filter(Boolean).length + ' of the last ' + wins.length };
}
