import nodemailer from 'nodemailer';
import { decrypt } from './crypto';
import { list } from './json';
import { logger } from './logger';
import { prisma } from './prisma';

interface Mail {
  to?: string | string[];
  subject: string;
  text: string;
  replyTo?: string;
}

/** Returns false (and logs) when SMTP is not configured or delivery fails. */
export async function sendMail(mail: Mail): Promise<boolean> {
  const config = await prisma.notificationSetting.findUnique({ where: { id: 'default' } });
  const to = mail.to ?? list<string>(config?.recipients);
  if (!config?.smtpHost || !config.fromAddress || to.length === 0) {
    logger.warn('Email not sent: SMTP or recipients are not configured');
    return false;
  }
  try {
    const transport = nodemailer.createTransport({
      host: config.smtpHost,
      port: config.smtpPort,
      secure: config.smtpSecure,
      requireTLS: !config.smtpSecure,
      auth: config.smtpUser
        ? { user: config.smtpUser, pass: config.smtpPassEnc ? decrypt(config.smtpPassEnc) : '' }
        : undefined,
    });
    await transport.sendMail({ from: config.fromAddress, ...mail, to });
    return true;
  } catch (err) {
    logger.error({ err }, 'Email delivery failed');
    return false;
  }
}
