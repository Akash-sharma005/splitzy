import nodemailer from 'nodemailer';
import { env } from './env.js';
import { logger } from '../lib/logger.js';

// Without SMTP_HOST (dev/test) emails are serialised to JSON and logged instead of sent.
const transport = env.smtp.host
  ? nodemailer.createTransport({
      host: env.smtp.host,
      port: env.smtp.port,
      secure: env.smtp.port === 465,
      auth: env.smtp.user ? { user: env.smtp.user, pass: env.smtp.pass } : undefined,
    })
  : nodemailer.createTransport({ jsonTransport: true });

export async function sendMail({ to, subject, text, html }) {
  const info = await transport.sendMail({ from: env.smtp.from, to, subject, text, html });
  if (!env.smtp.host) logger.debug({ to, subject }, 'Email (not sent, no SMTP configured)');
  return info;
}
