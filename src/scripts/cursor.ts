import { root } from './motion';

/** A loaded brush that stretches as it moves. Only runs when the pre-paint script set .has-cursor. */
export function initCursor(): void {
  if (!root.classList.contains('has-cursor')) return;
  const cursorEl = document.querySelector<HTMLElement>('.cursor')!;
  const labelEl = document.querySelector<HTMLElement>('.cursor__label')!;
  const c = { x: innerWidth / 2, y: innerHeight / 2, tx: innerWidth / 2, ty: innerHeight / 2, shown: false };
  addEventListener('pointermove', (e) => { c.tx = e.clientX; c.ty = e.clientY; if (!c.shown) { c.x = c.tx; c.y = c.ty; c.shown = true; } });
  addEventListener('pointerdown', () => { cursorEl.classList.add('is-down'); });
  addEventListener('pointerup', () => { cursorEl.classList.remove('is-down'); });
  document.addEventListener('pointerover', (e) => {
    const t = (e.target as Element).closest<HTMLElement>('[data-cursor]');
    if (t) { labelEl.textContent = t.dataset.cursor!; cursorEl.classList.add('is-label'); }
    else cursorEl.classList.remove('is-label');
  });
  (function loop(): void {
    requestAnimationFrame(loop);
    const dx = c.tx - c.x, dy = c.ty - c.y;
    c.x += dx * 0.22; c.y += dy * 0.22;
    const speed = Math.hypot(dx, dy), labelled = cursorEl.classList.contains('is-label');
    const st = labelled ? 0 : Math.min(speed / 90, 0.9), ang = Math.atan2(dy, dx) * 180 / Math.PI;
    cursorEl.style.transform = 'translate3d(' + c.x + 'px,' + c.y + 'px,0) translate(-50%,-50%) rotate(' + (labelled ? 0 : ang) + 'deg) scale(' + (1 + st) + ',' + (1 - st * 0.45) + ')';
    cursorEl.style.opacity = c.shown ? '1' : '0';
  })();
}
