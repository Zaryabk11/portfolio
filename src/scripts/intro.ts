import { root, D, reduce, gsap, SplitText, startScroll, stopScroll } from './motion';
import { paint } from './gl';

// Registered at load, not after fonts, so a key pressed while they load still skips.
let tl: gsap.core.Timeline | undefined, skipRequested = false;
const skip = (): void => { skipRequested = true; tl?.timeScale(5); };
document.querySelector('.intro')?.addEventListener('click', skip, { once: true });
addEventListener('keydown', skip, { once: true });

// Size the brush stroke to the words of the second line; Bricolage's optical size changes their width with the font size.
function fitUnderline(): void {
  const line = document.querySelectorAll('.hero__title .line')[1], svg = document.querySelector<SVGElement>('.hero__underline');
  if (!line || !svg) return;
  const t = document.createTreeWalker(line, NodeFilter.SHOW_TEXT), r = document.createRange();
  let right = 0;
  while (t.nextNode()) { r.selectNodeContents(t.currentNode); right = Math.max(right, r.getBoundingClientRect().right); }
  const box = svg.parentElement!.getBoundingClientRect(); // a share of the title's width, so the scroll's scale-down cancels out
  if (right > box.left) svg.style.width = `${((right - box.left) / box.width) * 104}%`;
}

/** The underline draws, the call to action arrives, then the scroll cue paints itself and keeps dripping now and then. */
function heroExtras(): gsap.core.Timeline {
  fitUnderline();
  addEventListener('resize', fitUnderline);
  const ul = '.hero__underline path', cue = '.hero__cue path';
  gsap.set([ul, cue], { strokeDasharray: 1, strokeDashoffset: 1, opacity: 0 }); // hidden until drawn: the round cap would show as a dot
  gsap.set('.hero__cta', { opacity: 0, y: 16 });
  gsap.set('.hero__cue span', { opacity: 0 });
  const tl = gsap.timeline()
    .set(ul, { opacity: 1 })
    .to(ul, { strokeDashoffset: 0, duration: .8 * D, ease: 'power2.inOut' })
    .to('.hero__cta', { opacity: 1, y: 0, duration: .9 * D, ease: 'arrive' }, '-=.45')
    .set(cue, { opacity: 1 }, '-=.3')
    .to(cue, { strokeDashoffset: 0, duration: .9 * D, ease: 'power2.out' }, '<')
    .to('.hero__cue span', { opacity: 1, duration: .6 * D }, '<');
  // the paint slides down and off the cue, then it is painted again; a long rest so it never competes with the headline
  // started by a call, not nested: an endless child would keep the intro timeline from ever completing
  if (!reduce) tl.call(() => { gsap.timeline({ repeat: -1, repeatDelay: 2.8, delay: 2.2 })
    .to(cue, { strokeDashoffset: -1, duration: 1.1, ease: 'power2.in' })
    .set(cue, { strokeDashoffset: 1 })
    .to(cue, { strokeDashoffset: 0, duration: 1, ease: 'power2.out' }, '+=.35'); });
  return tl;
}

export function runIntro(heroLines: Element[]): void {
  if (root.classList.contains('no-intro')) {
    gsap.from(heroLines, { yPercent: 110, duration: 1.1 * D, ease: 'arrive', stagger: .08, delay: .1 });
    gsap.from('.hero__sub', { opacity: 0, y: 16, duration: .9 * D, ease: 'arrive', delay: .3 });
    gsap.to(paint, { prog: 1.4, duration: 2.4 * D, ease: 'power1.inOut' });
    heroExtras().delay(.6 * D);
    return;
  }
  stopScroll();
  const paths = document.querySelectorAll<SVGPathElement>('.intro__stroke path');
  const len = paths[0].getTotalLength();
  gsap.set(paths, { strokeDasharray: len, strokeDashoffset: len, opacity: 0 }); // the round cap would otherwise show as a dot
  gsap.set(heroLines, { yPercent: 110 });
  gsap.set('.hero__sub', { opacity: 0 });
  const extras = heroExtras().pause();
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
    .to('.hero__sub', { opacity: 1, duration: .9 }, 'open+=.95')
    .call(() => { extras.play(); }, [], 'open+=1.35'); // played apart, so the scroll unlocks without waiting for it
  tl.play();
  if (skipRequested) tl.timeScale(5);
}
