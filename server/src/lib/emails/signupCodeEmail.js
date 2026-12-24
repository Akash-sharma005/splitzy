import { emailColors as C, emailLayout, escapeHtml } from './layout.js';

/**
 * The code that shows an email address is yours. Nothing the person typed is in it, so nobody
 * can use it to send their own words to a stranger.
 */
export function signupCodeEmail({ code, minutes }) {
  const text = [
    `Your Splitzy code is ${code}`,
    '',
    `Type it on the signup page. It works for ${minutes} minutes.`,
    '',
    "Didn't sign up? You can ignore this email. Never share this code with anyone.",
  ].join('\n');

  const html = emailLayout({
    preheader: `${code} is your code. It works for ${minutes} minutes.`,
    heading: 'Confirm your email',
    bodyHtml: `
      <p style="margin:0 0 20px;">Type this code on the signup page:</p>
      <p style="margin:0 0 20px;padding:18px 12px;background:${C.bg};border:1px solid ${C.line};border-radius:12px;text-align:center;font-family:'JetBrains Mono',Menlo,Consolas,monospace;font-size:34px;font-weight:700;letter-spacing:8px;">${escapeHtml(code)}</p>
      <p style="margin:0 0 16px;">It works for ${minutes} minutes.</p>
      <p style="margin:0;color:${C.muted};font-size:13px;">Didn't sign up? You can ignore this email. Never share this code with anyone.</p>`,
  });

  return { subject: 'Your Splitzy code', text, html }; // no code here: subjects go in our logs
}
