import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ShoppingBag, Menu, X, Lock } from 'lucide-react';
import { STORE_INFO } from '../config/store.js';

export default function Navbar({ shortlistCount, onOpenShortlist, onNavigateAdmin, onGoHome }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 36);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const navItems = [
    { label: 'Collections', href: '#collections' },
    { label: 'Signature', href: '#featured' },
    { label: 'Atelier', href: '#atelier' },
    { label: 'Bespoke', href: '#bespoke' },
  ];

  const handleAnchor = (href) => {
    setMobileOpen(false);
    const el = document.querySelector(href);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <header className={`nav-wrap ${scrolled ? 'is-scrolled' : ''}`}>
      <div className="container nav-inner-editorial">
        {/* Left: Refined Brand Mark */}
        <button
          type="button"
          className="nav-brand"
          onClick={onGoHome}
          style={{ background: 'none', border: 'none', padding: 0, textAlign: 'left' }}
          aria-label="Bhawani Jewellers home"
        >
          <span className="nav-monogram">
            <img src="./images/bhawani-logo.jpg" alt="Bhawani Jewellers" />
          </span>
          <span>
            <span className="nav-brand-title gold-text">{STORE_INFO.brand}</span>
            <span className="nav-brand-sub">Jewellers · Est. {STORE_INFO.since}</span>
          </span>
        </button>

        {/* Center: Minimal Haute-Jewelry Links */}
        <nav className="nav-center-links" aria-label="Main navigation">
          {navItems.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="nav-editorial-link"
              onClick={(e) => {
                e.preventDefault();
                handleAnchor(item.href);
              }}
            >
              {item.label}
            </a>
          ))}
        </nav>

        {/* Right: Discreet Actions */}
        <div className="nav-right-actions">
          <button
            type="button"
            className="nav-quiet-btn"
            onClick={onNavigateAdmin}
            title="Owner Portal"
            aria-label="Owner Portal"
          >
            <Lock size={13} />
            <span>Portal</span>
          </button>
          <button
            type="button"
            className="nav-bag-editorial"
            onClick={onOpenShortlist}
            aria-label={`Open shortlist (${shortlistCount} items)`}
          >
            <ShoppingBag size={16} />
            {shortlistCount > 0 && <span className="nav-bag-badge">{shortlistCount}</span>}
          </button>
        </div>

        {/* Mobile Controls */}
        <div className="mobile-toggle" style={{ gap: '0.5rem', alignItems: 'center' }}>
          <button type="button" className="nav-bag-editorial" onClick={onOpenShortlist} aria-label="Open shortlist">
            <ShoppingBag size={16} />
            {shortlistCount > 0 && <span className="nav-bag-badge">{shortlistCount}</span>}
          </button>
          <button
            type="button"
            className="icon-circle"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label="Toggle menu"
          >
            {mobileOpen ? <X size={18} /> : <Menu size={18} />}
          </button>
        </div>
      </div>

      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.22 }}
            className="container"
            style={{ marginTop: 10 }}
          >
            <div
              className="glass-panel"
              style={{
                borderRadius: 20,
                padding: '0.9rem',
                display: 'flex',
                flexDirection: 'column',
                gap: '0.25rem',
              }}
            >
              {navItems.map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  className="nav-link"
                  onClick={(e) => {
                    e.preventDefault();
                    handleAnchor(item.href);
                  }}
                >
                  {item.label}
                </a>
              ))}
              <button
                type="button"
                className="nav-link"
                onClick={() => {
                  setMobileOpen(false);
                  onNavigateAdmin();
                }}
                style={{
                  background: 'none',
                  border: 'none',
                  textAlign: 'left',
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                }}
              >
                <Lock size={13} /> Owner Portal
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
