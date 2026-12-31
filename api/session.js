import { getAuthenticatedSession, setSecurityHeaders } from './_lib/auth.js';
import { isServerStorageConfigured } from './_lib/storage.js';

export default async function handler(req, res) {
  setSecurityHeaders(res);
  const session = getAuthenticatedSession(req);
  if (!session) {
    return res.status(200).json({
      authenticated: false,
      configured: Boolean(process.env.SESSION_SECRET && process.env.ADMIN_USERNAME && (process.env.ADMIN_PASSWORD_HASH || process.env.ADMIN_PASSWORD)),
      liveStorage: isServerStorageConfigured(),
    });
  }
  return res.status(200).json({
    authenticated: true,
    username: session.username,
    liveStorage: isServerStorageConfigured(),
  });
}
