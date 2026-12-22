import { verifyEmailTransport, sendVerificationEmail } from '../services/emailService.js';
import { env } from '../config/env.js';

try {
  console.log('Checking Gmail SMTP connection...');

  await verifyEmailTransport();

  console.log('Gmail SMTP connection successful.');
  console.log('Sending test email...');

  await sendVerificationEmail(
    env.SMTP_USER,
    '123456',
  );

  console.log('Test email sent successfully.');
  console.log(`Check your inbox: ${env.SMTP_USER}`);
} catch (error) {
  console.error('Email test failed:', error.message);
  process.exitCode = 1;
}