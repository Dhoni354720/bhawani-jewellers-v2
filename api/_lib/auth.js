import crypto from 'node:crypto';

const COOKIE_NAME = 'bj_admin_session';
const DEFAULT_TTL_SECONDS = 60 * 60 * 8; // 8 hours
const REMEMBER_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 days

// Lightweight per-instance brute-force limiter
const attempts = new Map();
const MAX_ATTEMPTS = 5;
const LOCK_MS = 5 * 60 * 1000;

function getSecret() {
  return process.env.SESSION_SECRET || '';
}

export function getClientIp(req) {
  const fwd = req.headers['x-forwarded-for'];
  if (typeof fwd === 'string' && fwd.length > 0) return fwd.split(',')[0].trim();
  return req.socket?.remoteAddress || 'unknown';
}

export function checkRateLimit(ip) {
  const entry = attempts.get(ip);
  if (!entry) return { allowed: true };
  if (entry.lockedUntil && Date.now() < entry.lockedUntil) {
    const retryAfterSec = Math.ceil((entry.lockedUntil - Date.now()) / 1000);
    return { allowed: false, retryAfterSec };
  }
  if (entry.lockedUntil && Date.now() >= entry.lockedUntil) {
    attempts.delete(ip);
  }
  return { allowed: true };
}

export function recordFailedAttempt(ip) {
  const entry = attempts.get(ip) || { count: 0, lockedUntil: 0 };
  entry.count += 1;
  if (entry.count >= MAX_ATTEMPTS) {
    entry.lockedUntil = Date.now() + LOCK_MS;
  }
  attempts.set(ip, entry);
  return { remaining: Math.max(0, MAX_ATTEMPTS - entry.count), locked: entry.count >= MAX_ATTEMPTS };
}

export function clearFailedAttempts(ip) {
  attempts.delete(ip);
}

export function verifyCredentials(username, password) {
  const expectedUser = (process.env.ADMIN_USERNAME || '').trim();
  const expectedHash = (process.env.ADMIN_PASSWORD_HASH || '').trim(); // format: scrypt:<salt>:<hex>
  const expectedPlain = process.env.ADMIN_PASSWORD || '';

  if (!expectedUser || (!expectedHash && !expectedPlain)) {
    return { ok: false, misconfigured: true };
  }

  const userBuf = Buffer.from(String(username || '').trim().toLowerCase());
  const expectedUserBuf = Buffer.from(expectedUser.toLowerCase());
  const userMatch =
    userBuf.length === expectedUserBuf.length && crypto.timingSafeEqual(userBuf, expectedUserBuf);

  let passMatch = false;
  if (expectedHash.startsWith('scrypt:')) {
    const [, salt, hex] = expectedHash.split(':');
    if (salt && hex) {
      const derived = crypto.scryptSync(String(password || ''), salt, 64);
      const target = Buffer.from(hex, 'hex');
      passMatch = derived.length === target.length && crypto.timingSafeEqual(derived, target);
    }
  } else if (expectedPlain) {
    const pBuf = Buffer.from(String(password || ''));
    const eBuf = Buffer.from(expectedPlain);
    passMatch = pBuf.length === eBuf.length && crypto.timingSafeEqual(pBuf, eBuf);
  }

  return { ok: userMatch && passMatch, misconfigured: false };
}

function sign(payloadB64) {
  const secret = getSecret();
  return crypto.createHmac('sha256', secret).update(payloadB64).digest('base64url');
}

export function createSessionCookie(username, remember = false) {
  const ttl = remember ? REMEMBER_TTL_SECONDS : DEFAULT_TTL_SECONDS;
  const payload = {
    u: username,
    iat: Math.floor(Date.now() / 1000),
    exp: Math.floor(Date.now() / 1000) + ttl,
  };
  const payloadB64 = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = sign(payloadB64);
  const value = `${payloadB64}.${sig}`;
  const secure = process.env.NODE_ENV === 'production' ? '; Secure' : '';
  return `${COOKIE_NAME}=${value}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${ttl}${secure}`;
}

export function clearSessionCookie() {
  const secure = process.env.NODE_ENV === 'production' ? '; Secure' : '';
  return `${COOKIE_NAME}=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0${secure}`;
}

function parseCookies(cookieHeader = '') {
  const out = {};
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    out[key] = decodeURIComponent(val);
  }
  return out;
}

export function getAuthenticatedSession(req) {
  const secret = getSecret();
  if (!secret) return null;
  const cookies = parseCookies(req.headers.cookie || '');
  const token = cookies[COOKIE_NAME];
  if (!token || !token.includes('.')) return null;

  const [payloadB64, sig] = token.split('.');
  const expectedSig = sign(payloadB64);
  const sigBuf = Buffer.from(sig || '');
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }

  try {
    const payload = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8'));
    if (!payload.exp || Math.floor(Date.now() / 1000) > payload.exp) return null;
    return { username: payload.u, exp: payload.exp };
  } catch {
    return null;
  }
}

export function setSecurityHeaders(res) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Cache-Control', 'no-store');
}
