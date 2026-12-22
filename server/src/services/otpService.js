
import bcrypt from 'bcrypt';
import { randomBytes, randomInt } from 'node:crypto';
import { env } from '../config/env.js';
import { redis } from '../config/redis.js';
import { User } from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';
import { sendVerificationEmail } from './emailService.js';

const ROUNDS = env.isTest ? 4 : 12;
const OTP_EXPIRY_SECONDS = 10 * 60;
const MAX_ATTEMPTS = 5;

const SESSION_PREFIX = 'applytrack:email-verification:';

function generateOTP() {
    return randomInt(100000, 1000000).toString();
}

export async function sendOTP(email) {
    const normalizedEmail = email.trim().toLowerCase();

    const existingUser = await User.exists({
        email: normalizedEmail,
    });

    if (existingUser) {
        throw new ApiError(
            409,
            'An account with this email already exists.',
            'EMAIL_TAKEN',
        );
    }

    const sessionToken = randomBytes(32).toString('hex');
    const otp = generateOTP();
    const otpHash = await bcrypt.hash(otp, ROUNDS);

    const session = {
        email: normalizedEmail,
        otpHash,
        attempts: 0,
        verified: false,
        lastSentAt: Date.now(),
    };

    const redisKey = `${SESSION_PREFIX}${sessionToken}`;

    await redis.set(
        redisKey,
        JSON.stringify(session),
        { ex: OTP_EXPIRY_SECONDS },
    );

    try {
        await sendVerificationEmail(normalizedEmail, otp);
    } catch (error) {
        await redis.del(redisKey);
        throw error;
    }

    return {
        sessionToken,
        email: normalizedEmail,
        expiresIn: OTP_EXPIRY_SECONDS,
    };
}


export async function verifyOTP({ sessionToken, otp }) {
    const redisKey = `${SESSION_PREFIX}${sessionToken}`;

    const stored = await redis.get(redisKey);

    if (!stored) {
        throw new ApiError(
            400,
            'Verification session expired. Please request a new OTP.',
            'OTP_EXPIRED',
        );
    }

    const session =
        typeof stored === 'string' ? JSON.parse(stored) : stored;

    if (session.verified) {
        throw new ApiError(
            409,
            'This email has already been verified.',
            'EMAIL_ALREADY_VERIFIED',
        );
    }

    const valid = await bcrypt.compare(otp, session.otpHash);

    const remainingTTL = await redis.ttl(redisKey);

    if (remainingTTL <= 0) {
        await redis.del(redisKey);

        throw new ApiError(
            400,
            'Verification session expired. Please request a new OTP.',
            'OTP_EXPIRED',
        );
    }

    if (!valid) {
        session.attempts += 1;

        if (session.attempts >= MAX_ATTEMPTS) {
            await redis.del(redisKey);

            throw new ApiError(
                429,
                'Too many incorrect attempts. Please request a new OTP.',
                'OTP_ATTEMPTS_EXCEEDED',
            );
        }

        await redis.set(
            redisKey,
            JSON.stringify(session),
            { ex: remainingTTL },
        );

        throw new ApiError(
            400,
            `Incorrect OTP. ${MAX_ATTEMPTS - session.attempts} attempts remaining.`,
            'INVALID_OTP',
        );
    }

    session.verified = true;
    session.verifiedAt = Date.now();

    await redis.set(
        redisKey,
        JSON.stringify(session),
        { ex: remainingTTL },
    );

    return {
        email: session.email,
        verified: true,
    };
}


const RESEND_COOLDOWN_SECONDS = 60;

export async function resendOTP(sessionToken) {
  const redisKey = `${SESSION_PREFIX}${sessionToken}`;

  const stored = await redis.get(redisKey);

  if (!stored) {
    throw new ApiError(
      400,
      'Verification session expired. Please start registration again.',
      'OTP_EXPIRED',
    );
  }

  const session =
    typeof stored === 'string' ? JSON.parse(stored) : stored;

  if (session.verified) {
    throw new ApiError(
      409,
      'This email has already been verified.',
      'EMAIL_ALREADY_VERIFIED',
    );
  }

  const elapsedSeconds = Math.floor(
    (Date.now() - session.lastSentAt) / 1000,
  );

  if (elapsedSeconds < RESEND_COOLDOWN_SECONDS) {
    throw new ApiError(
      429,
      `Please wait ${RESEND_COOLDOWN_SECONDS - elapsedSeconds} seconds before requesting another OTP.`,
      'OTP_RESEND_COOLDOWN',
    );
  }

  const otp = generateOTP();
  const otpHash = await bcrypt.hash(otp, ROUNDS);

  // Replace the old OTP and reset its expiry and attempts.
  session.otpHash = otpHash;
  session.attempts = 0;
  session.lastSentAt = Date.now();

  await redis.set(
    redisKey,
    JSON.stringify(session),
    { ex: OTP_EXPIRY_SECONDS },
  );

  try {
    await sendVerificationEmail(session.email, otp);
  } catch (error) {
    await redis.del(redisKey);
    throw error;
  }

  return {
    email: session.email,
    expiresIn: OTP_EXPIRY_SECONDS,
    resendCooldown: RESEND_COOLDOWN_SECONDS,
  };
}

