import nodemailer from 'nodemailer';
import { env } from './env.js';
import { logger } from '../lib/logger.js';

/**
 * How emails leave the app. Picked once at start-up:
 *  - 'ses'  : Amazon SES, when AWS_SES_ACCESS_KEY_ID and AWS_SES_SECRET_ACCESS_KEY are set.
 *  - 'smtp' : any SMTP server, when SMTP_HOST is set (and SES keys are not).
 *  - 'log'  : nothing is sent; the email is only logged. Used in tests and whenever no
 *             keys are set, so local dev never sends real mail by accident.
 */
async function buildTransport() {
  if (env.isTest)
    return { mode: 'log', transport: nodemailer.createTransport({ jsonTransport: true }) };

  if (env.ses.accessKeyId && env.ses.secretAccessKey) {
    // Loaded only when SES is used, so the app still starts without the AWS package.
    const { SESClient, SendRawEmailCommand } = await import('@aws-sdk/client-ses');
    const ses = new SESClient({
      region: env.ses.region,
      credentials: { accessKeyId: env.ses.accessKeyId, secretAccessKey: env.ses.secretAccessKey },
      // Never wait forever on AWS: a stuck request fails after 10 s and gets logged.
      // Without throwOnRequestTimeout the AWS client only prints a warning and keeps waiting.
      requestHandler: {
        connectionTimeout: 5000,
        requestTimeout: 10000,
        throwOnRequestTimeout: true,
      },
      maxAttempts: 2,
    });
    // Nodemailer only writes the email here. We hand it to Amazon ourselves, with the same request
    // as always: Nodemailer's own SES sending needs another AWS package.
    const writer = nodemailer.createTransport({ streamTransport: true, buffer: true });
    return {
      mode: 'ses',
      transport: {
        async sendMail(email) {
          const { message, envelope } = await writer.sendMail(email);
          const { MessageId } = await ses.send(
            new SendRawEmailCommand({
              Source: envelope.from,
              Destinations: envelope.to,
              RawMessage: { Data: message },
            }),
          );
          return { envelope, messageId: MessageId };
        },
      },
    };
  }

  if (env.smtp.host) {
    return {
      mode: 'smtp',
      transport: nodemailer.createTransport({
        host: env.smtp.host,
        port: env.smtp.port,
        secure: env.smtp.port === 465,
        auth: env.smtp.user ? { user: env.smtp.user, pass: env.smtp.pass } : undefined,
      }),
    };
  }

  return { mode: 'log', transport: nodemailer.createTransport({ jsonTransport: true }) };
}

const { mode, transport } = await buildTransport();

/** 'ses' | 'smtp' | 'log'. When it is 'log', no email really goes out. */
export const mailMode = mode;

if (!env.isTest) {
  logger.info(
    mode === 'ses' ? { mailMode: mode, region: env.ses.region } : { mailMode: mode },
    mode === 'log'
      ? 'Emails will be printed, not sent (no SES or SMTP keys)'
      : 'Email sending is on',
  );
}

export async function sendMail({ to, subject, text, html }) {
  const info = await transport.sendMail({
    from: env.mailFrom,
    to: { name: '', address: to }, // as it is: never read as a list of addresses
    subject,
    text,
    html,
  });
  if (mode === 'log') logger.debug({ to, subject }, 'Email (not sent, no SES or SMTP configured)');
  else logger.info({ to, subject, messageId: info.messageId, mailMode: mode }, 'Email sent');
  return info;
}
