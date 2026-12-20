import { D, gsap, stopScroll } from './motion';

/* Card -> case study: the card's cover grows into the hero, then the text arrives. */
type Rect = { top: number; left: number; width: number; height: number; borderRadius: number };

export function initCase(): void {
  const caseEl = document.querySelector<HTMLElement>('.case')!, caseBg = caseEl.querySelector<HTMLElement>('.case__bg')!;
  const body = caseEl.querySelector<HTMLElement>('.case__body')!, lede = body.querySelector<HTMLElement>('.case__lede')!;
  const closeBtn = caseEl.querySelector<HTMLButtonElement>('.case__close')!;
  let clone: HTMLImageElement | null = null, openCard: HTMLElement | null = null;
  function heroRect(): Rect { const h = innerWidth < 860 ? .52 : .72; return { top: 0, left: 0, width: innerWidth, height: innerHeight * h, borderRadius: 0 }; }
  function rectOf(el: Element): Rect { const r = el.getBoundingClientRect(); return { top: r.top, left: r.left, width: r.width, height: r.height, borderRadius: 20 }; }

  function openCase(card: HTMLElement): void {
    if (openCard) return;
    openCard = card;
    const d = card.dataset;
    caseEl.querySelector('.case__title')!.textContent = d.title ?? '';
    caseEl.querySelectorAll<HTMLElement>('[data-f]').forEach((el) => { el.textContent = d[el.dataset.f!] ?? ''; });
    // the written case study replaces whatever the last card left after the lede
    body.replaceChildren(lede);
    const tpl = document.querySelector<HTMLTemplateElement>('template[data-case="' + d.slug + '"]');
    if (tpl) body.appendChild(tpl.content.cloneNode(true));
    const media = card.querySelector('.card__media')!;
    clone = document.createElement('img');
    clone.className = 'case__img'; clone.alt = 'Cover for ' + d.title;
    clone.src = card.querySelector<HTMLImageElement>('.card__cover--hover')!.src;
    gsap.set(clone, rectOf(media));
    caseEl.appendChild(clone);
    caseEl.scrollTop = 0; caseEl.classList.add('is-open');
    stopScroll();
    const items = caseEl.querySelectorAll('.case__title, .case__facts, .case__body > *');
    const img = clone;
    gsap.timeline()
      .to(caseBg, { opacity: 1, duration: .6 * D, ease: 'none' }, 0)
      .to(img, Object.assign(heroRect(), { duration: 1.05 * D, ease: 'open' }), 0)
      .fromTo(items, { opacity: 0, y: 40 }, { opacity: 1, y: 0, duration: .9 * D, ease: 'arrive', stagger: .07 }, .55 * D)
      .to(closeBtn, { opacity: 1, duration: .4 * D }, .6 * D)
      .add(() => { gsap.set(img, { position: 'absolute' }); closeBtn.focus({ preventScroll: true }); });
  }

  document.querySelectorAll<HTMLElement>('.card').forEach((card) => {
    card.addEventListener('click', () => openCase(card));
    card.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openCase(card); } });
  });
}
