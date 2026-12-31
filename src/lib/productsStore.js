const CACHE_KEY = 'bhawani_products_cache_v1';
const DIRTY_KEY = 'bhawani_local_dirty_v1';
const SESSION_KEY = 'bhawani_portal_session_v1';

export function resolveImageSrc(src) {
  if (!src) return './images/necklace-temple-gold.jpg';
  if (
    src.startsWith('data:') ||
    src.startsWith('http://') ||
    src.startsWith('https://') ||
    src.startsWith('./') ||
    src.startsWith('/')
  ) {
    return src;
  }
  return `./${src}`;
}

export function loadCachedProducts() {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

export function saveCachedProducts(products, markDirty = false) {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(products));
    if (markDirty) localStorage.setItem(DIRTY_KEY, '1');
  } catch {
    // Ignore storage quota errors
  }
}

export function clearCachedProducts() {
  try {
    localStorage.removeItem(CACHE_KEY);
    localStorage.removeItem(DIRTY_KEY);
  } catch {
    // no-op
  }
}

export async function loadProductsCatalog() {
  const cached = loadCachedProducts();
  try {
    const res = await fetch(`./products.json?v=${Date.now()}`, { cache: 'no-store' });
    if (res.ok) {
      const live = await res.json();
      if (Array.isArray(live) && live.length > 0) {
        if (cached && localStorage.getItem(DIRTY_KEY) === '1') {
          return { products: cached, source: 'local' };
        }
        return { products: live, source: 'live' };
      }
    }
  } catch {
    // Fallback to cached catalogue
  }
  return { products: cached || [], source: cached ? 'local' : 'empty' };
}

export function saveLocalSession(username, remember) {
  const payload = { username, exp: Date.now() + (remember ? 7 * 86400_000 : 8 * 3600_000) };
  try {
    sessionStorage.removeItem(SESSION_KEY);
    localStorage.removeItem(SESSION_KEY);
    (remember ? localStorage : sessionStorage).setItem(SESSION_KEY, JSON.stringify(payload));
  } catch {
    // no-op
  }
}

export function loadLocalSession() {
  try {
    const raw = sessionStorage.getItem(SESSION_KEY) || localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed.exp || Date.now() > parsed.exp) {
      clearLocalSession();
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function clearLocalSession() {
  try {
    sessionStorage.removeItem(SESSION_KEY);
    localStorage.removeItem(SESSION_KEY);
  } catch {
    // no-op
  }
}
