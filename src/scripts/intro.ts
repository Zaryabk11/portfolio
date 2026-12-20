import { root, D, gsap } from './motion';
import { paint } from './gl';

export function runIntro(heroLines: Element[]): void {
  if (root.classList.contains('no-intro')) {
    gsap.from(heroLines, { yPercent: 110, duration: 1.1 * D, ease: 'arrive', stagger: .08, delay: .1 });
    gsap.from('.hero__sub', { opacity: 0, y: 16, duration: .9 * D, ease: 'arrive', delay: .3 });
    gsap.to(paint, { prog: 1.4, duration: 2.4 * D, ease: 'power1.inOut' });
    return;
  }
}
