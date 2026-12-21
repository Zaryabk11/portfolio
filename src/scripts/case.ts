import { D, gsap, startScroll, stopScroll } from './motion';

/* Card -> case study: the card's cover grows into the hero, then the text arrives. */
type Rect = { top: number; left: number; width: number; height: number; borderRadius: number };

/** Writing that comes before an image goes beside it; whatever follows the last image stands alone. */
function groupSections(frag: DocumentFragment, into: HTMLElement): void {
  let text: Element[] = [];
  const make = (fig?: Element): void => {
    const sec = document.createElement('section'); sec.className = 'case__sec';
    if (text.length) { const t = document.createElement('div'); t.className = 'case__txt'; t.append(...text); sec.append(t); }
    if (fig) { const f = document.createElement('div'); f.className = 'case__fig'; f.append(fig); sec.append(f); }
    into.append(sec); text = [];
  };
  Array.from(frag.children).forEach((el) => { if (el.querySelector('img')) make(el); else text.push(el); });
  if (text.length) make();
}

export function initCase(): void {
  const caseEl = document.querySelector<HTMLElement>('.case')!, caseBg = caseEl.querySelector<HTMLElement>('.case__bg')!;
  const body = caseEl.querySelector<HTMLElement>('.case__body')!;
  const closeBtn = caseEl.querySelector<HTMLButtonElement>('.case__close')!;
  let clone: HTMLImageElement | null = null, openCard: HTMLElement | null = null, closing = false;
  function heroRect(): Rect { const h = innerWidth < 860 ? .52 : .72; return { top: 0, left: 0, width: caseEl.clientWidth, height: innerHeight * h, borderRadius: 0 }; }
  function rectOf(el: Element): Rect { const r = el.getBoundingClientRect(); return { top: r.top, left: r.left, width: r.width, height: r.height, borderRadius: 20 }; }

  function openCase(card: HTMLElement): void {
    if (openCard) return;
    openCard = card;
    const d = card.dataset;
    caseEl.querySelector('.case__title')!.textContent = d.title ?? '';
    caseEl.querySelectorAll<HTMLElement>('[data-f]').forEach((el) => { el.textContent = d[el.dataset.f!] ?? ''; });
    for (const k of ['repo', 'live'] as const) { // a row of facts that is a link, hidden when the project has none
      const url = d[k], a = caseEl.querySelector<HTMLAnchorElement>(`[data-${k}-link]`)!;
      caseEl.querySelectorAll<HTMLElement>(`[data-${k}-row]`).forEach((el) => { el.hidden = !url; });
      if (url) { a.href = url; a.textContent = url.replace(/^https:\/\/|\/$/g, ''); }
    }
    // the written case study replaces whatever the last card left, grouped so each image sits beside its text
    body.replaceChildren();
    const tpl = document.querySelector<HTMLTemplateElement>('template[data-case="' + d.slug + '"]');
    if (tpl) groupSections(tpl.content.cloneNode(true) as DocumentFragment, body);
    const media = card.querySelector('.card__media')!;
    clone = document.createElement('img');
    clone.className = 'case__img'; clone.alt = 'Cover for ' + d.title;
    clone.src = card.querySelector<HTMLImageElement>('.card__cover--hover')!.src;
    gsap.set(clone, rectOf(media));
    caseEl.appendChild(clone);
    caseEl.scrollTop = 0; caseEl.classList.add('is-open');
    stopScroll();
    const items = caseEl.querySelectorAll('.case__title, .case__facts, .case__lede, .case__body > *');
    const img = clone;
    gsap.timeline()
      .to(caseBg, { opacity: 1, duration: .6 * D, ease: 'none' }, 0)
      .to(img, Object.assign(heroRect(), { duration: 1.05 * D, ease: 'open' }), 0)
      .fromTo(items, { opacity: 0, y: 40 }, { opacity: 1, y: 0, duration: .9 * D, ease: 'arrive', stagger: .07, clearProps: 'transform' }, .55 * D) // no leftover transform layers to repaint while scrolling
      .to(closeBtn, { opacity: 1, duration: .4 * D }, .6 * D)
      .add(() => { closeBtn.focus({ preventScroll: true }); });
  }

  function closeCase(): void {
    if (!openCard || !clone || closing) return; // a second Escape mid-animation would start a second close
    closing = true;
    const card = openCard, img = clone;
    caseEl.scrollTop = 0;
    gsap.timeline({ onComplete: () => {
        caseEl.classList.remove('is-open'); img.remove(); clone = null; openCard = null; closing = false;
        startScroll(); card.focus({ preventScroll: true });
      } })
      .to(caseEl.querySelectorAll('.case__title, .case__facts, .case__lede, .case__body > *, .case__close'), { opacity: 0, duration: .3 * D }, 0)
      .to(img, Object.assign(rectOf(card.querySelector('.card__media')!), { duration: .95 * D, ease: 'open' }), .1 * D)
      .to(caseBg, { opacity: 0, duration: .5 * D, ease: 'none' }, .5 * D);
  }

  document.querySelectorAll<HTMLElement>('.card').forEach((card) => {
    card.addEventListener('click', () => openCase(card));
    card.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openCase(card); } });
  });
  closeBtn.addEventListener('click', closeCase);
  addEventListener('keydown', (e) => { if (e.key === 'Escape') closeCase(); });
}
