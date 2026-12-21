import { ApiError } from '../utils/ApiError.js';

const SAFE = new Set(['GET', 'HEAD', 'OPTIONS']);

/**
 * CSRF defence-in-depth for cookie auth: state-changing requests must carry a custom header.
 * Browsers only allow custom headers cross-origin after a CORS preflight, which only our allowed origins pass.
 */
export function requireCustomHeader(req, _res, next) {
  if (SAFE.has(req.method)) return next();
  if (req.get('x-requested-with') !== 'XMLHttpRequest') {
    return next(new ApiError(403, 'Missing required request header', 'CSRF_BLOCKED'));
  }
  next();
}
