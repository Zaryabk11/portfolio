import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import { CustomEase } from 'gsap/CustomEase';
import Lenis from 'lenis';

gsap.registerPlugin(ScrollTrigger, SplitText, CustomEase);
CustomEase.create('arrive', '0.22,1,0.36,1'); // fast start, long soft landing: entrances
CustomEase.create('open', '0.7,0,0.22,1'); // weighty in-out: panels and expansions

export const root = document.documentElement;
export const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const D: 0 | 1 = reduce ? 0 : 1; // reduced motion: every duration collapses to 0
export const anim = !reduce;

export const lenis: Lenis | null = anim ? new Lenis({ lerp: 0.1 }) : null;
if (lenis) {
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((t) => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
}

export function stopScroll(): void { lenis?.stop(); }
export function startScroll(): void { lenis?.start(); }

export { gsap, ScrollTrigger, SplitText };
