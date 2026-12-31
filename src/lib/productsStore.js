const CACHE_KEY = 'bhawani_products_cache_v1';
const GH_CFG_KEY = 'bhawani_github_cfg_v1';
const GH_TOKEN_KEY = 'bhawani_github_token_v1';

export function resolveImageSrc(src) {
  if (!src) return './images/necklace-temple-gold.jpg';
  if (src.startsWith('data:') || src.startsWith('http://') || src.startsWith('https://') || src.startsWith('./') || src.startsWith('/')) {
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

export function saveCachedProducts(products) {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(products));
  } catch {
    // Ignore storage quota errors if large data URLs are used in demo mode
  }
}

export function clearCachedProducts() {
  try {
    localStorage.removeItem(CACHE_KEY);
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
        // Prefer local preview cache if owner made local edits explicitly tagged via cache
        if (cached && localStorage.getItem('bhawani_demo_dirty') === '1') {
          return { products: cached, source: 'local-preview' };
        }
        return { products: live, source: 'products.json' };
      }
    }
  } catch {
    // Fallback to cache
  }
  return { products: cached || [], source: cached ? 'local-preview' : 'empty' };
}

export function loadSavedGitHubConfig(defaults) {
  try {
    const raw = localStorage.getItem(GH_CFG_KEY);
    const saved = raw ? JSON.parse(raw) : {};
    return { ...defaults, ...saved };
  } catch {
    return { ...defaults };
  }
}

export function saveGitHubConfig(cfg) {
  try {
    const { token: _omit, ...rest } = cfg;
    localStorage.setItem(GH_CFG_KEY, JSON.stringify(rest));
  } catch {
    // no-op
  }
}

export function loadSavedToken() {
  return sessionStorage.getItem(GH_TOKEN_KEY) || localStorage.getItem(GH_TOKEN_KEY) || '';
}

export function saveToken(token, remember) {
  sessionStorage.removeItem(GH_TOKEN_KEY);
  localStorage.removeItem(GH_TOKEN_KEY);
  if (!token) return;
  if (remember) {
    localStorage.setItem(GH_TOKEN_KEY, token);
  } else {
    sessionStorage.setItem(GH_TOKEN_KEY, token);
  }
}

export function clearToken() {
  sessionStorage.removeItem(GH_TOKEN_KEY);
  localStorage.removeItem(GH_TOKEN_KEY);
}
