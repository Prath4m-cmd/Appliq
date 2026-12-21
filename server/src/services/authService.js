import bcrypt from 'bcrypt';
import { env } from '../config/env.js';
import { User } from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';

const ROUNDS = env.isTest ? 4 : 12;
// Compared against when the email is unknown so response time doesn't reveal which emails exist.
const DUMMY_HASH = bcrypt.hashSync('timing-equalisation-password', ROUNDS);

export async function registerUser({ name, email, password }) {
  const existing = await User.exists({ email });
  if (existing) throw new ApiError(409, 'An account with this email already exists', 'EMAIL_TAKEN', [{ field: 'email', message: 'This email is already registered' }]);

  const passwordHash = await bcrypt.hash(password, ROUNDS);
  try {
    return await User.create({ name, email, passwordHash });
  } catch (err) {
    if (err?.code === 11000) throw new ApiError(409, 'An account with this email already exists', 'EMAIL_TAKEN', [{ field: 'email', message: 'This email is already registered' }]);
    throw err;
  }
}

export async function authenticateUser({ email, password }) {
  const user = await User.findOne({ email }).select('+passwordHash');
  const valid = await bcrypt.compare(password, user?.passwordHash ?? DUMMY_HASH);
  if (!user || !valid) throw new ApiError(401, 'Invalid email or password', 'INVALID_CREDENTIALS');
  return user;
}
