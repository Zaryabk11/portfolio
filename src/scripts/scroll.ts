import { gsap, ScrollTrigger, SplitText } from './motion';
import { canvas } from './gl';
import { makeStory } from './story';

/** Everything here is scroll choreography; main.ts skips it under reduced motion. */
export function initScroll(handoff: { setSplit(v: number): void; userMoved(): boolean }): void {
  /* ---- Transition 1: hero recedes as the paper sheet rises over it ---- */
  ScrollTrigger.create({ trigger: '.hero', start: 'top top', end: 'bottom top', pin: true, pinSpacing: false });
  gsap.timeline({ scrollTrigger: { trigger: '.sheet--paper', start: 'top bottom', end: 'top top', scrub: true } })
    .to('.hero__inner', { scale: .9, opacity: .35, ease: 'none' }, 0)
    .to('.hero__cue', { opacity: 0, duration: .15, ease: 'none' }, 0)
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

  /* ---- How a project moves: the page lies down into a floor and you glide across it ---- */
  /* The story canvas (story.ts) is drawn in screen space so it travels with you while the floor glides underneath. */
  const practice = document.querySelector<HTMLElement>('.practice')!;
  practice.classList.add('is-3d');
  const floor = practice.querySelector('.practice__floor'), track = practice.querySelector('.practice__track');
  const stepEls = gsap.utils.toArray<HTMLElement>(practice.querySelectorAll('.step'));
  let S = 0, storyT = 0;
  const ANGLE = 64;
  function layoutFloor(): void { S = innerHeight * .95; stepEls.forEach((el, i) => { el.style.bottom = (i * S) + 'px'; }); }
  layoutFloor();
  const storyEl = practice.querySelector<HTMLCanvasElement>('.story')!;
  const story = makeStory(storyEl);
  let resizeT = 0;
  addEventListener('resize', () => { clearTimeout(resizeT); resizeT = window.setTimeout(() => { layoutFloor(); story.layout(); ScrollTrigger.refresh(); }, 150); });
  function sm(a: number, b: number, x: number): number { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }
  // Scroll after the tilt alternates: hold at a step (its part of the line draws), glide to the next, hold again.
  const HOLD = .24, MOVE = .14;
  function travelAt(q: number): { y: number; cur: number; vp: number; mv: number } {
    let acc = 0;
    const n = stepEls.length;
    for (let k = 0; k < n; k++) {
      if (q <= acc + HOLD || k === n - 1) return { y: k * S, cur: k, vp: Math.min(1, (q - acc) / HOLD), mv: -1 };
      acc += HOLD;
      if (q <= acc + MOVE) { const u = (q - acc) / MOVE; return { y: (k + u * u * (3 - 2 * u)) * S, cur: k, vp: 1, mv: u }; }
      acc += MOVE;
    }
    return { y: 0, cur: 0, vp: 0, mv: -1 }; // unreachable while there are steps: the last one always returns above
  }
  function renderFloor(p: number): void {
    const tilt = sm(0, .12, p), angle = ANGLE * tilt;
    const tr = travelAt(Math.max(0, (p - .12) / .88)), trackY = tr.y;
    gsap.set(floor, { rotationX: angle });
    gsap.set(track, { y: trackY });
    stepEls.forEach((el, i) => {
      const d = trackY - i * S; // 0 = standing in front of you
      const stand = sm(-.6 * S, -.12 * S, d), gone = sm(.18 * S, .55 * S, d);
      gsap.set(el, { rotationX: -angle * stand, opacity: (i === 0 ? 1 : sm(.55, 1, tilt) * sm(-1.7 * S, -1.15 * S, d)) * (1 - gone) });
    });
    // Story time: 0-1 Idea, 1-2 glide, 2-3 Design, 3-4 glide, 4-5 Build.
    storyT = p < .12 ? 0 : tr.mv >= 0 ? 2 * tr.cur + 1 + tr.mv : 2 * tr.cur + tr.vp;
    storyEl.style.opacity = String(tilt);
    story.draw(storyT, performance.now() / 1000);
  }
  renderFloor(0);
  const floorST = ScrollTrigger.create({ trigger: practice, start: 'top top', end: '+=480%', pin: true, pinReparent: true, scrub: true,
    onUpdate: (self) => { renderFloor(self.progress); } });
  (function drift(now: number): void { requestAnimationFrame(drift); if (floorST.isActive && storyT > 0 && storyT < 3) story.draw(storyT, now / 1000); })(0); // particles keep breathing while you pause

  /* ---- Transition 2: the paper sheet holds and sinks while the dark work sheet slides over it ---- */
  ScrollTrigger.create({ trigger: '.sheet--paper', start: 'bottom bottom', end: '+=100%', pin: true, pinSpacing: false });
  gsap.timeline({ scrollTrigger: { trigger: '.sheet--paper', start: 'bottom bottom', end: '+=100%', scrub: true } })
    .to('.sheet__body', { scale: .93, ease: 'none' }, 0)
    .to('.sheet__dim', { opacity: .6, ease: 'none' }, 0);

  /* ---- Cards: each one sinks back as the next card stacks over it ---- */
  const cards = gsap.utils.toArray<HTMLElement>('.card');
  cards.forEach((card, i) => {
    const next = cards[i + 1]; if (!next) return;
    gsap.timeline({ scrollTrigger: { trigger: next, start: 'top bottom', end: 'top 11%', scrub: true } })
      .to(card, { scale: .9, ease: 'none' }, 0)
      .to(card.querySelector('.card__shade'), { opacity: .55, ease: 'none' }, 0);
  });

  /* ---- Transition 3: the page lifts off the painting, frost creeps up over it, and a light comes on behind ---- */
  gsap.set('.ice', { '--frost': 0, '--crack': 1, boxShadow: '0 30px 80px rgba(0,0,0,0)' });
  gsap.set('.den', { opacity: 0 });
  gsap.set('.ice__content > *', { opacity: 0, y: 24 });
  gsap.timeline({ scrollTrigger: { trigger: '.footer', start: 'top bottom', end: 'bottom bottom', scrub: true } })
    .fromTo(canvas, { scale: .92, borderRadius: 28 }, { scale: 1, borderRadius: 0, ease: 'none', duration: .45, immediateRender: false }, 0)
    .fromTo('.gl-dim', { opacity: .55 }, { opacity: 0, ease: 'none', duration: .45, immediateRender: false }, 0)
    .from('.footer__mega', { yPercent: 55, ease: 'none', duration: .7 }, 0)
    .to('.ice', { '--frost': 1, ease: 'none', duration: .4 }, .3)
    .to('.ice', { boxShadow: '0 30px 80px rgba(0,0,0,.35)', ease: 'none', duration: .3 }, .4)
    .to('.ice', { '--crack': 0, ease: 'none', duration: .22 }, .62)
    .to('.den', { opacity: 1, ease: 'none', duration: .2 }, .7)
    .to('.ice__content > *', { opacity: 1, y: 0, ease: 'none', duration: .2, stagger: .05 }, .8);
}



