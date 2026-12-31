import { clearSessionCookie, setSecurityHeaders } from './_lib/auth.js';

export default async function handler(req, res) {
  setSecurityHeaders(res);
  res.setHeader('Set-Cookie', clearSessionCookie());
  return res.status(200).json({ authenticated: false });
}
