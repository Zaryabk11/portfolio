import { gsap, ScrollTrigger } from './motion';
import { canvas } from './gl';

/** Everything here is scroll choreography; main.ts skips it under reduced motion. */
export function initScroll(handoff: { setSplit(v: number): void; userMoved(): boolean }): void {
  /* ---- Transition 1: hero recedes as the paper sheet rises over it ---- */
  ScrollTrigger.create({ trigger: '.hero', start: 'top top', end: 'bottom top', pin: true, pinSpacing: false });
  gsap.timeline({ scrollTrigger: { trigger: '.sheet--paper', start: 'top bottom', end: 'top top', scrub: true } })
    .to('.hero__inner', { scale: .9, opacity: .35, ease: 'none' }, 0)
    .to(canvas, { scale: .92, borderRadius: 28, ease: 'none' }, 0)
    .to('.gl-dim', { opacity: .55, ease: 'none' }, 0);
}
