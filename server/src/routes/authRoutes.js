import { Router } from 'express';
import * as c from '../controllers/authController.js';
import { requireAuth } from '../middleware/auth.js';
import { authRateLimiter } from '../middleware/rateLimit.js';
import { validate } from '../middleware/validate.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { loginSchema, registerSchema, sendOtpSchema, verifyOtpSchema, resendOtpSchema } from '../validators/authValidators.js';

const router = Router();
router.post(
    '/send-otp',
    authRateLimiter,
    validate({ body: sendOtpSchema }),
    asyncHandler(c.sendEmailOTP),
);

router.post(
    '/verify-otp',
    authRateLimiter,
    validate({ body: verifyOtpSchema }),
    asyncHandler(c.verifyEmailOTP),
);

router.post(
    '/resend-otp',
    authRateLimiter,
    validate({ body: resendOtpSchema }),
    asyncHandler(c.resendEmailOTP),
);


router.post('/register', authRateLimiter, validate({ body: registerSchema }), asyncHandler(c.register));
router.post('/login', authRateLimiter, validate({ body: loginSchema }), asyncHandler(c.login));
router.post('/logout', c.logout);
router.get('/me', requireAuth, c.me);
export default router;
