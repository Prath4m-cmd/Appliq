import { authenticateUser, registerUser } from '../services/authService.js';
import { clearAuthCookie, setAuthCookie } from '../services/tokenService.js';
import { ok } from '../utils/response.js';
import { sendOTP, verifyOTP, resendOTP } from '../services/otpService.js';

export async function register(req, res) {
  const user = await registerUser(req.valid.body);

  ok(res, { user }, 201);
}


export async function sendEmailOTP(req, res) {
  const result = await sendOTP(req.valid.body.email);

  ok(
    res,
    {
      message: 'Verification code sent successfully.',
      email: result.email,
      sessionToken: result.sessionToken,
      expiresIn: result.expiresIn,
    },
    200,
  );
}


export async function verifyEmailOTP(req, res) {
  const result = await verifyOTP(req.valid.body);

  ok(
    res,
    {
      message: 'Email verified successfully.',
      email: result.email,
      verified: result.verified,
    },
  );
}


export async function resendEmailOTP(req, res) {
  const result = await resendOTP(req.valid.body.sessionToken);

  ok(res, {
    message: 'A new verification code has been sent.',
    email: result.email,
    expiresIn: result.expiresIn,
    resendCooldown: result.resendCooldown,
  });
}



export async function login(req, res) {
  const user = await authenticateUser(req.valid.body);
  setAuthCookie(res, user._id);
  ok(res, { user });
}

export function logout(_req, res) {
  clearAuthCookie(res);
  ok(res, { message: 'Signed out' });
}

export function me(req, res) {
  ok(res, { user: req.user });
}
