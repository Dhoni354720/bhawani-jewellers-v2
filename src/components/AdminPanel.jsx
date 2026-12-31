import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowLeft,
  CheckCircle2,
  Download,
  Eye,
  EyeOff,
  Lock,
  LogOut,
  Pencil,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldCheck,
  Star,
  Trash2,
  Upload,
  User,
  X,
  AlertTriangle,
  CloudUpload,
} from 'lucide-react';
import { CATEGORIES, STORE_INFO, formatPrice } from '../config/store.js';
import { compressImageFile, sha256Hex } from '../lib/imageUtils.js';
import {
  clearCachedProducts,
  clearLocalSession,
  loadLocalSession,
  resolveImageSrc,
  saveCachedProducts,
  saveLocalSession,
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

const FORM_CATEGORIES = CATEGORIES.filter((c) => c.id !== 'All').map((c) => c.id);

// Local dev fallback hash (overridden completely when /api/login is configured on server)
const LOCAL_USER = (import.meta.env.VITE_ADMIN_USER || 'admin').toLowerCase();
const LOCAL_HASH =
  import.meta.env.VITE_ADMIN_HASH ||
  'bj_portal_2012_v2:2c57cd879365c4b34d47f4fd694dc108dda90c02f0d4a95e5d15f0347fd65860';
const MAX_LOCAL_ATTEMPTS = 5;
const LOCK_DURATION_MS = 60 * 1000;

export default function AdminPanel({
  products,
  onProductsChange,
  onBackToSite,
  onToast,
}) {
  const [checkingSession, setCheckingSession] = useState(true);
  const [session, setSession] = useState(null); // { username, mode: 'server' | 'local', liveStorage: bool }

  // Login form state
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [remember, setRemember] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState('');
  const [failedCount, setFailedCount] = useState(0);
  const [lockedUntil, setLockedUntil] = useState(0);
  const [cooldownSec, setCooldownSec] = useState(0);

  // Dashboard state
  const [form, setForm] = useState(EMPTY_FORM);
  const [pendingImage, setPendingImage] = useState(null);
  const [saving, setSaving] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('All');
  const [deleteTarget, setDeleteTarget] = useState(null);
  const fileInputRef = useRef(null);

  // Check existing session on mount (server HttpOnly cookie first, then local session)
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await fetch('/api/session', { credentials: 'same-origin' });
        if (res.ok && (res.headers.get('content-type') || '').includes('application/json')) {
          const data = await res.json();
          if (active && data.authenticated) {
            setSession({
              username: data.username,
              mode: 'server',
              liveStorage: Boolean(data.liveStorage),
            });
            setCheckingSession(false);
            return;
          }
        }
      } catch {
        // Offline / static preview without /api/*
      }
      const local = loadLocalSession();
      if (active && local) {
        setSession({ username: local.username, mode: 'local', liveStorage: false });
      }
      if (active) setCheckingSession(false);
    })();
    return () => {
      active = false;
    };
  }, []);

  // Countdown timer for brute-force lockout
  useEffect(() => {
    if (!lockedUntil || Date.now() >= lockedUntil) {
      setCooldownSec(0);
      return;
    }
    const tick = () => {
      const left = Math.max(0, Math.ceil((lockedUntil - Date.now()) / 1000));
      setCooldownSec(left);
      if (left === 0) {
        setLockedUntil(0);
        setFailedCount(0);
        setAuthError('');
      }
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [lockedUntil]);

  const handleLogin = async (e) => {
    e.preventDefault();
    setAuthError('');

    if (lockedUntil && Date.now() < lockedUntil) {
      setAuthError(`Too many failed attempts. Please wait ${cooldownSec}s.`);
      return;
    }

    const cleanUser = username.trim();
    if (!cleanUser || !password) {
      setAuthError('Please enter both username and password.');
      return;
    }

    setAuthBusy(true);
    try {
      // Try secure server-side authentication first (HttpOnly signed cookie)
      let handledByServer = false;
      try {
        const res = await fetch('/api/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'same-origin',
          body: JSON.stringify({ username: cleanUser, password, remember }),
        });
        const isJson = (res.headers.get('content-type') || '').includes('application/json');
        if (isJson) {
          const data = await res.json();
          if (res.ok && data.authenticated) {
            setSession({ username: data.username, mode: 'server', liveStorage: true });
            setPassword('');
            setFailedCount(0);
            onToast(`Welcome back, ${data.username}.`, 'success');
            return;
          }
          if (data.code !== 'AUTH_NOT_CONFIGURED' && res.status !== 404) {
            handledByServer = true;
            setAuthError(data.error || 'Invalid username or password.');
            if (res.status === 429 && data.retryAfterSec) {
              setLockedUntil(Date.now() + data.retryAfterSec * 1000);
            }
          }
        }
      } catch {
        // Server API unavailable in static local dev — fall through to local hash check
      }

      if (handledByServer) return;

      // Salted SHA-256 verification for local preview environment
      const [salt, expectedHex] = LOCAL_HASH.split(':');
      const computedHex = await sha256Hex(`${salt}:${password}`);
      if (cleanUser.toLowerCase() === LOCAL_USER && computedHex === expectedHex) {
        saveLocalSession(cleanUser, remember);
        setSession({ username: cleanUser, mode: 'local', liveStorage: false });
        setPassword('');
        setFailedCount(0);
        onToast(`Signed in as ${cleanUser}.`, 'success');
      } else {
        const nextCount = failedCount + 1;
        setFailedCount(nextCount);
        if (nextCount >= MAX_LOCAL_ATTEMPTS) {
          setLockedUntil(Date.now() + LOCK_DURATION_MS);
          setAuthError('Too many failed attempts. Portal locked for 60 seconds.');
        } else {
          const rem = MAX_LOCAL_ATTEMPTS - nextCount;
          setAuthError(
            `Invalid username or password. ${rem} attempt${rem === 1 ? '' : 's'} remaining.`
          );
        }
      }
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSignOut = async () => {
    try {
      if (session?.mode === 'server') {
        await fetch('/api/logout', { method: 'POST', credentials: 'same-origin' });
      }
    } catch {
      // ignore
    }
    clearLocalSession();
    setSession(null);
    setForm(EMPTY_FORM);
    setPendingImage(null);
    setUsername('');
    setPassword('');
    onToast('Signed out safely.', 'info');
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

      const record = {
        id: isEdit ? form.id : `bj-${Date.now().toString(36)}`,
        name: form.name.trim(),
        category: form.category,
        metal: form.metal.trim() || '22K BIS Hallmarked Gold',
        purity: form.purity.trim() || '22K',
        weight: form.weight.trim() || 'Custom Weight',
        price: Number.isFinite(numericPrice) ? numericPrice : 0,
        priceLabel: computedLabel,
        image: form.image,
        featured: Boolean(form.featured),
        signature: Boolean(form.signature),
        inStock: Boolean(form.inStock),
        description:
          form.description.trim() ||
          `Handcrafted ${form.category.toLowerCase()} ornament from ${STORE_INFO.fullName}, Thakurli.`,
        tags: [form.category, form.purity || 'BIS 916'].filter(Boolean),
        createdAt: isEdit
          ? products.find((p) => p.id === form.id)?.createdAt ||
            new Date().toISOString().slice(0, 10)
          : new Date().toISOString().slice(0, 10),
      };

      if (session?.mode === 'server' && session.liveStorage) {
        setStatusMessage(isEdit ? 'Updating catalogue...' : 'Uploading ornament...');
        const res = await fetch('/api/products', {
          method: isEdit ? 'PUT' : 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'same-origin',
          body: JSON.stringify({
            product: record,
            imageBase64: pendingImage ? pendingImage.base64 : null,
          }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Could not save product.');
        onProductsChange(data.products);
        saveCachedProducts(data.products, false);
        onToast(`${isEdit ? 'Updated' : 'Published'} "${record.name}"!`, 'success');
      } else {
        const finalRecord = {
          ...record,
          image: pendingImage ? pendingImage.dataUrl : record.image,
        };
        const nextList = isEdit
          ? products.map((p) => (p.id === finalRecord.id ? finalRecord : p))
          : [finalRecord, ...products];
        onProductsChange(nextList);
        saveCachedProducts(nextList, true);
        onToast(`${isEdit ? 'Updated' : 'Added'} "${finalRecord.name}"!`, 'success');
      }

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
      if (session?.mode === 'server' && session.liveStorage) {
        setStatusMessage('Removing ornament...');
        const res = await fetch('/api/products', {
          method: 'DELETE',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'same-origin',
          body: JSON.stringify({ id: deleteTarget.id }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Could not delete product.');
        onProductsChange(data.products);
        saveCachedProducts(data.products, false);
      } else {
        const nextList = products.filter((p) => p.id !== deleteTarget.id);
        onProductsChange(nextList);
        saveCachedProducts(nextList, true);
      }
      if (form.id === deleteTarget.id) setForm(EMPTY_FORM);
      onToast(`Removed "${deleteTarget.name}" from catalogue.`, 'success');
    } catch (err) {
      onToast(err.message || 'Delete failed.', 'warn');
    } finally {
      setSaving(false);
      setStatusMessage('');
      setDeleteTarget(null);
    }
  };

  const handleToggleFeatured = async (item) => {
    const updated = { ...item, featured: !item.featured };
    setSaving(true);
    try {
      if (session?.mode === 'server' && session.liveStorage) {
        setStatusMessage('Updating featured status...');
        const res = await fetch('/api/products', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'same-origin',
          body: JSON.stringify({ product: updated }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Could not update item.');
        onProductsChange(data.products);
        saveCachedProducts(data.products, false);
      } else {
        const nextList = products.map((p) => (p.id === item.id ? updated : p));
        onProductsChange(nextList);
        saveCachedProducts(nextList, true);
      }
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
    onToast('Catalogue exported successfully.', 'success');
  };

  const handleResetLocal = async () => {
    clearCachedProducts();
    try {
      const res = await fetch(`./products.json?v=${Date.now()}`, { cache: 'no-store' });
      const fresh = await res.json();
      if (Array.isArray(fresh)) onProductsChange(fresh);
      onToast('Catalogue restored to latest saved version.', 'info');
    } catch {
      onToast('Could not reload catalogue.', 'warn');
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

  if (checkingSession) {
    return (
      <div className="admin-shell" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ textAlign: 'center', color: 'var(--gold-200)' }}>
          <RefreshCw size={22} className="spin" />
        </div>
      </div>
    );
  }

  // PROFESSIONAL OWNER LOGIN PORTAL
  if (!session) {
    return (
      <div
        className="admin-shell"
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '2rem 1rem',
        }}
      >
        <div style={{ width: 'min(440px, 100%)' }}>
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
            style={{ borderRadius: 28, padding: '2.6rem 2.2rem' }}
            initial={{ opacity: 1, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          >
            <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
              <div
                style={{ width: 68, height: 68, margin: '0 auto 1rem', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
              >
                <img
                  src="./images/bhawani-monogram.png"
                  alt={STORE_INFO.fullName}
                  style={{ width: '100%', height: '100%', objectFit: 'contain' }}
                />
              </div>
              <h1
                className="display-font gold-text"
                style={{ margin: 0, fontSize: '1.65rem', letterSpacing: '0.09em' }}
              >
                Owner Portal
              </h1>
              <p
                style={{
                  margin: '0.45rem 0 0',
                  fontSize: '0.78rem',
                  letterSpacing: '0.14em',
                  textTransform: 'uppercase',
                  color: 'var(--text-muted)',
                }}
              >
                {STORE_INFO.fullName} · Authorized Access
              </p>
            </div>

            {authError && (
              <div
                role="alert"
                style={{
                  display: 'flex',
                  gap: 9,
                  alignItems: 'flex-start',
                  padding: '0.78rem 1rem',
                  borderRadius: 14,
                  background: 'rgba(220, 88, 72, 0.14)',
                  border: '1px solid rgba(235, 118, 98, 0.42)',
                  color: '#ffd2c9',
                  fontSize: '0.82rem',
                  marginBottom: '1.25rem',
                  lineHeight: 1.45,
                }}
              >
                <AlertTriangle size={16} style={{ flexShrink: 0, marginTop: 1 }} />
                <span>{authError}</span>
              </div>
            )}

            <form
              onSubmit={handleLogin}
              style={{ display: 'flex', flexDirection: 'column', gap: '1.1rem' }}
              autoComplete="on"
            >
              <div>
                <label htmlFor="portal-user" style={labelStyle}>
                  Username
                </label>
                <div style={{ position: 'relative' }}>
                  <User
                    size={16}
                    color="#d5b473"
                    style={{
                      position: 'absolute',
                      left: 16,
                      top: '50%',
                      transform: 'translateY(-50%)',
                      pointerEvents: 'none',
                    }}
                  />
                  <input
                    id="portal-user"
                    type="text"
                    className="glass-input"
                    style={{ paddingLeft: '2.7rem' }}
                    placeholder="Enter your username"
                    autoComplete="username"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    disabled={authBusy || cooldownSec > 0}
                    required
                  />
                </div>
              </div>

              <div>
                <label htmlFor="portal-pass" style={labelStyle}>
                  Password
                </label>
                <div style={{ position: 'relative' }}>
                  <Lock
                    size={16}
                    color="#d5b473"
                    style={{
                      position: 'absolute',
                      left: 16,
                      top: '50%',
                      transform: 'translateY(-50%)',
                      pointerEvents: 'none',
                    }}
                  />
                  <input
                    id="portal-pass"
                    type={showPassword ? 'text' : 'password'}
                    className="glass-input"
                    style={{ paddingLeft: '2.7rem', paddingRight: '2.8rem' }}
                    placeholder="Enter your password"
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    disabled={authBusy || cooldownSec > 0}
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    style={{
                      position: 'absolute',
                      right: 12,
                      top: '50%',
                      transform: 'translateY(-50%)',
                      background: 'none',
                      border: 'none',
                      color: 'var(--text-muted)',
                      cursor: 'pointer',
                      display: 'inline-flex',
                      padding: 4,
                    }}
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingInline: 4 }}>
                <label style={checkStyle}>
                  <input
                    type="checkbox"
                    checked={remember}
                    onChange={(e) => setRemember(e.target.checked)}
                    style={{ accentColor: '#d5b473' }}
                  />
                  Keep me signed in
                </label>
                <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                  Encrypted session
                </span>
              </div>

              <button
                type="submit"
                className="btn-gold"
                disabled={authBusy || cooldownSec > 0}
                style={{ width: '100%', padding: '0.92rem 1.5rem', marginTop: '0.35rem' }}
              >
                <ShieldCheck size={16} />
                {cooldownSec > 0
                  ? `Locked (${cooldownSec}s)`
                  : authBusy
                  ? 'Signing In...'
                  : 'Sign In'}
              </button>
            </form>

            <div
              style={{
                marginTop: '1.75rem',
                paddingTop: '1.1rem',
                borderTop: '1px solid rgba(232,206,152,0.14)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 7,
                fontSize: '0.74rem',
                color: 'var(--text-muted)',
              }}
            >
              <CheckCircle2 size={13} color="#d5b473" />
              <span>Protected Portal · {STORE_INFO.fullName}</span>
            </div>
          </motion.div>
        </div>
      </div>
    );
  }

  // AUTHENTICATED CATALOGUE MANAGER
  const featuredCount = products.filter((p) => p.featured).length;
  const categoriesCount = new Set(products.map((p) => p.category)).size;

  return (
    <div className="admin-shell">
      <div className="container">
        <div className="admin-topbar glass-panel glass-specular">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
            <img
              src="./images/bhawani-monogram.png"
              alt={STORE_INFO.fullName}
              style={{ width: 44, height: 44, objectFit: 'contain' }}
            />
            <div>
              <div className="display-font gold-text" style={{ fontSize: '1.15rem' }}>
                {STORE_INFO.fullName} · Catalogue Manager
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 3, flexWrap: 'wrap' }}>
                <span className="pill-tag success">
                  <ShieldCheck size={11} /> Signed in as {session.username}
                </span>
                <span className={`pill-tag ${session.liveStorage ? 'success' : 'warn'}`}>
                  {session.liveStorage ? 'Live Storefront Connected' : 'Local Session Mode'}
                </span>
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.55rem' }}>
            <button
              type="button"
              className="btn-glass"
              style={{ padding: '0.55rem 1rem', fontSize: '0.72rem' }}
              onClick={onBackToSite}
            >
              <ArrowLeft size={13} /> View Storefront
            </button>
            <button
              type="button"
              className="btn-glass"
              style={{ padding: '0.55rem 1rem', fontSize: '0.72rem' }}
              onClick={handleExportJson}
            >
              <Download size={13} /> Export Catalogue
            </button>
            {!session.liveStorage && (
              <button
                type="button"
                className="btn-glass"
                style={{ padding: '0.55rem 1rem', fontSize: '0.72rem' }}
                onClick={handleResetLocal}
              >
                <RotateCcw size={13} /> Restore Defaults
              </button>
            )}
            <button
              type="button"
              className="btn-glass"
              style={{ padding: '0.55rem 1rem', fontSize: '0.72rem' }}
              onClick={handleSignOut}
            >
              <LogOut size={13} /> Sign Out
            </button>
          </div>
        </div>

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

        <div className="admin-stats">
          <div className="admin-stat-card glass-panel">
            <span>Total Ornaments</span>
            <strong>{products.length}</strong>
          </div>
          <div className="admin-stat-card glass-panel">
            <span>Featured Pieces</span>
            <strong>{featuredCount}</strong>
          </div>
          <div className="admin-stat-card glass-panel">
            <span>Categories</span>
            <strong>{categoriesCount}</strong>
          </div>
          <div className="admin-stat-card glass-panel">
            <span>Portal Status</span>
            <strong style={{ fontSize: '1.1rem', marginTop: 10 }}>
              {session.liveStorage ? 'Live & Secure' : 'Secure Sandbox'}
            </strong>
          </div>
        </div>

        <div className="admin-grid">
          <div className="admin-card glass-panel glass-specular">
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.1rem' }}>
              <h2 className="display-font gold-text" style={{ margin: 0, fontSize: '1.15rem' }}>
                {form.id ? 'Edit Ornament' : 'Add New Ornament'}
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
                  Cancel
                </button>
              )}
            </div>

            <form onSubmit={handleSaveProduct} style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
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
                      Automatically optimized for fast luxury display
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
                  ? 'Save Changes'
                  : 'Publish Ornament'}
              </button>
            </form>
          </div>

          <div className="admin-card glass-panel">
            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '0.75rem', marginBottom: '1.15rem' }}>
              <h2 className="display-font gold-text" style={{ margin: 0, fontSize: '1.15rem' }}>
                Showroom Catalogue ({filteredList.length})
              </h2>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.55rem' }}>
                <div className="catalog-search" style={{ maxWidth: 220 }}>
                  <Search size={14} />
                  <input
                    type="search"
                    placeholder="Filter ornaments..."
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
                No ornaments match your filter.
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
                        {item.signature && <span className="pill-tag warn">Hero</span>}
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
                        title="Edit ornament"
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
                            priceLabel: item.price && item.price > 0 ? '' : item.priceLabel || '',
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
                        title="Delete ornament"
                        onClick={() => setDeleteTarget(item)}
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
                Remove Ornament?
              </h3>
              <p style={{ margin: '0 0 1.25rem', fontSize: '0.9rem', color: 'var(--text-secondary)', lineHeight: 1.6 }}>
                Are you sure you want to permanently remove <strong>{deleteTarget.name}</strong> from the showroom catalogue?
              </p>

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
                  <Trash2 size={14} /> {saving ? 'Removing...' : 'Confirm Remove'}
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
