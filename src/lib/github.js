// GitHub Contents API helper for serverless CMS operations directly from /admin.
// Uses only the owner's Personal Access Token stored locally on their device.

const API_BASE = 'https://api.github.com';

function encodePath(path) {
  return path
    .replace(/^\/+/, '')
    .split('/')
    .map(encodeURIComponent)
    .join('/');
}

function utf8ToBase64(str) {
  const bytes = new TextEncoder().encode(str);
  let bin = '';
  for (let i = 0; i < bytes.length; i += 1) {
    bin += String.fromCharCode(bytes[i]);
  }
  return btoa(bin);
}

function base64ToUtf8(b64) {
  const clean = b64.replace(/\s+/g, '');
  const bin = atob(clean);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i += 1) {
    bytes[i] = bin.charCodeAt(i);
  }
  return new TextDecoder().decode(bytes);
}

function buildHeaders(token) {
  const headers = {
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
  };
  if (token) headers.Authorization = `Bearer ${token.trim()}`;
  return headers;
}

async function parseError(res) {
  let detail = '';
  try {
    const data = await res.json();
    detail = data.message || JSON.stringify(data);
  } catch {
    detail = res.statusText;
  }
  if (res.status === 401) return 'Invalid GitHub token or expired credentials.';
  if (res.status === 403) return `GitHub access denied: ${detail}. Check token Contents (read/write) permission.`;
  if (res.status === 404) return `Repository or file not found: ${detail}.`;
  if (res.status === 409) return 'Conflict detected on GitHub (file changed elsewhere). Refresh and retry.';
  return `GitHub API error (${res.status}): ${detail}`;
}

export async function verifyGitHubConnection({ token, owner, repo, branch }) {
  const userRes = await fetch(`${API_BASE}/user`, { headers: buildHeaders(token) });
  if (!userRes.ok) throw new Error(await parseError(userRes));
  const user = await userRes.json();

  const repoRes = await fetch(`${API_BASE}/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`, {
    headers: buildHeaders(token),
  });
  if (!repoRes.ok) throw new Error(await parseError(repoRes));
  const repoData = await repoRes.json();

  if (repoData.permissions && !repoData.permissions.push && !repoData.permissions.admin) {
    throw new Error('Your token can read this repository, but lacks write (Contents) permission.');
  }

  return {
    login: user.login,
    avatarUrl: user.avatar_url,
    repoFullName: repoData.full_name,
    defaultBranch: branch || repoData.default_branch || 'main',
    isPrivate: repoData.private,
  };
}

export async function getRepoFile({ token, owner, repo, branch, path }) {
  const url = `${API_BASE}/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/contents/${encodePath(path)}?ref=${encodeURIComponent(branch)}`;
  const res = await fetch(url, { headers: buildHeaders(token) });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(await parseError(res));
  const data = await res.json();
  return {
    sha: data.sha,
    path: data.path,
    htmlUrl: data.html_url,
    content: data.content ? base64ToUtf8(data.content) : '',
  };
}

export async function fetchProductsFromGitHub(cfg) {
  const file = await getRepoFile({ ...cfg, path: cfg.productsPath });
  if (!file) return { products: [], sha: null };
  const parsed = JSON.parse(file.content);
  return { products: Array.isArray(parsed) ? parsed : [], sha: file.sha };
}

export async function uploadImageToGitHub({ cfg, fileName, base64Content, commitMessage }) {
  const fullPath = `${cfg.imagesDir.replace(/\/+$/, '')}/${fileName}`;
  const existing = await getRepoFile({ ...cfg, path: fullPath });

  const body = {
    message: commitMessage || `Upload product image: ${fileName}`,
    content: base64Content,
    branch: cfg.branch,
  };
  if (existing?.sha) body.sha = existing.sha;

  const url = `${API_BASE}/repos/${encodeURIComponent(cfg.owner)}/${encodeURIComponent(cfg.repo)}/contents/${encodePath(fullPath)}`;
  const res = await fetch(url, {
    method: 'PUT',
    headers: { ...buildHeaders(cfg.token), 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(await parseError(res));
  const data = await res.json();
  return {
    path: data.content?.path || fullPath,
    commitUrl: data.commit?.html_url || '',
    sha: data.content?.sha || '',
  };
}

export async function deleteImageFromGitHub({ cfg, imageRelPath, commitMessage }) {
  // imageRelPath is e.g. "images/my-ring.jpg"
  const cleanName = imageRelPath.split('/').pop();
  if (!cleanName || cleanName === 'bhawani-logo.jpg') return null;
  const fullPath = `${cfg.imagesDir.replace(/\/+$/, '')}/${cleanName}`;
  const existing = await getRepoFile({ ...cfg, path: fullPath });
  if (!existing) return null;

  const url = `${API_BASE}/repos/${encodeURIComponent(cfg.owner)}/${encodeURIComponent(cfg.repo)}/contents/${encodePath(fullPath)}`;
  const res = await fetch(url, {
    method: 'DELETE',
    headers: { ...buildHeaders(cfg.token), 'Content-Type': 'application/json' },
    body: JSON.stringify({
      message: commitMessage || `Remove deleted product image: ${cleanName}`,
      sha: existing.sha,
      branch: cfg.branch,
    }),
  });
  if (!res.ok) throw new Error(await parseError(res));
  return await res.json();
}

export async function saveProductsToGitHub({ cfg, products, commitMessage }) {
  const existing = await getRepoFile({ ...cfg, path: cfg.productsPath });
  const jsonText = JSON.stringify(products, null, 2) + '\n';
  const body = {
    message: commitMessage || 'Update products.json via Bhawani Admin',
    content: utf8ToBase64(jsonText),
    branch: cfg.branch,
  };
  if (existing?.sha) body.sha = existing.sha;

  const url = `${API_BASE}/repos/${encodeURIComponent(cfg.owner)}/${encodeURIComponent(cfg.repo)}/contents/${encodePath(cfg.productsPath)}`;
  const res = await fetch(url, {
    method: 'PUT',
    headers: { ...buildHeaders(cfg.token), 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(await parseError(res));
  const data = await res.json();
  return {
    sha: data.content?.sha || '',
    commitUrl: data.commit?.html_url || '',
    commitSha: data.commit?.sha?.slice(0, 7) || '',
  };
}

export async function compressImageFile(file, maxDimension = 1200, quality = 0.86) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read the selected image file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Selected file is not a valid image.'));
      img.onload = () => {
        const scale = Math.min(1, maxDimension / Math.max(img.width, img.height));
        const w = Math.round(img.width * scale);
        const h = Math.round(img.height * scale);
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#0c0b09';
        ctx.fillRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);
        const dataUrl = canvas.toDataURL('image/jpeg', quality);
        const base64 = dataUrl.split(',')[1];
        resolve({ dataUrl, base64, width: w, height: h });
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

export function slugifyFilename(name) {
  const clean = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40);
  const stamp = Date.now().toString(36).slice(-4);
  return `${clean || 'ornament'}-${stamp}.jpg`;
}
