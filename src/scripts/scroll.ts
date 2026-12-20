import { gsap, ScrollTrigger, SplitText } from './motion';
import { canvas } from './gl';

/** Everything here is scroll choreography; main.ts skips it under reduced motion. */
export function initScroll(handoff: { setSplit(v: number): void; userMoved(): boolean }): void {
  /* ---- Transition 1: hero recedes as the paper sheet rises over it ---- */
  ScrollTrigger.create({ trigger: '.hero', start: 'top top', end: 'bottom top', pin: true, pinSpacing: false });
  gsap.timeline({ scrollTrigger: { trigger: '.sheet--paper', start: 'top bottom', end: 'top top', scrub: true } })
    .to('.hero__inner', { scale: .9, opacity: .35, ease: 'none' }, 0)
    .to(canvas, { scale: .92, borderRadius: 28, ease: 'none' }, 0)
    .to('.gl-dim', { opacity: .55, ease: 'none' }, 0);

  /* ---- Statement: lines rise out of their masks, then each word fills in at reading pace ---- */
  const st = SplitText.create('.statement__text', { type: 'lines,words', mask: 'lines' });
  gsap.timeline({ scrollTrigger: { trigger: '.statement', start: 'top 85%', end: 'center 45%', scrub: 1 } })
    .from(st.lines, { yPercent: 105, stagger: .12, ease: 'none', duration: .5 }, 0)
    .fromTo(st.words, { opacity: .16 }, { opacity: 1, stagger: .04, ease: 'none', duration: .3 }, .25);
  // The handoff sweeps from design to code with the scroll until someone takes over and drags it.
  const range = document.querySelector<HTMLInputElement>('.handoff input')!;
  const auto = { v: 86 };
  gsap.to(auto, { v: 30, ease: 'none', scrollTrigger: { trigger: '.statement', start: 'top 70%', end: 'bottom 40%', scrub: 1 },
    onUpdate: () => { if (!handoff.userMoved()) { handoff.setSplit(auto.v); range.value = String(auto.v); } } });
  gsap.from('.handoff', { y: 60, rotate: 2.5, opacity: 0, duration: 1.2, ease: 'arrive', scrollTrigger: { trigger: '.handoff', start: 'top 85%' } });
}
