import { form, rankName } from '../lib/dota';

/* The room: playlist, books, Dota. Third-party content only loads once the ice is broken. */
let loaded = false;

export function loadDen(): void {
  if (loaded) return; loaded = true;
  const den = document.querySelector<HTMLElement>('.den')!;
  const fr = den.querySelector<HTMLIFrameElement>('.den__player')!; fr.height = String(innerWidth < 860 ? 152 : 352); fr.src = fr.dataset.src!;
  const dota = den.querySelector<HTMLElement>('.dota')!, api = 'https://api.opendota.com/api/players/' + dota.dataset.id;
  fetch(api).then((r) => r.json()).then((p: { rank_tier?: number; profile?: { personaname?: string } }) => {
    if (p.rank_tier) dota.querySelector('.dota__rank')!.textContent = rankName(p.rank_tier);
    if (p.profile && p.profile.personaname) dota.querySelector('.dota__as')!.textContent = 'Playing as ' + p.profile.personaname;
    return fetch(api + '/recentMatches').then((r) => r.json());
  }).then((ms) => {
    const f = form(ms); // null when match data is private: the rank stands alone
    if (!f) return;
    const el = dota.querySelector<HTMLElement>('.dota__form')!;
    el.innerHTML = f.wins.map((w) => '<i class="' + (w ? 'w' : '') + '"></i>').join('') + '<span>' + f.label + '</span>';
    el.hidden = false;
  }).catch(() => {}); // offline or rate-limited: the last known rank in the markup stays
}
