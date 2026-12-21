import { authenticateUser, registerUser } from '../services/authService.js';
import { clearAuthCookie, setAuthCookie } from '../services/tokenService.js';
import { ok } from '../utils/response.js';

export async function register(req, res) {
  const user = await registerUser(req.valid.body);
  setAuthCookie(res, user._id);
  ok(res, { user }, 201);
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
