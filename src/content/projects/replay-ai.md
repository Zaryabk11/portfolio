---
title: Replay AI
desc: An AI meeting reviewer. Upload a recording and get a transcript, a summary and action items, each linked to the exact moment it was said.
role: Product design, design system, full-stack build
stack: Next.js, Postgres, Inngest, Deepgram, Gemini
year: 2026
kind: Design and code
cover: /work/replay-cover.jpg
order: 2
repo: https://github.com/Zaryabk11/replay-ai
---

Meeting summaries are easy to doubt, because nothing shows where a line came from. Replay AI makes every takeaway checkable: each point in the summary and each action item carries a timestamp, and clicking one jumps to that line in the transcript and plays from there.

The design boards below still carry its working name, Recap. I designed them in Manus before the product became Replay AI, so the screens say Recap and the app says Replay AI. Deep teal and harbor blue on mist paper, Geist for interface text and Newsreader for headlines.

![The landing board: "Never lose the thread of a meeting again", with a transcript, a cited summary and next steps.](/work/replay-landing.jpg)

### Following the pipeline

Processing a recording takes a while, so the design shows it as a seven-step board: queued, uploaded, transcribing, summarizing, validating, failed with a retry, ready. The code follows the same shape. One background function runs transcribe, summarize, validate and save, each as its own step, so a retry resumes where it stopped.

![The processing board, with each pipeline step, its status and what failed.](/work/replay-pipeline.jpg)

### Reading and acting

![The meeting view: a multi-speaker transcript, a citation panel and a player.](/work/replay-transcript.jpg)

Action items arrive as proposals with a confidence level. You accept, edit or dismiss each one, instead of writing them down yourself.

![Action item triage, with counts for proposed, accepted and dismissed items.](/work/replay-actions.jpg)

A meeting summary can be shared by a public link, so someone without an account can read it.

![Access and share: sign-in, the share dialog and the public read-only page.](/work/replay-share.jpg)

### The build

Next.js 16 with TypeScript and Tailwind, Postgres on Neon through Prisma, and Better Auth for accounts. Deepgram transcribes with speaker labels, and Gemini writes the summary. Both sit behind one provider interface, so neither SDK is used outside that folder. A transcript too long for one call is summarized in chunks and then merged, instead of being cut short.
