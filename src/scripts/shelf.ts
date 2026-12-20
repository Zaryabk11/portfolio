import { anim, gsap } from './motion';

/* Shelf: a spine slides out and turns to show its cover; tap the cover (or Esc) to put it back. */
export function initShelf(): { putBack(instant?: boolean): void } {
  const den = document.querySelector<HTMLElement>('.den')!;
  const cap = den.querySelector<HTMLElement>('.shelf__cap')!, capDefault = cap.textContent;
  const shelf = den.querySelector<HTMLElement>('.shelf')!, book = shelf.querySelector<HTMLButtonElement>('.book')!;
  let cur: HTMLElement | null = null;
  function fromSpine(b: HTMLElement): gsap.TweenVars { // the transform that lays the cover over its spine, turned edge-on
    const s = b.getBoundingClientRect(), e = book.getBoundingClientRect();
    return { x: s.left + s.width / 2 - (e.left + e.width / 2), y: s.top + s.height / 2 - (e.top + e.height / 2),
      scale: s.height / e.height, rotationY: 86, transformPerspective: 900 };
  }
  function pull(b: HTMLElement): void {
    if (cur === b) return putBack();
    if (cur) putBack(true);
    cur = b; if (anim) gsap.killTweensOf(book);
    const cs = getComputedStyle(b);
    book.style.background = cs.backgroundColor; book.style.color = cs.color;
    book.innerHTML = b.dataset.cover ? '<img src="' + b.dataset.cover + '" alt="">' : '<span>' + b.textContent + '</span>';
    book.setAttribute('aria-label', 'Cover of ' + b.textContent + '. Put it back');
    book.hidden = false; cap.textContent = b.dataset.book!;
    if (anim) gsap.fromTo(book, fromSpine(b), { x: 0, y: 0, scale: 1, rotationY: 0, duration: .85, ease: 'arrive' });
    b.classList.add('is-on'); shelf.classList.add('is-out');
    book.focus({ preventScroll: true });
  }
  function putBack(instant?: boolean): void {
    const b = cur; if (!b) return; cur = null;
    cap.textContent = capDefault; if (anim) gsap.killTweensOf(book);
    function done(): void { book.hidden = true; if (anim) gsap.set(book, { clearProps: 'transform' }); b!.classList.remove('is-on'); shelf.classList.remove('is-out'); }
    if (anim && !instant) gsap.to(book, Object.assign(fromSpine(b), { duration: .5, ease: 'power2.in', onComplete: done }));
    else done();
    if (!instant) b.focus({ preventScroll: true });
  }
  shelf.querySelectorAll<HTMLElement>('.spine').forEach((b) => b.addEventListener('click', () => pull(b)));
  book.addEventListener('click', () => putBack());
  den.addEventListener('keydown', (e) => { if (e.key === 'Escape' && cur) putBack(); });
  return { putBack };
}
