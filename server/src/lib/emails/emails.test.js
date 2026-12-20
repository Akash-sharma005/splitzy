import { escapeHtml } from './layout.js';
import { resetPasswordEmail } from './resetPasswordEmail.js';

describe('emails', () => {
  test('escapeHtml makes user text safe', () => {
    expect(escapeHtml('<b>"Ravi" & co\'s</b>')).toBe(
      '&lt;b&gt;&quot;Ravi&quot; &amp; co&#39;s&lt;/b&gt;',
    );
  });

  test('reset email has the link in both text and HTML, and greets by first name', () => {
    const link = 'http://localhost:5173/reset-password/abc123';
    const email = resetPasswordEmail({ name: 'Ananya Rao', link, minutes: 30 });
    expect(email.subject).toBe('Reset your Splitzy password');
    expect(email.text).toContain(link);
    expect(email.text).toContain('Hi Ananya,');
    expect(email.text).toContain('30 minutes');
    expect(email.html).toContain(`href="${link}"`);
    expect(email.html).toContain('Choose a new password');
  });

  test('a name with HTML in it cannot break the email', () => {
    const email = resetPasswordEmail({
      name: '<script>x</script>',
      link: 'http://x/r/1',
      minutes: 30,
    });
    expect(email.html).not.toContain('<script>');
  });
});
