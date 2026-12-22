import { button, emailColors as C, emailLayout, escapeHtml } from './layout.js';

/** The short email a new user gets right after signing up: subject + plain text + HTML. */
export function welcomeEmail({ name, appUrl }) {
  const firstName =
    String(name || '')
      .trim()
      .split(/\s+/)[0] || 'there';
  const dashboard = `${appUrl}/dashboard`;
  const line =
    'Split bills with your flatmates, trips and friends, and settle up with UPI in one tap.';

  const text = [
    `Hi ${firstName}, welcome to Splitzy!`,
    '',
    line,
    '',
    `Explore Splitzy: ${dashboard}`,
    '',
    'Team Splitzy',
  ].join('\n');

  const html = emailLayout({
    preheader: line,
    heading: `Welcome, ${firstName}! 👋`,
    bodyHtml: `
      <p style="margin:0 0 28px;">${escapeHtml(line)}</p>
      <p style="margin:0 0 28px;">${button('Explore Splitzy', dashboard)}</p>
      <p style="margin:0;color:${C.muted};font-size:14px;">Team Splitzy</p>`,
  });

  return { subject: `Welcome to Splitzy, ${firstName}!`, text, html };
}
