# Hero: call to action, painted underline, scroll cue

## Why
The first screen after the name reveal has no action on it: the only "Write to me" links sit at the very bottom of the page. The hero should invite the visitor somewhere, say plainly that the work runs from design to deployment, and carry one more painted gesture so it feels finished.

## Goals
- A call to action in the hero: "See my work" (scrolls to the projects) and "Write to me" (opens the existing contact sheet).
- Bigger hero text, and a subtitle that says the work runs from the first sketch to deployment.
- Flair: a Klein brush underline under "then I build them." that draws itself once, echoing the intro's stroke.
- A quiet painted scroll cue.

## Non-goals and anti-goals
- No new colours: Klein stays the only loud colour, and only the main button is filled with it.
- No looping motion that competes with the headline; no flair that only works with a mouse.
- No change to the paint shader or the sections below the hero.

## Approaches (for the flair)
1. Painted underline under the second headline line, drawn once after the lines arrive. **Picked.**
2. The button stirs the paint on hover: playful, but mouse-only.
3. Painted scroll cue: **also picked** by Zaryab, made quiet (see below).

## The design
- Headline about 20% larger: `clamp(48px, 8.2vw, 136px)`.
- Subtitle `clamp(19px, 1.6vw, 24px)`, copy: "A full-stack engineer who takes a product from the first sketch all the way to deployment."
- CTA row under the subtitle: a Klein pill "See my work" (`href="#work"`, smooth-scrolls through Lenis) and a paper text link "Write to me" (`data-write`, reuses the contact sheet). Both carry `data-cursor` labels like the rest of the site. Without JS they still work as anchors.
- Underline: the intro's brush path, inline SVG under line two, `aria-hidden`. Drawn with a stroke-dash after the headline lines land, in the intro and in `?nointro`.
- Scroll cue (my calls): a short vertical Klein brush stroke at the bottom right of the hero, desktop only (on a phone the CTA row already fills the bottom). It draws down once after the underline, then every few seconds the paint slides down and off it, slowly, with a long pause between. It fades out as the hero recedes on scroll.
- Reduced motion: the underline and cue are shown finished and still; nothing loops.

## Left to the builder
Exact underline width (measured in `em` against the set font), spacing of the CTA row, and the cue's timing, judged from screenshots.
