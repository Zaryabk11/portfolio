import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const projects = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/projects' }),
  schema: z.object({
    title: z.string(),
    desc: z.string(),
    role: z.string(),
    stack: z.string(),
    year: z.number(),
    seed: z.number(),
    theme: z.union([z.literal(0), z.literal(1)]),
    order: z.number(),
    sample: z.boolean(),
  }),
});

export const collections = { projects };
