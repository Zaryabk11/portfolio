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
    kind: z.string(),
    cover: z.string().startsWith('/work/'),
    order: z.number(),
    repo: z.string().url().optional(),
    live: z.string().url().optional(),
  }),
});

export const collections = { projects };
