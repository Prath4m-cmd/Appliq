import { Router } from 'express';
import * as c from '../controllers/authController.js';
import { requireAuth } from '../middleware/auth.js';
import { authRateLimiter } from '../middleware/rateLimit.js';
import { validate } from '../middleware/validate.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { loginSchema, registerSchema } from '../validators/authValidators.js';

const router = Router();
router.post('/register', authRateLimiter, validate({ body: registerSchema }), asyncHandler(c.register));
router.post('/login', authRateLimiter, validate({ body: loginSchema }), asyncHandler(c.login));
router.post('/logout', c.logout);
router.get('/me', requireAuth, c.me);
export default router;
