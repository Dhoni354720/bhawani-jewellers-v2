import {
  checkRateLimit,
  clearFailedAttempts,
  createSessionCookie,
  getClientIp,
  recordFailedAttempt,
  setSecurityHeaders,
  verifyCredentials,
} from './_lib/auth.js';

export default async function handler(req, res) {
  setSecurityHeaders(res);
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  if (!process.env.SESSION_SECRET) {
    return res.status(503).json({
      error: 'Authentication backend is not configured yet.',
      code: 'AUTH_NOT_CONFIGURED',
    });
  }

  const ip = getClientIp(req);
  const limit = checkRateLimit(ip);
  if (!limit.allowed) {
    return res.status(429).json({
      error: `Too many failed attempts. Try again in ${limit.retryAfterSec}s.`,
      retryAfterSec: limit.retryAfterSec,
    });
  }

  const { username, password, remember } = req.body || {};
  if (!username || !password) {
    return res.status(400).json({ error: 'Username and password are required.' });
  }

  const result = verifyCredentials(username, password);
  if (result.misconfigured) {
    return res.status(503).json({
      error: 'Owner credentials are not configured on the server.',
      code: 'AUTH_NOT_CONFIGURED',
    });
  }

  if (!result.ok) {
    const info = recordFailedAttempt(ip);
    const msg = info.locked
      ? 'Account temporarily locked for 5 minutes due to repeated failed attempts.'
      : `Invalid username or password. (${info.remaining} attempt${info.remaining === 1 ? '' : 's'} remaining)`;
    return res.status(401).json({ error: msg });
  }

  clearFailedAttempts(ip);
  const cleanUser = String(username).trim();
  res.setHeader('Set-Cookie', createSessionCookie(cleanUser, Boolean(remember)));
  return res.status(200).json({ authenticated: true, username: cleanUser });
}
