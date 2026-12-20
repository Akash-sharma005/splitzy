import { button, emailColors as C, emailLayout, escapeHtml } from './layout.js';

/** The "reset your password" email, as subject + plain text + HTML. */
export function resetPasswordEmail({ name, link, minutes }) {
  const firstName =
    String(name || '')
      .trim()
      .split(/\s+/)[0] || 'there';

  const text = [
    `Hi ${firstName},`,
    '',
    'Someone asked to reset your Splitzy password. If it was you, open this link:',
    link,
    '',
    `The link works once and expires in ${minutes} minutes.`,
    "If you didn't ask for this, you can ignore this email. Your password stays the same.",
  ].join('\n');

  const html = emailLayout({
    preheader: `Your reset link works once and expires in ${minutes} minutes.`,
    heading: 'Reset your password',
    bodyHtml: `
      <p style="margin:0 0 16px;">Hi ${escapeHtml(firstName)},</p>
      <p style="margin:0 0 24px;">Someone asked to reset your Splitzy password. If it was you, tap the button below to choose a new one.</p>
      <p style="margin:0 0 24px;">${button('Choose a new password', link)}</p>
      <p style="margin:0 0 16px;color:${C.muted};font-size:13px;">The link works once and expires in ${minutes} minutes. If the button doesn't work, copy this link into your browser:<br><a href="${escapeHtml(link)}" style="color:${C.cobalt};word-break:break-all;">${escapeHtml(link)}</a></p>
      <p style="margin:0;color:${C.muted};font-size:13px;">Didn't ask for this? You can ignore this email. Your password stays the same.</p>`,
  });

  return { subject: 'Reset your Splitzy password', text, html };
}
