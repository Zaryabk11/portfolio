import { anim } from './motion';
import { pathD, seedGrid, voronoiCells, type Pt } from '../lib/ice-geometry';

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
  let rz = 0;
  addEventListener('resize', () => { cancelAnimationFrame(rz); rz = requestAnimationFrame(() => { if (!open && !broken && box.offsetWidth !== W) build(); }); });
  build();
}
