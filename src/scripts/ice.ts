import { anim, gsap } from './motion';
import { inside, pathD, seedGrid, voronoiCells, type Pt } from '../lib/ice-geometry';

interface Cell { poly: Pt[]; seed: Pt; alive: boolean; shade: number }

/* Footer ice: tap a block to shatter it; break three and the rest falls away. */
export function initIce(opts: { onOpen(): void; onFreeze(): void }): void {
  const box = document.querySelector<HTMLElement>('.ice')!, frost = box.querySelector<HTMLElement>('.ice__frost')!,
    content = box.querySelector<HTMLElement>('.ice__content')!, svg = box.querySelector<SVGSVGElement>('.ice__cracks')!;
  let cells: Cell[] = [], W = 0, H = 0, broken = 0, open = false;
  function setClip(el: HTMLElement, clip: string): void { el.style.clipPath = clip; el.style.setProperty('-webkit-clip-path', clip); }
  function build(): void {
    W = box.offsetWidth; H = box.offsetHeight; broken = 0;
    const seeds = seedGrid(W, H, Math.random);
    cells = voronoiCells(seeds, W, H).map((poly, i) => ({ poly, seed: seeds[i], alive: true, shade: Math.random() }));
    render();
  }
  function render(): void {
    const live = cells.filter((c) => c.alive);
    const clip = live.length ? "path('" + live.map((c) => pathD(c.poly)).join(' ') + "')" : 'inset(50%)';
    setClip(frost, clip); setClip(content, clip);
    svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
    svg.innerHTML = live.map((c) => '<path pathLength="1" d="' + pathD(c.poly) + '" fill="#fff" fill-opacity="' + (c.shade * .06).toFixed(3) + '"/>').join('');
  }
  function shatter(c: Cell, pt: Pt, lite?: boolean): void {
    c.alive = false; broken++;
    const ring: Pt[] = lite ? c.poly : []; // split each edge once, then fan from the impact point: uneven shards
    if (!lite) c.poly.forEach((q, i) => { const n = c.poly[(i + 1) % c.poly.length], t = .3 + Math.random() * .4; ring.push(q, [q[0] + (n[0] - q[0]) * t, q[1] + (n[1] - q[1]) * t]); });
    render();
    if (!anim) return;
    const html = content.innerHTML;
    ring.forEach((q, i) => {
      const n = ring[(i + 1) % ring.length], cx = (pt[0] + q[0] + n[0]) / 3, cy = (pt[1] + q[1] + n[1]) / 3;
      const el = document.createElement('div'); el.className = lite ? 'shard shard--lite' : 'shard'; el.setAttribute('aria-hidden', 'true'); el.inert = true;
      if (!lite) el.innerHTML = '<div class="ice__content">' + html + '</div>';
      setClip(el, 'polygon(' + [pt, q, n].map((v) => v[0].toFixed(1) + 'px ' + v[1].toFixed(1) + 'px').join(',') + ')');
      box.appendChild(el);
      const dx = cx - pt[0], dy = cy - pt[1], len = Math.hypot(dx, dy) || 1;
      gsap.to(el, { x: dx / len * (30 + Math.random() * 70), y: dy / len * 30 + 240 + Math.random() * 260, rotation: (Math.random() - .5) * 70,
        opacity: 0, transformOrigin: cx + 'px ' + cy + 'px', duration: .9 + Math.random() * .5, ease: 'power2.in', delay: Math.random() * .06,
        onComplete: () => el.remove() });
    });
  }
  function hit(c: Cell, pt: Pt): void { // a crack runs out from the tap, then the block gives way
    const lines = c.poly.map((q) => 'M' + pt[0] + ' ' + pt[1] + ' L' + q[0] + ' ' + q[1]).join(' ');
    svg.insertAdjacentHTML('beforeend', '<path class="fresh" d="' + lines + '"/>');
    setTimeout(() => { shatter(c, pt); if (broken >= 3) collapse(pt); }, anim ? 110 : 0);
  }
  function collapse(from: Pt): void {
    if (open) return; open = true;
    const live = cells.filter((c) => c.alive).sort((a, b) =>
      Math.hypot(a.seed[0] - from[0], a.seed[1] - from[1]) - Math.hypot(b.seed[0] - from[0], b.seed[1] - from[1]));
    live.forEach((c, i) => { setTimeout(() => shatter(c, c.seed, true), anim ? 120 + i * 70 : 0); });
    setTimeout(reveal, anim ? 220 + live.length * 70 : 0);
  }
  function reveal(): void {
    opts.onOpen();
  }
  box.addEventListener('pointerdown', (e) => {
    if (open || e.button > 0 || (e.target as Element).closest('a, button')) return;
    const r = box.getBoundingClientRect(), pt: Pt = [e.clientX - r.left, e.clientY - r.top];
    const c = cells.filter((k) => k.alive && inside(k.poly, pt[0], pt[1]))[0];
    if (c) hit(c, pt);
  });
  let rz = 0;
  addEventListener('resize', () => { cancelAnimationFrame(rz); rz = requestAnimationFrame(() => { if (!open && !broken && box.offsetWidth !== W) build(); }); });
  build();
}
