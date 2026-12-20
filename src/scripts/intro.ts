import { root, D, gsap, SplitText, startScroll, stopScroll } from './motion';
import { paint } from './gl';

// Registered at load, not after fonts, so a key pressed while they load still skips.
let tl: gsap.core.Timeline | undefined, skipRequested = false;
const skip = (): void => { skipRequested = true; tl?.timeScale(5); };
document.querySelector('.intro')?.addEventListener('click', skip, { once: true });
addEventListener('keydown', skip, { once: true });

export function runIntro(heroLines: Element[]): void {
  if (root.classList.contains('no-intro')) {
    gsap.from(heroLines, { yPercent: 110, duration: 1.1 * D, ease: 'arrive', stagger: .08, delay: .1 });
    gsap.from('.hero__sub', { opacity: 0, y: 16, duration: .9 * D, ease: 'arrive', delay: .3 });
    gsap.to(paint, { prog: 1.4, duration: 2.4 * D, ease: 'power1.inOut' });
    return;
  }
  stopScroll();
  const paths = document.querySelectorAll<SVGPathElement>('.intro__stroke path');
  const len = paths[0].getTotalLength();
  gsap.set(paths, { strokeDasharray: len, strokeDashoffset: len, opacity: 0 }); // the round cap would otherwise show as a dot
  gsap.set(heroLines, { yPercent: 110 });
  gsap.set('.hero__sub', { opacity: 0 });
  // Two copies of the name (one per half); stagger by position in the name so both stay in lockstep.
  const chars = SplitText.create('.intro__name', { type: 'chars', mask: 'chars' }).chars;
  const perName = chars.length / 2;
  gsap.set(chars, { yPercent: 115 });
  gsap.set('.intro__name', { visibility: 'visible' });

  const intro = document.querySelector<HTMLElement>('.intro')!;
  tl = gsap.timeline({ paused: true, onComplete: () => {
    intro.style.display = 'none';
    if (!document.querySelector('.case.is-open, .write[open]')) startScroll(); // an overlay opened mid-intro keeps the page locked
  } });
  tl.to(chars, { yPercent: 0, duration: 1, ease: 'arrive', stagger: (i: number) => (i % perName) * .035 }, .25);
  tl.addLabel('line', '-=.45')
    .set(paths, { opacity: 1 }, 'line')
    .to(paths, { strokeDashoffset: 0, duration: .75, ease: 'power2.inOut' }, 'line')
    .addLabel('open', '+=.35')
    .to('.intro__half--top', { yPercent: -101, duration: 1.15, ease: 'open' }, 'open')
    .to('.intro__half--bottom', { yPercent: 101, duration: 1.15, ease: 'open' }, 'open')
    .to('.intro__hint', { opacity: 0, duration: .3 }, 'open')
    .to(paint, { prog: 1.4, duration: 2.6, ease: 'power1.inOut' }, 'open+=.15')
    .to(heroLines, { yPercent: 0, duration: 1.1, ease: 'arrive', stagger: .09 }, 'open+=.6')
    .to('.hero__sub', { opacity: 1, duration: .9 }, 'open+=.95');
  tl.play();
  if (skipRequested) tl.timeScale(5);
}
