import mongoose from 'mongoose';
import { User } from '../models/User.js';
import { verifyToken } from '../services/tokenService.js';
import { ApiError } from '../utils/ApiError.js';
import { AUTH_COOKIE } from '../utils/constants.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const requireAuth = asyncHandler(async (req, _res, next) => {
  const token = req.cookies?.[AUTH_COOKIE];
  if (!token) throw new ApiError(401, 'Authentication required', 'UNAUTHENTICATED');

  let payload;
  try {
    payload = verifyToken(token);
  } catch {
    throw new ApiError(401, 'Your session is invalid or has expired. Please sign in again.', 'INVALID_SESSION');
  }
  if (!mongoose.isValidObjectId(payload.sub)) throw new ApiError(401, 'Invalid session', 'INVALID_SESSION');

  const user = await User.findById(payload.sub);
  if (!user) throw new ApiError(401, 'Account no longer exists', 'INVALID_SESSION');
  req.user = user;
  next();
});
