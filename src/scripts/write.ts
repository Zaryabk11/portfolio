import { anim, gsap, startScroll, stopScroll } from './motion';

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
  let widget: string | null = null;
  function loadCheck(): void { // Turnstile only loads once someone opens the sheet
    if (widget !== null) return;
    if (!window.turnstile) {
      if (!document.getElementById('ts')) {
        const sc = document.createElement('script'); sc.id = 'ts'; sc.async = true; sc.onload = loadCheck;
        sc.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'; document.head.appendChild(sc);
      }
      return;
    }
    widget = window.turnstile.render(dlg.querySelector('.write__check')!, { appearance: 'interaction-only', theme: 'light', action: 'contact',
      sitekey: /^(localhost|127\.0\.0\.1)$/.test(location.hostname) ? TEST_KEY : form.dataset.sitekey! });
  }
}
