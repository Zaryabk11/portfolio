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
live: https://replay-ai-mauve.vercel.app/
---

Meeting summaries are easy to doubt, because nothing shows where a line came from. Replay AI makes every takeaway checkable: each point in the summary and each action item carries a timestamp, and clicking one jumps to that line in the transcript and plays from there.

I designed it in Manus, where it was called Recap, and renamed it Replay AI when I built it. Deep teal and harbor blue on mist paper, Geist for interface text and Newsreader for headlines. Every screen on this page is the live app in its demo mode, running on sample recordings.

![The landing page, with a demo mode that opens a sample workspace.](/work/replay-landing.jpg)

### Following the pipeline

Processing a recording takes a while, so every meeting shows its state in the library: queued, uploaded, transcribing, summarizing, validating, failed with a retry, or ready. The code follows the same shape. One background function runs transcribe, summarize, validate and save, each as its own step, so a retry resumes where it stopped.

![The meeting library, listing each recording with its status and length.](/work/replay-library.jpg)

### Reading and acting

A meeting opens as a summary beside a transcript with speaker labels. Key takeaways carry timestamp chips, and the player sits underneath. Action items arrive as proposals: you accept, edit or dismiss each one, instead of writing them down yourself. A summary can also be shared by a public link, so someone without an account can read it.

![A meeting: the cited summary, key takeaways and a speaker-labelled transcript.](/work/replay-meeting.jpg)

Insights keeps a running count across every meeting: recordings processed, minutes transcribed, action items accepted, pending or dismissed, and citation accuracy.

![The insights page, with totals and a per-meeting table.](/work/replay-insights.jpg)

### The build

Next.js 16 with TypeScript and Tailwind, Postgres on Neon through Prisma, and Better Auth for accounts. Deepgram transcribes with speaker labels, and Gemini writes the summary. Both sit behind one provider interface, so neither SDK is used outside that folder. A transcript too long for one call is summarized in chunks and then merged, instead of being cut short.

![The stack: Next.js 16, TypeScript and Tailwind CSS, Postgres on Neon through Prisma, Better Auth for accounts, Deepgram for transcripts and Gemini for summaries.](/work/replay-stack.jpg)
