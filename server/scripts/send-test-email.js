// Sends one test email using the same mailer as the app.
// Run from the repo root:  npm run email:test -w server -- you@example.com
// In the SES sandbox the address must be verified in the SES console first.
import { mailMode, sendMail } from '../src/config/mailer.js';
import { resetPasswordEmail } from '../src/lib/emails/resetPasswordEmail.js';
import { env } from '../src/config/env.js';

const to = process.argv[2];
if (!to) {
  console.error('Usage: npm run email:test -w server -- you@example.com');
  process.exit(1);
}

const email = resetPasswordEmail({
  name: 'Test',
  link: `${env.clientUrl}/reset-password/this-is-only-a-test`,
  minutes: 30,
});

try {
  const info = await sendMail({ to, ...email, subject: `[Test] ${email.subject}` });
  if (mailMode === 'log') {
    console.log('No SES or SMTP keys found, so nothing was sent (mail mode: log).');
  } else {
    console.log(`Sent with ${mailMode}. Message id: ${info.messageId}`);
    console.log('Check the inbox, and the Spam folder too.');
  }
} catch (err) {
  console.error(`Sending failed (${mailMode}): ${err.name}: ${err.message}`);
  process.exitCode = 1;
}
