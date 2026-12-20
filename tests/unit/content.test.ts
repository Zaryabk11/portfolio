import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

describe('site data', () => {
  it('has the expected books, in order', async () => {
    const { books } = await import('../../src/data/site.ts');
    expect(books.map((b) => b.title)).toEqual([
      'Letters to Felice',
      'The Art of Psychology',
      'To Kill a Mockingbird',
      'The Richest Man in Babylon',
      'The Subtle Art of Not Giving a F*ck',
    ]);
  });

  it('marks exactly one book as being read', async () => {
    const { books } = await import('../../src/data/site.ts');
    expect(books.filter((b) => b.reading)).toHaveLength(1);
  });

  it('points every cover at a file under public/', async () => {
    const { books } = await import('../../src/data/site.ts');
    for (const b of books) {
      if (b.cover) expect(existsSync(join('public', b.cover)), b.cover).toBe(true);
    }
  });

  it('contains no email address', async () => {
    const mod = await import('../../src/data/site.ts');
    expect(JSON.stringify(mod)).not.toMatch(/@[a-z0-9-]+\.[a-z]/i);
  });
});
