import { anim, gsap, startScroll, stopScroll } from './motion';
import { MSG } from '../lib/contact-messages';

/* Write to me: the contact sheet. /api/contact checks for bots, enforces the limits and mails it on. */
type Turnstile = {
  render(el: Element, opts: { appearance: 'interaction-only'; theme: 'light'; action: string; sitekey: string }): string;
  getResponse(id: string): string | undefined;
  reset(id: string): void;
};
declare global { interface Window { turnstile?: Turnstile } }

const TEST_KEY = '1x00000000000000000000AA'; // Cloudflare's always-pass key: Turnstile refuses real keys on localhost

export function initWrite(): void {
  const dlg = document.querySelector<HTMLDialogElement>('.write')!, form = dlg.querySelector('form')!;
  const send = dlg.querySelector<HTMLButtonElement>('.write__send')!;
  const status = dlg.querySelector<HTMLElement>('.write__status')!, done = dlg.querySelector<HTMLElement>('.write__done')!;
  let widget: string | null = null, openedAt = 0, closing = false, blocked = false;
  function loadCheck(): void { // Turnstile only loads once someone opens the sheet
    if (widget !== null) return;
    if (!window.turnstile) {
      if (!document.getElementById('ts')) {
        const sc = document.createElement('script'); sc.id = 'ts'; sc.async = true; sc.onload = loadCheck;
        sc.onerror = () => { blocked = true; status.textContent = MSG.blocked; }; // content blockers: say so instead of "still checking" forever
        sc.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'; document.head.appendChild(sc);
      }
      return;
    }
    widget = window.turnstile.render(dlg.querySelector('.write__check')!, { appearance: 'interaction-only', theme: 'light', action: 'contact',
      sitekey: /^(localhost|127\.0\.0\.1)$/.test(location.hostname) ? TEST_KEY : form.dataset.sitekey! });
  }
  function open(e?: Event): void {
    if (e) e.preventDefault();
    if (dlg.open) return;
    form.hidden = false; done.hidden = true; status.textContent = blocked ? MSG.blocked : '';
    dlg.showModal(); openedAt = Date.now(); loadCheck();
    stopScroll();
    if (anim) gsap.fromTo(dlg, { yPercent: 100 }, { yPercent: 0, duration: .9, ease: 'open' });
  }
  function close(): void {
    if (!dlg.open || closing) return;
    function shut(): void { closing = false; dlg.close(); startScroll(); }
    if (!anim) return shut();
    closing = true; gsap.to(dlg, { yPercent: 100, duration: .5, ease: 'power2.in', onComplete: shut });
  }
  document.querySelectorAll('[data-write]').forEach((a) => a.addEventListener('click', open));
  dlg.querySelector('.write__close')!.addEventListener('click', close);
  dlg.addEventListener('cancel', (e) => { e.preventDefault(); close(); }); // Esc slides it down instead of vanishing
  dlg.addEventListener('click', (e) => { // a click on the dimmed page outside the sheet
    const r = dlg.getBoundingClientRect();
    if (e.target === dlg && (e.clientY < r.top || e.clientX < r.left || e.clientX > r.right)) close();
  });
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (send.disabled) return; // already sending: a second quick submit must not post twice
    if (blocked) { status.textContent = MSG.blocked; return; }
    const fd = new FormData(form), token = widget !== null ? window.turnstile!.getResponse(widget) : '';
    if (!token) { status.textContent = MSG.pending; return; }
    send.disabled = true; send.textContent = 'Sending…'; status.textContent = '';
    fetch('/api/contact', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({
      email: fd.get('email'), subject: fd.get('subject'), message: fd.get('message'), website: fd.get('website'),
      elapsed: Date.now() - openedAt, token }) })
      .then((r) => r.json() as Promise<{ ok: boolean; error?: string }>)
      .catch(() => ({ ok: false, error: 'send' }))
      .then((res) => {
        send.disabled = false; send.textContent = 'Send message';
        window.turnstile!.reset(widget!); // a token works once
        if (!res.ok) { status.textContent = MSG[res.error as keyof typeof MSG] || MSG.send; return; }
        done.querySelector('.write__lede')!.textContent = 'I’ll reply to ' + fd.get('email') + '.';
        form.reset(); form.hidden = true; done.hidden = false; openedAt = Date.now();
      });
  });
}
