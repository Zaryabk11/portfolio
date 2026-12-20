/* What the contact sheet says for each outcome. The keys from invalid to send match the errors /api/contact returns. */
export const MSG: Record<'invalid' | 'captcha' | 'limit' | 'slow' | 'send' | 'pending' | 'blocked', string> = {
  invalid: 'Check your email address, subject and message, then send again.',
  captcha: 'The check that you’re human didn’t finish. Wait a moment and send again.',
  limit: 'I’ve reached today’s message limit. Try again tomorrow, or find me on LinkedIn.',
  slow: 'You’ve already sent me a couple of messages. Try again in an hour.',
  send: 'Your message didn’t send. Try again in a minute, or find me on LinkedIn.',
  pending: 'Still checking that you’re human. Send again in a moment.',
  blocked: 'The human check couldn’t load. Turn off content blockers for this page, or find me on LinkedIn.',
};
