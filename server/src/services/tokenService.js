import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { AUTH_COOKIE } from '../utils/constants.js';

export function buildCookieOptions({ isProd, sameSite, days }) {
  return {
    httpOnly: true,
    secure: isProd || sameSite === 'none', // SameSite=None requires Secure
    sameSite,
    path: '/',
    maxAge: days * 24 * 60 * 60 * 1000,
  };
}

const cookieOptions = () => buildCookieOptions({ isProd: env.isProd, sameSite: env.COOKIE_SAMESITE, days: env.SESSION_DAYS });

export const signToken = (userId) =>
  jwt.sign({ sub: String(userId) }, env.JWT_SECRET, { algorithm: 'HS256', expiresIn: `${env.SESSION_DAYS}d` });

export const verifyToken = (token) => jwt.verify(token, env.JWT_SECRET, { algorithms: ['HS256'] });

export function setAuthCookie(res, userId) {
  res.cookie(AUTH_COOKIE, signToken(userId), cookieOptions());
}

export function clearAuthCookie(res) {
  const { maxAge, ...opts } = cookieOptions();
  res.clearCookie(AUTH_COOKIE, opts);
}
