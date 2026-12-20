// Contact form endpoint. Static files in ./spike are served before this runs; anything else lands here.
// Order of checks: shape of the request, bot traps, Cloudflare Turnstile, send limits, then Resend mails the owner.
// The owner's address lives only in the TO_EMAIL secret, never in the page.

const EMAIL = /^[^\s@<>]{1,64}@[^\s@<>]{1,255}\.[a-z]{2,}$/i;
const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

export default {
  async fetch(req, env) {
    if (new URL(req.url).pathname !== '/api/contact') return new Response('Not found', { status: 404 });
    if (req.method !== 'POST') return json({ ok: false, error: 'method' }, 405);
    if (req.headers.get('origin') !== new URL(req.url).origin) return json({ ok: false, error: 'origin' }, 403);   // only the site's own form

    let f;
    try { f = await req.json(); } catch { return json({ ok: false, error: 'invalid' }, 400); }
    const email = String(f.email || '').trim();
    const subject = String(f.subject || '').replace(/[\r\n]+/g, ' ').trim();
    const message = String(f.message || '').trim();

    // A filled hidden field or a form sent within 3s of opening is a script. Answer "sent" so it learns nothing.
    if (f.website || !(Number(f.elapsed) >= 3000)) return json({ ok: true });
    if (email.length > 254 || !EMAIL.test(email) || !subject || subject.length > 150 || message.length < 2 || message.length > 5000)
      return json({ ok: false, error: 'invalid' }, 400);

    const ip = req.headers.get('cf-connecting-ip') || 'local';
    const check = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST', body: new URLSearchParams({ secret: env.TURNSTILE_SECRET, response: String(f.token || ''), remoteip: ip }),
    }).then((r) => r.json()).catch(() => ({ success: false }));
    // The token must come from our own page (hostname) and our own form (action). Turnstile's test key reports
    // hostname example.com and no action, so those two checks are skipped for it; a real key never sets that flag.
    const testKey = !!(check.metadata && check.metadata.result_with_testing_key);
    const hosts = String(env.TURNSTILE_HOSTNAMES || '').split(',').map((h) => h.trim()).filter(Boolean);
    if (!check.success || !hosts.includes(check.hostname) || (!testKey && check.action !== 'contact')) return json({ ok: false, error: 'captcha' }, 403);

    // shortcut: KV counters are eventually consistent, so a burst can slip a few messages past the cap;
    // Resend's free plan (100/day) is the hard stop behind it. Move to a Durable Object if that ever matters.
    const now = new Date().toISOString(), dayKey = 'day:' + now.slice(0, 10), hourKey = 'ip:' + ip + ':' + now.slice(0, 13);
    const [day, hour] = (await Promise.all([env.LIMITS.get(dayKey), env.LIMITS.get(hourKey)])).map(Number);
    if (day >= Number(env.DAILY_LIMIT)) return json({ ok: false, error: 'limit' }, 429);
    if (hour >= Number(env.HOURLY_PER_SENDER)) return json({ ok: false, error: 'slow' }, 429);
    await Promise.all([
      env.LIMITS.put(dayKey, String(day + 1), { expirationTtl: 2 * 86400 }),
      env.LIMITS.put(hourKey, String(hour + 1), { expirationTtl: 2 * 3600 }),
    ]);

    const sent = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { authorization: 'Bearer ' + env.RESEND_API_KEY, 'content-type': 'application/json' },
      body: JSON.stringify({
        from: 'Portfolio contact <onboarding@resend.dev>',
        to: [env.TO_EMAIL],
        reply_to: email,
        subject: 'Portfolio: ' + subject,
        text: 'From: ' + email + '\n\n' + message,
      }),
    }).catch(() => null);
    if (!sent || !sent.ok) return json({ ok: false, error: 'send' }, 502);
    return json({ ok: true });
  },
};
