import React, { useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowLeft,
  CloudUpload,
  CheckCircle2,
  Download,
  ExternalLink,
  Github,
  KeyRound,
  LogOut,
  Pencil,
  RefreshCw,
  Search,
  Star,
  Trash2,
  Upload,
  X,
  AlertTriangle,
  Info,
  Sparkles,
  RotateCcw,
} from 'lucide-react';
import { CATEGORIES, DEFAULT_GITHUB_CONFIG, STORE_INFO, formatPrice } from '../config/store.js';
import {
  compressImageFile,
  deleteImageFromGitHub,
  fetchProductsFromGitHub,
  saveProductsToGitHub,
  slugifyFilename,
  uploadImageToGitHub,
  verifyGitHubConnection,
} from '../lib/github.js';
import {
  clearCachedProducts,
  clearToken,
  loadSavedGitHubConfig,
  loadSavedToken,
  resolveImageSrc,
  saveCachedProducts,
  saveGitHubConfig,
  saveToken,
} from '../lib/productsStore.js';

const EMPTY_FORM = {
  id: null,
  name: '',
  category: 'Necklaces',
  metal: '22K BIS Hallmarked Gold',
  purity: '22K',
  weight: 'Custom Weight',
  price: '',
  priceLabel: '',
  description: '',
  image: '',
  featured: false,
  signature: false,
  inStock: true,
};

const DEMO_PASSCODE = import.meta.env.VITE_ADMIN_PASSCODE || 'bhawani2012';
const FORM_CATEGORIES = CATEGORIES.filter((c) => c.id !== 'All').map((c) => c.id);

export default function AdminPanel({
  products,
  onProductsChange,
  onBackToSite,
  onToast,
}) {
  const initialCfg = useMemo(() => loadSavedGitHubConfig(DEFAULT_GITHUB_CONFIG), []);
  const [authMode, setAuthMode] = useState(null); // null | 'github' | 'demo'
  const [loginTab, setLoginTab] = useState('github'); // 'github' | 'demo'
  const [repoSlug, setRepoSlug] = useState(
    initialCfg.owner && initialCfg.repo ? `${initialCfg.owner}/${initialCfg.repo}` : ''
  );
  const [branch, setBranch] = useState(initialCfg.branch || 'main');
  const [repoLayout, setRepoLayout] = useState(
    initialCfg.productsPath === 'products.json' ? 'root' : 'vite'
  );
  const [tokenInput, setTokenInput] = useState(loadSavedToken());
  const [rememberToken, setRememberToken] = useState(true);
  const [demoPass, setDemoPass] = useState('');
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState('');
  const [ghUser, setGhUser] = useState(null);
  const [activeCfg, setActiveCfg] = useState(null);

  // Dashboard state
  const [form, setForm] = useState(EMPTY_FORM);
  const [pendingImage, setPendingImage] = useState(null); // { dataUrl, base64, originalName }
  const [saving, setSaving] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');
  const [lastCommit, setLastCommit] = useState(null);
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('All');
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleteImageToo, setDeleteImageToo] = useState(true);
  const [showGuide, setShowGuide] = useState(false);

  const fileInputRef = useRef(null);

  const buildCfg = (owner, repo, br, token, layout) => ({
    owner: owner.trim(),
    repo: repo.trim(),
    branch: br.trim() || 'main',
    token: token.trim(),
    productsPath: layout === 'root' ? 'products.json' : 'public/products.json',
    imagesDir: layout === 'root' ? 'images' : 'public/images',
    publicImagePrefix: 'images',
  });

  const handleGitHubLogin = async (e) => {
    e.preventDefault();
    setAuthError('');
    const parts = repoSlug.trim().split('/').filter(Boolean);
    if (parts.length !== 2) {
      setAuthError('Enter repository as owner/repo (for example: bhawanijewellers/website).');
      return;
    }
    if (!tokenInput.trim()) {
      setAuthError('Please paste a GitHub Personal Access Token with Contents write permission.');
      return;
    }

    const cfg = buildCfg(parts[0], parts[1], branch, tokenInput, repoLayout);
    setAuthBusy(true);
    try {
      const info = await verifyGitHubConnection(cfg);
      const { products: ghProducts } = await fetchProductsFromGitHub(cfg);
      saveGitHubConfig(cfg);
      saveToken(cfg.token, rememberToken);
      setActiveCfg(cfg);
      setGhUser(info);
      setAuthMode('github');
      if (ghProducts.length > 0) {
        onProductsChange(ghProducts);
        saveCachedProducts(ghProducts);
      }
      localStorage.removeItem('bhawani_demo_dirty');
      onToast(`Connected to ${info.repoFullName} as @${info.login}`, 'success');
    } catch (err) {
      setAuthError(err.message || 'Could not connect to GitHub.');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleDemoLogin = (e) => {
    e.preventDefault();
    setAuthError('');
    if (demoPass.trim() !== DEMO_PASSCODE) {
      setAuthError('Incorrect preview passcode. Default demo passcode is bhawani2012.');
      return;
    }
    setAuthMode('demo');
    onToast('Signed into Local Preview Mode — edits preview live right away!', 'success');
  };

  const handleSignOut = () => {
    if (authMode === 'github') clearToken();
    setAuthMode(null);
    setActiveCfg(null);
    setGhUser(null);
    setForm(EMPTY_FORM);
    setPendingImage(null);
    onToast('Signed out of Admin Panel.', 'info');
  };

  const handleSyncFromGitHub = async () => {
    if (authMode !== 'github' || !activeCfg) return;
    setSaving(true);
    setStatusMessage('Fetching latest products.json from GitHub...');
    try {
      const { products: ghProducts } = await fetchProductsFromGitHub(activeCfg);
      onProductsChange(ghProducts);
      saveCachedProducts(ghProducts);
      onToast(`Synced ${ghProducts.length} products from GitHub.`, 'success');
    } catch (err) {
      onToast(err.message, 'warn');
    } finally {
      setSaving(false);
      setStatusMessage('');
    }
  };

  const handleImagePick = async (file) => {
    if (!file) return;
    try {
      const compressed = await compressImageFile(file, 1200, 0.86);
      setPendingImage({ ...compressed, originalName: file.name });
    } catch (err) {
      onToast(err.message, 'warn');
    }
  };

  const handleSaveProduct = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) {
      onToast('Product name is required.', 'warn');
      return;
    }
    if (!form.id && !pendingImage && !form.image) {
      onToast('Please upload a product photo.', 'warn');
      return;
    }

    setSaving(true);
    try {
      const isEdit = Boolean(form.id);
      const numericPrice = form.price !== '' ? Number(form.price) : 0;
      const computedLabel =
        form.priceLabel.trim() ||
        (numericPrice > 0 ? `₹${numericPrice.toLocaleString('en-IN')}` : 'Price on Request');

      let finalImagePath = form.image;

      // Upload image first if a new file was picked
      if (pendingImage) {
        if (authMode === 'github' && activeCfg) {
          const fname = slugifyFilename(form.name);
          setStatusMessage(`Uploading ${fname} to GitHub...`);
          await uploadImageToGitHub({
            cfg: activeCfg,
            fileName: fname,
            base64Content: pendingImage.base64,
            commitMessage: `Add product image: ${form.name}`,
          });
          finalImagePath = `${activeCfg.publicImagePrefix}/${fname}`;
        } else {
          finalImagePath = pendingImage.dataUrl;
        }
      }

      const nextRecord = {
        id: isEdit ? form.id : `bj-${Date.now().toString(36)}`,
        name: form.name.trim(),
        category: form.category,
        metal: form.metal.trim() || '22K BIS Hallmarked Gold',
        purity: form.purity.trim() || '22K',
        weight: form.weight.trim() || 'Custom Weight',
        price: Number.isFinite(numericPrice) ? numericPrice : 0,
        priceLabel: computedLabel,
        image: finalImagePath,
        featured: Boolean(form.featured),
        signature: Boolean(form.signature),
        inStock: Boolean(form.inStock),
        description:
          form.description.trim() ||
          `Handcrafted ${form.category.toLowerCase()} ornament from ${STORE_INFO.fullName}, Thakurli.`,
        tags: [form.category, form.purity || 'BIS 916'].filter(Boolean),
        createdAt: isEdit
          ? products.find((p) => p.id === form.id)?.createdAt || new Date().toISOString().slice(0, 10)
          : new Date().toISOString().slice(0, 10),
      };

      const nextList = isEdit
        ? products.map((p) => (p.id === form.id ? nextRecord : p))
        : [nextRecord, ...products];

      if (authMode === 'github' && activeCfg) {
        setStatusMessage(`Committing ${activeCfg.productsPath} to GitHub...`);
        const res = await saveProductsToGitHub({
          cfg: activeCfg,
          products: nextList,
          commitMessage: `${isEdit ? 'Update' : 'Add'} product: ${nextRecord.name}`,
        });
        setLastCommit({ url: res.commitUrl, sha: res.commitSha, msg: nextRecord.name });
        onToast(`Saved "${nextRecord.name}" to GitHub (${res.commitSha})!`, 'success');
      } else {
        localStorage.setItem('bhawani_demo_dirty', '1');
        onToast(
          `${isEdit ? 'Updated' : 'Added'} "${nextRecord.name}" in local preview!`,
          'success'
        );
      }

      onProductsChange(nextList);
      saveCachedProducts(nextList);
      setForm(EMPTY_FORM);
      setPendingImage(null);
    } catch (err) {
      onToast(err.message || 'Failed to save product.', 'warn');
    } finally {
      setSaving(false);
      setStatusMessage('');
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setSaving(true);
    try {
      const nextList = products.filter((p) => p.id !== deleteTarget.id);

      if (authMode === 'github' && activeCfg) {
        setStatusMessage('Updating products.json on GitHub...');
        const res = await saveProductsToGitHub({
          cfg: activeCfg,
          products: nextList,
          commitMessage: `Delete product: ${deleteTarget.name}`,
        });

        // Also delete orphaned image on GitHub if requested and not shared by another item
        const stillUsed = nextList.some((p) => p.image === deleteTarget.image);
        if (deleteImageToo && !stillUsed && deleteTarget.image && !deleteTarget.image.startsWith('data:')) {
          setStatusMessage('Deleting unused image from GitHub...');
          try {
            await deleteImageFromGitHub({
              cfg: activeCfg,
              imageRelPath: deleteTarget.image,
              commitMessage: `Remove image for deleted product: ${deleteTarget.name}`,
            });
          } catch {
            // Non-fatal if image file was missing
          }
        }
        setLastCommit({ url: res.commitUrl, sha: res.commitSha, msg: `Deleted ${deleteTarget.name}` });
        onToast(`Deleted "${deleteTarget.name}" from GitHub.`, 'success');
      } else {
        localStorage.setItem('bhawani_demo_dirty', '1');
        onToast(`Deleted "${deleteTarget.name}" from local preview.`, 'success');
      }

      onProductsChange(nextList);
      saveCachedProducts(nextList);
      if (form.id === deleteTarget.id) setForm(EMPTY_FORM);
    } catch (err) {
      onToast(err.message || 'Delete failed.', 'warn');
    } finally {
      setSaving(false);
      setStatusMessage('');
      setDeleteTarget(null);
    }
  };

  const handleToggleFeatured = async (item) => {
    const nextList = products.map((p) =>
      p.id === item.id ? { ...p, featured: !p.featured } : p
    );
    setSaving(true);
    try {
      if (authMode === 'github' && activeCfg) {
        setStatusMessage(`Updating featured status for ${item.name}...`);
        const res = await saveProductsToGitHub({
          cfg: activeCfg,
          products: nextList,
          commitMessage: `${item.featured ? 'Unfeature' : 'Feature'} product: ${item.name}`,
        });
        setLastCommit({ url: res.commitUrl, sha: res.commitSha, msg: item.name });
      } else {
        localStorage.setItem('bhawani_demo_dirty', '1');
      }
      onProductsChange(nextList);
      saveCachedProducts(nextList);
      onToast(
        `"${item.name}" ${item.featured ? 'removed from' : 'added to'} Featured.`,
        'success'
      );
    } catch (err) {
      onToast(err.message, 'warn');
    } finally {
      setSaving(false);
      setStatusMessage('');
    }
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(products, null, 2) + '\n'], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'products.json';
    a.click();
    URL.revokeObjectURL(url);
    onToast('Downloaded products.json!', 'success');
  };

  const handleResetDemo = async () => {
    clearCachedProducts();
    localStorage.removeItem('bhawani_demo_dirty');
    try {
      const res = await fetch(`./products.json?v=${Date.now()}`, { cache: 'no-store' });
      const fresh = await res.json();
      if (Array.isArray(fresh)) onProductsChange(fresh);
      onToast('Restored catalog from bundled products.json.', 'info');
    } catch {
      onToast('Could not reload products.json.', 'warn');
    }
  };

  const filteredList = useMemo(() => {
    return products.filter((p) => {
      const catOk = catFilter === 'All' || p.category === catFilter;
      const q = search.trim().toLowerCase();
      const qOk =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        (p.metal || '').toLowerCase().includes(q);
      return catOk && qOk;
    });
  }, [products, catFilter, search]);

  // LOGIN SCREEN
  if (!authMode) {
    return (
      <div className="admin-shell" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div className="container" style={{ maxWidth: 540 }}>
          <button
            type="button"
            className="btn-glass"
            style={{ marginBottom: '1.25rem', padding: '0.55rem 1.05rem', fontSize: '0.72rem' }}
            onClick={onBackToSite}
          >
            <ArrowLeft size={14} /> Back to Storefront
          </button>

          <motion.div
            className="glass-panel glass-specular"
            style={{ borderRadius: 28, padding: '2.3rem 2.1rem' }}
            initial={{ opacity: 1, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.9rem', marginBottom: '1.4rem' }}>
              <span className="nav-logo-ring" style={{ width: 46, height: 46 }}>
                <img src="./images/bhawani-logo.jpg" alt="Bhawani Jewellers" />
              </span>
              <div>
                <h1 className="display-font gold-text" style={{ margin: 0, fontSize: '1.5rem' }}>
                  Owner Admin Panel
                </h1>
                <p style={{ margin: '2px 0 0', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                  {STORE_INFO.fullName} · Manage products.json &amp; images/
                </p>
              </div>
            </div>

            {/* Mode Switch Tabs */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: '1fr 1fr',
                gap: '0.45rem',
                padding: 4,
                borderRadius: 999,
                background: 'rgba(255,248,232,0.04)',
                border: '1px solid rgba(232,206,152,0.18)',
                marginBottom: '1.5rem',
              }}
            >
              <button
                type="button"
                onClick={() => {
                  setLoginTab('github');
                  setAuthError('');
                }}
                style={{
                  border: 'none',
                  borderRadius: 999,
                  padding: '0.6rem 0.9rem',
                  fontSize: '0.76rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 6,
                  background:
                    loginTab === 'github'
                      ? 'linear-gradient(110deg, #f3e0b3, #c9a15a)'
                      : 'transparent',
                  color: loginTab === 'github' ? '#161108' : 'var(--text-secondary)',
                }}
              >
                <Github size={14} /> GitHub Live Sync
              </button>
              <button
                type="button"
                onClick={() => {
                  setLoginTab('demo');
                  setAuthError('');
                }}
                style={{
                  border: 'none',
                  borderRadius: 999,
                  padding: '0.6rem 0.9rem',
                  fontSize: '0.76rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 6,
                  background:
                    loginTab === 'demo'
                      ? 'linear-gradient(110deg, #f3e0b3, #c9a15a)'
                      : 'transparent',
                  color: loginTab === 'demo' ? '#161108' : 'var(--text-secondary)',
                }}
              >
                <Sparkles size={14} /> Local Preview
              </button>
            </div>

            {authError && (
              <div
                style={{
                  display: 'flex',
                  gap: 8,
                  alignItems: 'flex-start',
                  padding: '0.75rem 1rem',
                  borderRadius: 14,
                  background: 'rgba(220, 88, 72, 0.14)',
                  border: '1px solid rgba(235, 118, 98, 0.4)',
                  color: '#ffd2c9',
                  fontSize: '0.82rem',
                  marginBottom: '1.1rem',
                }}
              >
                <AlertTriangle size={16} style={{ flexShrink: 0, marginTop: 1 }} />
                <span>{authError}</span>
              </div>
            )}

            {loginTab === 'github' ? (
              <form onSubmit={handleGitHubLogin} style={{ display: 'flex', flexDirection: 'column', gap: '0.95rem' }}>
                <div>
                  <label style={labelStyle}>GitHub Repository (owner/repo)</label>
                  <input
                    type="text"
                    className="glass-input"
                    placeholder="e.g. bhawanijewellers/website"
                    value={repoSlug}
                    onChange={(e) => setRepoSlug(e.target.value)}
                    required
                  />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.2fr', gap: '0.75rem' }}>
                  <div>
                    <label style={labelStyle}>Branch</label>
                    <input
                      type="text"
                      className="glass-input"
                      placeholder="main"
                      value={branch}
                      onChange={(e) => setBranch(e.target.value)}
                    />
                  </div>
                  <div>
                    <label style={labelStyle}>Repository Structure</label>
                    <select
                      className="glass-select"
                      value={repoLayout}
                      onChange={(e) => setRepoLayout(e.target.value)}
                    >
                      <option value="vite">Vite (public/products.json)</option>
                      <option value="root">Static Root (products.json)</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label style={labelStyle}>GitHub Personal Access Token</label>
                  <input
                    type="password"
                    className="glass-input"
                    placeholder="github_pat_... or ghp_..."
                    value={tokenInput}
                    onChange={(e) => setTokenInput(e.target.value)}
                    required
                  />
                </div>

                <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.8rem', color: 'var(--text-secondary)', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={rememberToken}
                    onChange={(e) => setRememberToken(e.target.checked)}
                    style={{ accentColor: '#d5b473' }}
                  />
                  Remember token on this browser only
                </label>

                <button type="submit" className="btn-gold" disabled={authBusy} style={{ marginTop: 4 }}>
                  <KeyRound size={15} /> {authBusy ? 'Verifying with GitHub...' : 'Connect & Open Admin'}
                </button>

                <button
                  type="button"
                  onClick={() => setShowGuide((v) => !v)}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: 'var(--gold-200)',
                    fontSize: '0.78rem',
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 5,
                    marginTop: 4,
                  }}
                >
                  <Info size={13} /> How to create a free GitHub token in 60 seconds
                </button>

                <AnimatePresence>
                  {showGuide && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      style={{ overflow: 'hidden' }}
                    >
                      <div
                        style={{
                          padding: '0.9rem 1rem',
                          borderRadius: 14,
                          background: 'rgba(255,248,232,0.04)',
                          border: '1px solid rgba(232,206,152,0.2)',
                          fontSize: '0.78rem',
                          color: 'var(--text-secondary)',
                          lineHeight: 1.65,
                        }}
                      >
                        1. Go to GitHub → Settings → Developer Settings → Fine-grained tokens.<br />
                        2. Select only your Bhawani website repository.<br />
                        3. Under Repository permissions, set <strong>Contents: Read and write</strong>.<br />
                        4. Paste the generated token above. Every upload/delete commits directly to your repo’s <code>images/</code> folder and <code>products.json</code>.
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </form>
            ) : (
              <form onSubmit={handleDemoLogin} style={{ display: 'flex', flexDirection: 'column', gap: '0.95rem' }}>
                <p style={{ margin: 0, fontSize: '0.84rem', color: 'var(--text-secondary)', lineHeight: 1.65 }}>
                  Test uploading, editing, and deleting ornaments right now with instant storefront preview. Export the updated <code>products.json</code> anytime or switch to GitHub Live Sync when ready.
                </p>
                <div>
                  <label style={labelStyle}>Preview Passcode</label>
                  <input
                    type="password"
                    className="glass-input"
                    placeholder="Default: bhawani2012"
                    value={demoPass}
                    onChange={(e) => setDemoPass(e.target.value)}
                    required
                  />
                </div>
                <button type="submit" className="btn-gold">
                  <Sparkles size={15} /> Enter Preview Dashboard
                </button>
              </form>
            )}
          </motion.div>
        </div>
      </div>
    );
  }

  // AUTHENTICATED DASHBOARD
  const featuredCount = products.filter((p) => p.featured).length;
  const categoriesCount = new Set(products.map((p) => p.category)).size;

  return (
    <div className="admin-shell">
      <div className="container">
        {/* Top Bar */}
        <div className="admin-topbar glass-panel glass-specular">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
            <span className="nav-logo-ring" style={{ width: 42, height: 42 }}>
              <img src="./images/bhawani-logo.jpg" alt="Bhawani Jewellers" />
            </span>
            <div>
              <div className="display-font gold-text" style={{ fontSize: '1.15rem' }}>
                {STORE_INFO.fullName} Admin
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 3, flexWrap: 'wrap' }}>
                {authMode === 'github' && ghUser ? (
                  <span className="pill-tag success">
                    <Github size={11} /> {ghUser.repoFullName} · {activeCfg.branch}
                  </span>
                ) : (
                  <span className="pill-tag warn">
                    <Sparkles size={11} /> Local Preview Mode
                  </span>
                )}
                {lastCommit && lastCommit.url && (
                  <a
                    href={lastCommit.url}
                    target="_blank"
                    rel="noreferrer"
                    className="pill-tag"
                    style={{ textDecoration: 'none' }}
                  >
                    Last commit {lastCommit.sha} <ExternalLink size={10} />
                  </a>
                )}
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.55rem' }}>
            <button type="button" className="btn-glass" style={{ padding: '0.55rem 1rem', fontSize: '0.72rem' }} onClick={onBackToSite}>
              <ArrowLeft size={13} /> View Site
            </button>
            {authMode === 'github' && (
              <button
                type="button"
                className="btn-glass"
                style={{ padding: '0.55rem 1rem', fontSize: '0.72rem' }}
                onClick={handleSyncFromGitHub}
                disabled={saving}
              >
                <RefreshCw size={13} /> Pull Sync
              </button>
            )}
            <button type="button" className="btn-glass" style={{ padding: '0.55rem 1rem', fontSize: '0.72rem' }} onClick={handleExportJson}>
              <Download size={13} /> Export JSON
            </button>
            {authMode === 'demo' && (
              <button type="button" className="btn-glass" style={{ padding: '0.55rem 1rem', fontSize: '0.72rem' }} onClick={handleResetDemo}>
                <RotateCcw size={13} /> Reset
              </button>
            )}
            <button type="button" className="btn-glass" style={{ padding: '0.55rem 1rem', fontSize: '0.72rem' }} onClick={handleSignOut}>
              <LogOut size={13} /> Sign Out
            </button>
          </div>
        </div>

        {/* Status Bar while committing */}
        {saving && statusMessage && (
          <div
            className="glass-panel"
            style={{
              borderRadius: 16,
              padding: '0.8rem 1.2rem',
              marginBottom: '1.2rem',
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              fontSize: '0.85rem',
              color: 'var(--gold-100)',
            }}
          >
            <RefreshCw size={15} className="spin" /> {statusMessage}
          </div>
        )}

        {/* KPI Row */}
        <div className="admin-stats">
          <div className="admin-stat-card glass-panel">
            <span>Total Ornaments</span>
            <strong>{products.length}</strong>
          </div>
          <div className="admin-stat-card glass-panel">
            <span>Featured Items</span>
            <strong>{featuredCount}</strong>
          </div>
          <div className="admin-stat-card glass-panel">
            <span>Categories</span>
            <strong>{categoriesCount}</strong>
          </div>
          <div className="admin-stat-card glass-panel">
            <span>Storage Target</span>
            <strong style={{ fontSize: '1.05rem', marginTop: 10 }}>
              {authMode === 'github' ? activeCfg.productsPath : 'Browser Preview'}
            </strong>
          </div>
        </div>

        {/* Main 2-column Workspace */}
        <div className="admin-grid">
          {/* LEFT: Upload / Edit Form */}
          <div className="admin-card glass-panel glass-specular">
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.1rem' }}>
              <h2 className="display-font gold-text" style={{ margin: 0, fontSize: '1.15rem' }}>
                {form.id ? 'Edit Product' : 'Upload New Product'}
              </h2>
              {form.id && (
                <button
                  type="button"
                  className="btn-glass"
                  style={{ padding: '0.35rem 0.7rem', fontSize: '0.68rem' }}
                  onClick={() => {
                    setForm(EMPTY_FORM);
                    setPendingImage(null);
                  }}
                >
                  Cancel Edit
                </button>
              )}
            </div>

            <form onSubmit={handleSaveProduct} style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
              {/* Image Dropzone */}
              <div
                className="admin-dropzone"
                onClick={() => fileInputRef.current?.click()}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  handleImagePick(e.dataTransfer.files?.[0]);
                }}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  style={{ display: 'none' }}
                  onChange={(e) => handleImagePick(e.target.files?.[0])}
                />
                {pendingImage || form.image ? (
                  <div>
                    <img
                      src={pendingImage ? pendingImage.dataUrl : resolveImageSrc(form.image)}
                      alt="Preview"
                      style={{
                        width: '100%',
                        height: 185,
                        objectFit: 'cover',
                        borderRadius: 12,
                        display: 'block',
                        marginBottom: 8,
                      }}
                    />
                    <span style={{ fontSize: '0.75rem', color: 'var(--gold-200)' }}>
                      Click or drop to replace image
                    </span>
                  </div>
                ) : (
                  <div style={{ color: 'var(--text-secondary)', padding: '0.6rem 0' }}>
                    <Upload size={24} color="#d5b473" style={{ marginBottom: 6 }} />
                    <div style={{ fontSize: '0.85rem', fontWeight: 500 }}>
                      Click or drag product photo
                    </div>
                    <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: 4 }}>
                      Auto-optimized to crisp JPEG before GitHub upload
                    </div>
                  </div>
                )}
              </div>

              <div>
                <label style={labelStyle}>Product Name *</label>
                <input
                  type="text"
                  className="glass-input"
                  placeholder="e.g. Lakshmi Antique Gold Haram"
                  value={form.name}
                  onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                  required
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.65rem' }}>
                <div>
                  <label style={labelStyle}>Category</label>
                  <select
                    className="glass-select"
                    value={form.category}
                    onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
                  >
                    {FORM_CATEGORIES.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label style={labelStyle}>Purity</label>
                  <input
                    type="text"
                    className="glass-input"
                    placeholder="22K / 925 Silver"
                    value={form.purity}
                    onChange={(e) => setForm((f) => ({ ...f, purity: e.target.value }))}
                  />
                </div>
              </div>

              <div>
                <label style={labelStyle}>Metal Details</label>
                <input
                  type="text"
                  className="glass-input"
                  placeholder="22K BIS Hallmarked Gold"
                  value={form.metal}
                  onChange={(e) => setForm((f) => ({ ...f, metal: e.target.value }))}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.65rem' }}>
                <div>
                  <label style={labelStyle}>Net Weight</label>
                  <input
                    type="text"
                    className="glass-input"
                    placeholder="e.g. 12.400 g"
                    value={form.weight}
                    onChange={(e) => setForm((f) => ({ ...f, weight: e.target.value }))}
                  />
                </div>
                <div>
                  <label style={labelStyle}>Price (₹, optional)</label>
                  <input
                    type="number"
                    min="0"
                    className="glass-input"
                    placeholder="Blank = On Request"
                    value={form.price}
                    onChange={(e) => setForm((f) => ({ ...f, price: e.target.value }))}
                  />
                </div>
              </div>

              <div>
                <label style={labelStyle}>Description</label>
                <textarea
                  className="glass-textarea"
                  placeholder="Short editorial story about craftsmanship, stones, or occasion..."
                  value={form.description}
                  onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                />
              </div>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.85rem', padding: '0.2rem 0' }}>
                <label style={checkStyle}>
                  <input
                    type="checkbox"
                    checked={form.featured}
                    onChange={(e) => setForm((f) => ({ ...f, featured: e.target.checked }))}
                  />
                  Featured
                </label>
                <label style={checkStyle}>
                  <input
                    type="checkbox"
                    checked={form.signature}
                    onChange={(e) => setForm((f) => ({ ...f, signature: e.target.checked }))}
                  />
                  Hero Slide
                </label>
                <label style={checkStyle}>
                  <input
                    type="checkbox"
                    checked={form.inStock}
                    onChange={(e) => setForm((f) => ({ ...f, inStock: e.target.checked }))}
                  />
                  In Showroom
                </label>
              </div>

              <button type="submit" className="btn-gold" disabled={saving}>
                <CloudUpload size={16} />
                {saving
                  ? 'Saving...'
                  : form.id
                  ? authMode === 'github'
                    ? 'Update on GitHub'
                    : 'Save Changes'
                  : authMode === 'github'
                  ? 'Upload & Commit to GitHub'
                  : 'Add to Preview Catalog'}
              </button>
            </form>
          </div>

          {/* RIGHT: Catalog Management Table */}
          <div className="admin-card glass-panel">
            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '0.75rem', marginBottom: '1.15rem' }}>
              <h2 className="display-font gold-text" style={{ margin: 0, fontSize: '1.15rem' }}>
                Live Catalog ({filteredList.length})
              </h2>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.55rem' }}>
                <div className="catalog-search" style={{ maxWidth: 220 }}>
                  <Search size={14} />
                  <input
                    type="search"
                    placeholder="Filter products..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    style={{ padding: '0.48rem 0.85rem 0.48rem 2.2rem', fontSize: '0.8rem' }}
                  />
                </div>
                <select
                  className="glass-select"
                  style={{ width: 'auto', padding: '0.46rem 0.9rem', fontSize: '0.78rem' }}
                  value={catFilter}
                  onChange={(e) => setCatFilter(e.target.value)}
                >
                  {CATEGORIES.map((c) => (
                    <option key={c.id} value={c.id}>{c.label}</option>
                  ))}
                </select>
              </div>
            </div>

            {filteredList.length === 0 ? (
              <div style={{ padding: '3rem 1rem', textAlign: 'center', color: 'var(--text-muted)' }}>
                No products match your filter.
              </div>
            ) : (
              <div className="admin-table">
                {filteredList.map((item) => (
                  <div key={item.id} className="admin-row">
                    <img src={resolveImageSrc(item.image)} alt={item.name} className="admin-thumb" />
                    <div>
                      <div style={{ fontFamily: 'var(--font-display)', fontSize: '0.96rem', color: 'var(--gold-100)' }}>
                        {item.name}
                      </div>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem', marginTop: 6 }}>
                        <span className="pill-tag">{item.category}</span>
                        <span className="pill-tag">{formatPrice(item)}</span>
                        {item.weight && item.weight !== 'Custom Weight' && (
                          <span className="pill-tag">{item.weight}</span>
                        )}
                        {item.featured && (
                          <span className="pill-tag success">
                            <Star size={10} fill="currentColor" /> Featured
                          </span>
                        )}
                        {item.signature && (
                          <span className="pill-tag warn">Hero</span>
                        )}
                      </div>
                    </div>
                    <div className="admin-row-actions" style={{ display: 'flex', gap: '0.4rem' }}>
                      <button
                        type="button"
                        className="icon-circle"
                        style={{ width: 34, height: 34 }}
                        title={item.featured ? 'Remove from Featured' : 'Mark as Featured'}
                        onClick={() => handleToggleFeatured(item)}
                        disabled={saving}
                      >
                        <Star
                          size={14}
                          fill={item.featured ? '#e5c176' : 'none'}
                          color={item.featured ? '#e5c176' : 'currentColor'}
                        />
                      </button>
                      <button
                        type="button"
                        className="icon-circle"
                        style={{ width: 34, height: 34 }}
                        title="Edit product"
                        onClick={() => {
                          setPendingImage(null);
                          setForm({
                            id: item.id,
                            name: item.name || '',
                            category: item.category || 'Necklaces',
                            metal: item.metal || '',
                            purity: item.purity || '',
                            weight: item.weight || '',
                            price: item.price && item.price > 0 ? String(item.price) : '',
                            priceLabel:
                              item.price && item.price > 0 ? '' : item.priceLabel || '',
                            description: item.description || '',
                            image: item.image || '',
                            featured: Boolean(item.featured),
                            signature: Boolean(item.signature),
                            inStock: item.inStock !== false,
                          });
                          window.scrollTo({ top: 0, behavior: 'smooth' });
                        }}
                      >
                        <Pencil size={14} />
                      </button>
                      <button
                        type="button"
                        className="icon-circle"
                        style={{ width: 34, height: 34, borderColor: 'rgba(235,118,98,0.45)', color: '#ffb4a6' }}
                        title="Delete product"
                        onClick={() => {
                          setDeleteTarget(item);
                          setDeleteImageToo(true);
                        }}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Delete Confirmation Modal */}
      <AnimatePresence>
        {deleteTarget && (
          <motion.div
            className="modal-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => !saving && setDeleteTarget(null)}
          >
            <motion.div
              className="glass-panel"
              style={{ width: 'min(440px, 92vw)', borderRadius: 24, padding: '1.8rem' }}
              initial={{ opacity: 0, scale: 0.92 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.94 }}
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                className="modal-close"
                style={{ top: 14, right: 14, width: 32, height: 32 }}
                onClick={() => setDeleteTarget(null)}
              >
                <X size={15} />
              </button>
              <h3 className="display-font gold-text" style={{ margin: '0 0 0.65rem', fontSize: '1.25rem' }}>
                Delete Ornament?
              </h3>
              <p style={{ margin: '0 0 1rem', fontSize: '0.9rem', color: 'var(--text-secondary)', lineHeight: 1.6 }}>
                Are you sure you want to remove <strong>{deleteTarget.name}</strong> from your catalog?
              </p>

              {authMode === 'github' && (
                <label style={{ ...checkStyle, marginBottom: '1.2rem' }}>
                  <input
                    type="checkbox"
                    checked={deleteImageToo}
                    onChange={(e) => setDeleteImageToo(e.target.checked)}
                  />
                  Also delete its image file from GitHub <code>images/</code>
                </label>
              )}

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.65rem' }}>
                <button type="button" className="btn-glass" onClick={() => setDeleteTarget(null)} disabled={saving}>
                  Cancel
                </button>
                <button
                  type="button"
                  className="btn-gold"
                  style={{ background: 'linear-gradient(110deg, #f3a89a, #c95645)', color: '#1b0907' }}
                  onClick={handleConfirmDelete}
                  disabled={saving}
                >
                  <Trash2 size={14} /> {saving ? 'Deleting...' : 'Confirm Delete'}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

const labelStyle = {
  display: 'block',
  fontSize: '0.72rem',
  letterSpacing: '0.1em',
  textTransform: 'uppercase',
  color: 'var(--gold-200)',
  marginBottom: 6,
};

const checkStyle = {
  display: 'inline-flex',
  alignItems: 'center',
  gap: 6,
  fontSize: '0.8rem',
  color: 'var(--text-secondary)',
  cursor: 'pointer',
};
