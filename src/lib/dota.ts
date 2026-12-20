const MEDAL = ['Herald', 'Guardian', 'Crusader', 'Archon', 'Legend', 'Ancient', 'Divine', 'Immortal'], ROMAN = ['', 'I', 'II', 'III', 'IV', 'V'];

/** OpenDota rank_tier (tens = medal, units = star) to a name: 53 → 'Legend III'. */
export function rankName(tier: number): string {
  const m = Math.floor(tier / 10), st = tier % 10;
  return MEDAL[m - 1] + (m < 8 && st ? ' ' + ROMAN[st] : '');
}
