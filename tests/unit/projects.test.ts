import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const dir = join('src', 'content', 'projects');
const files = readdirSync(dir).filter((f) => f.endsWith('.md'));
const read = (f: string) => readFileSync(join(dir, f), 'utf8');

describe('project case studies', () => {
  it('has the three real projects', () => {
    expect(files.sort()).toEqual(['hissa.md', 'replay-ai.md', 'silaipro.md']);
  });

  it('points every cover and body image at a file under public/', () => {
    for (const f of files) {
      const src = read(f);
      const cover = src.match(/^cover: (\S+)$/m)?.[1];
      expect(cover, `${f} cover`).toBeTruthy();
      const body = [...src.matchAll(/!\[[^\]]*\]\((\/[^)]+)\)/g)].map((m) => m[1]);
      for (const url of [cover!, ...body]) expect(existsSync(join('public', url)), `${f}: ${url}`).toBe(true);
    }
  });

  it('keeps every case study free of email addresses and sample wording', () => {
    for (const f of files) {
      const src = read(f);
      expect(src, f).not.toMatch(/@[a-z0-9-]+\.[a-z]/i);
      expect(src, f).not.toMatch(/sample project/i);
    }
  });
});
