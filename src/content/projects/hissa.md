---
title: Hissa
desc: A portion coach for desi households. Photograph the plate, get your portion in roti and katori instead of calories.
role: Product design, design system, full-stack build
stack: Expo, React Native, Express, Supabase
year: 2026
kind: Design and code
cover: /work/hissa-cover.jpg
order: 1
repo: https://github.com/Zaryabk11/hissa
---

Most calorie apps are cold, and none of them think in roti. Hissa is for desi home eaters who are working out: you snap your plate and it tells you how much to eat in roti, katori and plate wedges, fitted to what is left of today's budget. Calories stay in the background and are always labelled as an estimate.

![The Hissa landing page. A karahi and a stack of roti on saffron, with the line "One more roti is fine."](/work/hissa-landing.jpg)

### The design

The look is painted and sticker-like, and it takes its culture from food and people, not ornament. Saffron, ink, green and cream. Bricolage Grotesque for headings, Figtree for body, and an Urdu wordmark built from four offset layers.

The tone is a calm coach. There are no red warnings: going over budget shows a lighter plate and kind copy. A streak is shared with one friend, and the friend sees that you logged, never what you ate. Dabbu, the mascot, is a portion dial with no face, whose rings fill with mood.

![Four screens from the app: today's budget, confirming what the scan found, the portion plan in katori, and friends with streaks and cheers.](/work/hissa-screens.jpg)

### The build

An Expo app talks to an Express API, both in TypeScript. Google sign-in runs through Supabase Auth. It has scan, plan, saved meals and a daily log, friends with usernames, streaks, nudges and cheers, and a short Food and Feel check-in.

![The stack: an Expo app on React Native talks to an Express API, with Supabase handling accounts and Google sign-in. Inside the app: scan, plan, saved meals, daily log, friends and streaks, and the Food and Feel check-in.](/work/hissa-stack.jpg)
