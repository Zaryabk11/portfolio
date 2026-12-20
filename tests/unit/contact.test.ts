import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import worker from '../../api/contact.js';

const fakeKV = () => {
  const m = new Map<string, string>();
  return { get: async (k: string) => m.get(k) ?? null, put: async (k: string, v: string, _opts?: unknown) => void m.set(k, v) };
};

const SITEVERIFY = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';
const RESEND = 'https://api.resend.com/emails';
const goodForm = { email: 'a@b.co', subject: 'Hi', message: 'Hello there', website: '', elapsed: 5000, token: 't' };

let env: Record<string, unknown>;
let siteverify: Record<string, unknown>;
let resendStatus: number;
let fetchMock: ReturnType<typeof vi.fn>;

beforeEach(() => {
  env = {
    TURNSTILE_SECRET: 's', TO_EMAIL: 'owner@test.invalid', RESEND_API_KEY: 'k',
    TURNSTILE_HOSTNAMES: 'site.test', DAILY_LIMIT: '20', HOURLY_PER_SENDER: '2', LIMITS: fakeKV(),
  };
  siteverify = { success: true, hostname: 'site.test', action: 'contact' };
  resendStatus = 200;
  fetchMock = vi.fn(async (url: string) =>
    url === SITEVERIFY ? Response.json(siteverify) : new Response('{}', { status: resendStatus }));
  vi.stubGlobal('fetch', fetchMock);
});
afterEach(() => vi.unstubAllGlobals());

const resendCalls = () => fetchMock.mock.calls.filter(([u]) => u === RESEND);

const post = (form: unknown = {}, { path = '/api/contact', method = 'POST', origin = 'https://site.test' as string | null, raw }: { path?: string; method?: string; origin?: string | null; raw?: string } = {}) => {
  const headers: Record<string, string> = { 'cf-connecting-ip': '1.2.3.4' };
  if (origin) headers.origin = origin;
  const init: RequestInit = { method, headers };
  if (method !== 'GET') init.body = raw ?? JSON.stringify({ ...goodForm, ...(form as object) });
  return worker.fetch(new Request('https://site.test' + path, init), env);
};

const expectErr = async (res: Response, status: number, error: string) => {
  expect(res.status).toBe(status);
  expect(await res.json()).toEqual({ ok: false, error });
};

describe('routing and origin', () => {
  it('404s an unknown path', async () => expect((await post({}, { path: '/x' })).status).toBe(404));
  it('405s a GET', async () => expectErr(await post({}, { method: 'GET' }), 405, 'method'));
  it('403s a missing origin', async () => expectErr(await post({}, { origin: null }), 403, 'origin'));
  it('403s a foreign origin', async () => expectErr(await post({}, { origin: 'https://evil.test' }), 403, 'origin'));
  it('400s a non-JSON body', async () => expectErr(await post({}, { raw: 'not json' }), 400, 'invalid'));
});

describe('bot traps', () => {
  it('pretends success when the honeypot is filled', async () => {
    const res = await post({ website: 'x' });
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true });
    expect(resendCalls()).toHaveLength(0);
  });
  it('pretends success when the form is sent too fast', async () => {
    const res = await post({ elapsed: 1000 });
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true });
    expect(resendCalls()).toHaveLength(0);
  });
});

describe('validation', () => {
  it('rejects a bad email', async () => expectErr(await post({ email: 'nope' }), 400, 'invalid'));
  it('rejects a 151 char subject', async () => expectErr(await post({ subject: 'a'.repeat(151) }), 400, 'invalid'));
  it('rejects a one char message', async () => expectErr(await post({ message: 'a' }), 400, 'invalid'));
});

describe('captcha', () => {
  it('403s when siteverify fails', async () => {
    siteverify = { success: false };
    await expectErr(await post(), 403, 'captcha');
  });
  it('403s a token from another hostname', async () => {
    siteverify = { success: true, hostname: 'evil.test', action: 'contact' };
    await expectErr(await post(), 403, 'captcha');
  });
  it('403s a token from another action', async () => {
    siteverify = { success: true, hostname: 'site.test', action: 'other' };
    await expectErr(await post(), 403, 'captcha');
  });
  it('skips the action check for the Turnstile testing key', async () => {
    siteverify = { success: true, hostname: 'site.test', action: 'other', metadata: { result_with_testing_key: true } };
    expect((await post()).status).toBe(200);
  });
});

describe('limits', () => {
  it('429s the third send from one IP in an hour', async () => {
    expect((await post()).status).toBe(200);
    expect((await post()).status).toBe(200);
    await expectErr(await post(), 429, 'slow');
  });
  it('429s once the daily cap is reached', async () => {
    await (env.LIMITS as ReturnType<typeof fakeKV>).put('day:' + new Date().toISOString().slice(0, 10), '20');
    await expectErr(await post(), 429, 'limit');
  });
});

describe('send', () => {
  it('502s when Resend fails', async () => {
    resendStatus = 500;
    await expectErr(await post(), 502, 'send');
  });
  it('sends the mail on the happy path without leaking the owner address', async () => {
    const res = await post();
    expect(res.status).toBe(200);
    const text = await res.text();
    expect(JSON.parse(text)).toEqual({ ok: true });
    expect(text).not.toContain('owner@test.invalid');
    const [, init] = resendCalls()[0];
    expect(JSON.parse(init.body)).toMatchObject({
      from: 'Portfolio contact <onboarding@resend.dev>',
      to: ['owner@test.invalid'],
      reply_to: 'a@b.co',
      subject: 'Portfolio: Hi',
    });
  });
  it('strips newlines from the subject', async () => {
    await post({ subject: 'Hi\r\nBcc: x' });
    expect(JSON.parse(resendCalls()[0][1].body).subject).toBe('Portfolio: Hi Bcc: x');
  });
});
