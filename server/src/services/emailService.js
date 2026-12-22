import nodemailer from 'nodemailer';
import { env } from '../config/env.js';

let transporter;

function getTransporter() {
  if (!env.SMTP_USER || !env.SMTP_PASS) {
    throw new Error('SMTP_USER and SMTP_PASS must be configured in server/.env');
  }

  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: env.SMTP_HOST,
      port: env.SMTP_PORT,
      secure: env.SMTP_SECURE,
      auth: {
        user: env.SMTP_USER,
        pass: env.SMTP_PASS,
      },
    });
  }

  return transporter;
}

export async function sendVerificationEmail(to, otp) {
  const mailer = getTransporter();

  return mailer.sendMail({
    from: env.EMAIL_FROM || `ApplyTrack <${env.SMTP_USER}>`,
    to,
    subject: 'Verify your ApplyTrack email address',
    text: `Your ApplyTrack verification code is ${otp}. It expires in 10 minutes. Do not share this code with anyone.`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 520px; margin: 30px auto; padding: 28px; border: 1px solid #e5e7eb; border-radius: 12px;">
        <h1 style="color: #2563eb; margin-bottom: 8px;">ApplyTrack</h1>
        <h2 style="color: #111827;">Verify your email address</h2>
        <p style="color: #4b5563;">Thanks for creating an ApplyTrack account. Enter this verification code to continue:</p>
        <div style="margin: 28px 0; padding: 18px; background: #f3f4f6; border-radius: 8px; text-align: center;">
          <span style="font-size: 32px; font-weight: bold; letter-spacing: 10px; color: #111827;">${otp}</span>
        </div>
        <p style="color: #4b5563;">This code expires in <strong>10 minutes</strong>.</p>
        <p style="color: #6b7280; font-size: 13px;">If you did not request this code, you can safely ignore this email. Never share your verification code with anyone.</p>
      </div>
    `,
  });
}

export async function verifyEmailTransport() {
  const mailer = getTransporter();
  return mailer.verify();
}