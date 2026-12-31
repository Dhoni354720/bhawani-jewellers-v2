// Server-side catalog persistence layer (credentials stay strictly in server environment variables).

const API_BASE = 'https://api.github.com';

function encodePath(path) {
  return path
    .replace(/^\/+/, '')
    .split('/')
    .map(encodeURIComponent)
    .join('/');
}

function getRepoConfig() {
  const token = process.env.GITHUB_TOKEN || '';
  const owner = process.env.GITHUB_OWNER || '';
  const repo = process.env.GITHUB_REPO || '';
  const branch = process.env.GITHUB_BRANCH || 'main';
  const productsPath = process.env.GITHUB_PRODUCTS_PATH || 'public/products.json';
  const imagesDir = process.env.GITHUB_IMAGES_DIR || 'public/images';
  if (!token || !owner || !repo) return null;
  return { token, owner, repo, branch, productsPath, imagesDir };
}

function headers(token) {
  return {
    Authorization: `Bearer ${token}`,
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
    'Content-Type': 'application/json',
  };
}

export function isServerStorageConfigured() {
  return Boolean(getRepoConfig());
}

export async function getRepoFile(cfg, path) {
  const url = `${API_BASE}/repos/${encodeURIComponent(cfg.owner)}/${encodeURIComponent(cfg.repo)}/contents/${encodePath(path)}?ref=${encodeURIComponent(cfg.branch)}`;
  const res = await fetch(url, { headers: headers(cfg.token) });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`Storage read error (${res.status})`);
  const data = await res.json();
  return {
    sha: data.sha,
    content: data.content ? Buffer.from(data.content, 'base64').toString('utf8') : '',
  };
}

export async function readProductsFromStorage() {
  const cfg = getRepoConfig();
  if (!cfg) throw new Error('Server storage environment variables are not configured.');
  const file = await getRepoFile(cfg, cfg.productsPath);
  if (!file) return [];
  const parsed = JSON.parse(file.content);
  return Array.isArray(parsed) ? parsed : [];
}

export async function uploadProductImage(fileName, base64Content, label) {
  const cfg = getRepoConfig();
  if (!cfg) throw new Error('Server storage environment variables are not configured.');
  const fullPath = `${cfg.imagesDir.replace(/\/+$/, '')}/${fileName}`;
  const existing = await getRepoFile(cfg, fullPath);
  const body = {
    message: `Upload ornament image: ${label}`,
    content: base64Content,
    branch: cfg.branch,
  };
  if (existing?.sha) body.sha = existing.sha;

  const url = `${API_BASE}/repos/${encodeURIComponent(cfg.owner)}/${encodeURIComponent(cfg.repo)}/contents/${encodePath(fullPath)}`;
  const res = await fetch(url, {
    method: 'PUT',
    headers: headers(cfg.token),
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`Image upload error (${res.status})`);
  return `images/${fileName}`;
}

export async function removeProductImage(imageRelPath, label) {
  const cfg = getRepoConfig();
  if (!cfg) return;
  const cleanName = String(imageRelPath || '').split('/').pop();
  if (!cleanName || cleanName === 'bhawani-logo.jpg') return;
  const fullPath = `${cfg.imagesDir.replace(/\/+$/, '')}/${cleanName}`;
  const existing = await getRepoFile(cfg, fullPath);
  if (!existing) return;

  const url = `${API_BASE}/repos/${encodeURIComponent(cfg.owner)}/${encodeURIComponent(cfg.repo)}/contents/${encodePath(fullPath)}`;
  await fetch(url, {
    method: 'DELETE',
    headers: headers(cfg.token),
    body: JSON.stringify({
      message: `Remove image for deleted ornament: ${label}`,
      sha: existing.sha,
      branch: cfg.branch,
    }),
  });
}

export async function writeProductsToStorage(products, message) {
  const cfg = getRepoConfig();
  if (!cfg) throw new Error('Server storage environment variables are not configured.');
  const existing = await getRepoFile(cfg, cfg.productsPath);
  const content = Buffer.from(JSON.stringify(products, null, 2) + '\n', 'utf8').toString('base64');
  const body = {
    message: message || 'Update catalogue via Owner Portal',
    content,
    branch: cfg.branch,
  };
  if (existing?.sha) body.sha = existing.sha;

  const url = `${API_BASE}/repos/${encodeURIComponent(cfg.owner)}/${encodeURIComponent(cfg.repo)}/contents/${encodePath(cfg.productsPath)}`;
  const res = await fetch(url, {
    method: 'PUT',
    headers: headers(cfg.token),
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`Catalogue save error (${res.status})`);
  return await res.json();
}
