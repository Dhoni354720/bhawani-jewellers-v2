import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ShoppingBag, Menu, X } from 'lucide-react';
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
    { label: 'Atelier', href: '#atelier' },
    { label: 'Bespoke', href: '#bespoke' },
  ];

  const handleAnchor = (href) => {
    setMobileOpen(false);
    const el = document.querySelector(href);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <header className={`nav-min-wrap ${scrolled ? 'is-scrolled' : ''}`}>
      <div className="container nav-min-inner">
        {/* Left: Real Bhawani Jewellers BJ Monogram + Wordmark */}
        <button
          type="button"
          className="nav-brand"
          onClick={onGoHome}
          style={{ background: 'none', border: 'none', padding: 0, textAlign: 'left' }}
          aria-label="Bhawani Jewellers home"
        >
          <img
            src="./images/bhawani-monogram.png"
            alt="Bhawani Jewellers Logo"
            className="nav-real-logo"
          />
          <span>
            <span className="nav-min-title gold-text">{STORE_INFO.brand}</span>
            <span className="nav-min-sub">Jewellers · Est. {STORE_INFO.since}</span>
          </span>
        </button>

        {/* Right: Minimal Whisper-Quiet Navigation */}
        <nav className="nav-min-links" aria-label="Main navigation">
          {navItems.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="nav-min-link"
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
            className="nav-min-link"
            onClick={onNavigateAdmin}
            style={{ background: 'none', border: 'none', cursor: 'pointer' }}
          >
            Portal
          </button>
          <button
            type="button"
            className="nav-min-bag"
            onClick={onOpenShortlist}
            aria-label={`Open shortlist (${shortlistCount} items)`}
          >
            <ShoppingBag size={16} />
            {shortlistCount > 0 && <span className="nav-ref-badge">{shortlistCount}</span>}
          </button>
        </nav>

        {/* Mobile Controls */}
        <div className="mobile-toggle" style={{ gap: '0.5rem', alignItems: 'center' }}>
          <button type="button" className="nav-min-bag" onClick={onOpenShortlist} aria-label="Open shortlist">
            <ShoppingBag size={16} />
            {shortlistCount > 0 && <span className="nav-ref-badge">{shortlistCount}</span>}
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
                borderRadius: 18,
                padding: '0.8rem',
                display: 'flex',
                flexDirection: 'column',
                gap: '0.2rem',
              }}
            >
              {navItems.map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  className="nav-min-link"
                  style={{ padding: '0.65rem 0.9rem' }}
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
                className="nav-min-link"
                style={{ background: 'none', border: 'none', textAlign: 'left', cursor: 'pointer', padding: '0.65rem 0.9rem' }}
                onClick={() => {
                  setMobileOpen(false);
                  onNavigateAdmin();
                }}
              >
                Owner Portal
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
