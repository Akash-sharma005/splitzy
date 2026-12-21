// Sends one test email using the same mailer as the app.
// Run from the repo root:  npm run email:test -w server -- you@example.com [reset|welcome]
// In the SES sandbox the address must be verified in the SES console first.
import { mailMode, sendMail } from '../src/config/mailer.js';
import { resetPasswordEmail } from '../src/lib/emails/resetPasswordEmail.js';
import { welcomeEmail } from '../src/lib/emails/welcomeEmail.js';
import { env } from '../src/config/env.js';

const to = process.argv[2];
const kind = process.argv[3] || 'reset';
if (!to) {
  console.error('Usage: npm run email:test -w server -- you@example.com [reset|welcome]');
  process.exit(1);
}

const email =
  kind === 'welcome'
    ? welcomeEmail({ name: 'Test User', appUrl: env.clientUrl })
    : resetPasswordEmail({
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
