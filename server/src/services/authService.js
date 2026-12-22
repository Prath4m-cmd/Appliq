
import bcrypt from 'bcrypt';
import { env } from '../config/env.js';
import { redis } from '../config/redis.js';
import { User } from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';

const ROUNDS = env.isTest ? 4 : 12;
const DUMMY_HASH = bcrypt.hashSync('timing-equalisation-password', ROUNDS);

const SESSION_PREFIX = 'applytrack:email-verification:';

export async function registerUser({ name, email, password, sessionToken }) {
  const normalizedEmail = email.trim().toLowerCase();

  // Retrieve the temporary Redis verification session.
  const redisKey = `${SESSION_PREFIX}${sessionToken}`;
  const stored = await redis.get(redisKey);

  if (!stored) {
    throw new ApiError(
      400,
      'Verification session expired. Please verify your email again.',
      'EMAIL_NOT_VERIFIED',
    );
  }

  const session = typeof stored === 'string'
    ? JSON.parse(stored)
    : stored;

  // Ensure the OTP was successfully verified.
  if (!session.verified) {
    throw new ApiError(
      403,
      'Please verify your email before creating your account.',
      'EMAIL_NOT_VERIFIED',
    );
  }

  // Ensure the verified email matches the registration email.
  if (session.email !== normalizedEmail) {
    throw new ApiError(
      400,
      'The verified email does not match the registration email.',
      'EMAIL_MISMATCH',
    );
  }

  const existing = await User.exists({ email: normalizedEmail });

  if (existing) {
    throw new ApiError(
      409,
      'An account with this email already exists.',
      'EMAIL_TAKEN',
      [{ field: 'email', message: 'This email is already registered' }],
    );
  }

  const passwordHash = await bcrypt.hash(password, ROUNDS);

  try {
    const user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      passwordHash,
      isEmailVerified: true,
    });

    // Remove temporary verification data after account creation.
    await redis.del(redisKey);

    return user;
  } catch (err) {
    if (err?.code === 11000) {
      throw new ApiError(
        409,
        'An account with this email already exists.',
        'EMAIL_TAKEN',
        [{ field: 'email', message: 'This email is already registered' }],
      );
    }

    throw err;
  }
}

export async function authenticateUser({ email, password }) {
  const user = await User.findOne({ email }).select('+passwordHash');

  const valid = await bcrypt.compare(
    password,
    user?.passwordHash ?? DUMMY_HASH,
  );

  if (!user || !valid) {
    throw new ApiError(
      401,
      'Invalid email or password',
      'INVALID_CREDENTIALS',
    );
  }

  if (user.isEmailVerified === false) {
    throw new ApiError(
      403,
      'Please verify your email before signing in.',
      'EMAIL_NOT_VERIFIED',
    );
  }

  return user;
}
