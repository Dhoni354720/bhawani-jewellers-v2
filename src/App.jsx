import React, { useEffect, useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { CheckCircle2, AlertTriangle, Info } from 'lucide-react';
import GoldParticles from './components/GoldParticles.jsx';
import Storefront from './components/Storefront.jsx';
import AdminPanel from './components/AdminPanel.jsx';
import { loadProductsCatalog } from './lib/productsStore.js';

const SHORTLIST_KEY = 'bhawani_shortlist_v1';

function detectRoute() {
  const path = window.location.pathname.replace(/\/+$/, '');
  const hash = window.location.hash;
  if (path.endsWith('/admin') || hash === '#/admin' || hash === '#admin') {
    return 'admin';
  }
  return 'store';
}

export default function App() {
  const [route, setRoute] = useState(detectRoute);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [shortlist, setShortlist] = useState(() => {
    try {
      const saved = localStorage.getItem(SHORTLIST_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [toasts, setToasts] = useState([]);

  const addToast = useCallback((message, type = 'info') => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3800);
  }, []);

  useEffect(() => {
    loadProductsCatalog().then(({ products: list }) => {
      setProducts(list);
      setLoading(false);
    });
  }, []);

  useEffect(() => {
    const handlePop = () => setRoute(detectRoute());
    window.addEventListener('popstate', handlePop);
    window.addEventListener('hashchange', handlePop);
    return () => {
      window.removeEventListener('popstate', handlePop);
      window.removeEventListener('hashchange', handlePop);
    };
  }, []);

  useEffect(() => {
    const robots = document.querySelector('meta[name="robots"]');
    if (robots) {
      robots.setAttribute(
        'content',
        route === 'admin'
          ? 'noindex, nofollow'
          : 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1'
      );
    }
  }, [route]);

  const navigate = (target) => {
    if (target === 'admin') {
      window.history.pushState({}, '', '/admin');
      setRoute('admin');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      window.history.pushState({}, '', '/');
      setRoute('store');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const toggleShortlist = (id) => {
    setShortlist((prev) => {
      const exists = prev.includes(id);
      const next = exists ? prev.filter((x) => x !== id) : [...prev, id];
      try {
        localStorage.setItem(SHORTLIST_KEY, JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
      addToast(
        exists ? 'Removed from shortlist.' : 'Saved to your shortlist tray!',
        exists ? 'info' : 'success'
      );
      return next;
    });
  };

  return (
    <>
      <GoldParticles />

      {loading ? (
        <div
          style={{
            minHeight: '100vh',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            position: 'relative',
            zIndex: 2,
          }}
        >
          <img
            src="./images/bhawani-monogram.png"
            alt="Bhawani Jewellers"
            style={{ width: 68, height: 68, objectFit: 'contain', marginBottom: 14 }}
          />
          <div className="display-font gold-text" style={{ fontSize: '1.4rem', letterSpacing: '0.2em' }}>
            BHAWANI
          </div>
        </div>
      ) : route === 'admin' ? (
        <AdminPanel
          products={products}
          onProductsChange={setProducts}
          onBackToSite={() => navigate('store')}
          onToast={addToast}
        />
      ) : (
        <Storefront
          products={products}
          shortlist={shortlist}
          onToggleShortlist={toggleShortlist}
          onNavigateAdmin={() => navigate('admin')}
          onToast={addToast}
        />
      )}

      {/* Toast Notifications */}
      <div className="toast-container" aria-live="polite">
        <AnimatePresence>
          {toasts.map((toast) => (
            <motion.div
              key={toast.id}
              className="toast"
              initial={{ opacity: 0, y: 18, scale: 0.94 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12, scale: 0.95 }}
            >
              {toast.type === 'success' ? (
                <CheckCircle2 size={16} color="#9beab9" />
              ) : toast.type === 'warn' ? (
                <AlertTriangle size={16} color="#f5cf82" />
              ) : (
                <Info size={16} color="#dfc07f" />
              )}
              <span>{toast.message}</span>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </>
  );
}
