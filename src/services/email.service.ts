import nodemailer from 'nodemailer';
import { env } from '../config/env';
import { AppError } from '../middleware/errorHandler';

interface SendEmailInput {
  to: string;
  subject: string;
  html: string;
}

interface SmtpError extends Error {
  code?: string;
  responseCode?: number;
}

export class EmailService {
  private isConfigured() {
    return Boolean(env.smtp.host && env.smtp.user && env.smtp.pass && env.smtp.from);
  }

  async send(input: SendEmailInput) {
    if (!this.isConfigured()) {
      console.warn(`[email:skipped] SMTP is not configured. to=${input.to} subject="${input.subject}"`);
      return;
    }

    const transporter = nodemailer.createTransport({
      host: env.smtp.host,
      port: env.smtp.port,
      secure: env.smtp.secure,
      auth: {
        user: env.smtp.user,
        pass: env.smtp.pass
      }
    });

    try {
      await transporter.sendMail({
        from: env.smtp.from,
        to: input.to,
        subject: input.subject,
        html: input.html
      });
    } catch (error) {
      const smtpError = error as SmtpError;

      if (smtpError.code === 'EAUTH' || smtpError.responseCode === 535) {
        console.error('[email:auth-failed] SMTP username or password was rejected.');
        throw new AppError(
          503,
          'Password reset email could not be sent because SMTP authentication failed. Check SMTP_USER and SMTP_PASS.'
        );
      }

      throw error;
    }

    console.log(`[email:sent] to=${input.to} subject="${input.subject}"`);
  }
}

export const emailService = new EmailService();
