import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ShoppingBag, Menu, X } from 'lucide-react';
import { STORE_INFO } from '../config/store.js';

export default function Navbar({ shortlistCount, onOpenShortlist, onNavigateAdmin, onGoHome }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const navItems = [
    { label: 'Collections', href: '#collections' },
    { label: 'Atelier', href: '#atelier' },
    { label: 'Showcase', href: '#featured' },
    { label: 'Bespoke', href: '#bespoke' },
  ];

  const handleAnchor = (href) => {
    setMobileOpen(false);
    const el = document.querySelector(href);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <header className={`nav-ref-wrap ${scrolled ? 'is-scrolled' : ''}`}>
      <div className="container nav-ref-inner">
        {/* Left: Minimal Hexagonal Gold Emblem + Wordmark (matching reference) */}
        <button
          type="button"
          className="nav-brand"
          onClick={onGoHome}
          style={{ background: 'none', border: 'none', padding: 0, textAlign: 'left' }}
          aria-label="Bhawani Jewellers home"
        >
          <span className="nav-hex-emblem" aria-hidden="true">
            <svg viewBox="0 0 44 48" width="38" height="42" fill="none">
              <defs>
                <linearGradient id="bjHexGrad" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#f7e7c0" />
                  <stop offset="50%" stopColor="#cfa75d" />
                  <stop offset="100%" stopColor="#8c672b" />
                </linearGradient>
              </defs>
              <polygon points="22,2 41,13 41,35 22,46 3,35 3,13" stroke="url(#bjHexGrad)" strokeWidth="1.35" fill="rgba(16,13,9,0.7)" />
              <polygon points="22,8 35,16 35,32 22,40 9,32 9,16" stroke="url(#bjHexGrad)" strokeWidth="0.7" opacity="0.55" fill="none" />
              <polygon points="22,15 29,24 22,33 15,24" stroke="url(#bjHexGrad)" strokeWidth="1.2" fill="rgba(213,180,115,0.12)" />
              <circle cx="22" cy="24" r="2.1" fill="#f3dca8" />
            </svg>
          </span>
          <span>
            <span className="nav-ref-title gold-text">{STORE_INFO.brand}</span>
            <span className="nav-ref-sub">Fine Jewellery</span>
          </span>
        </button>

        {/* Right: Sleek Compact Glass Pill Nav Bar */}
        <nav className="nav-ref-pill" aria-label="Main navigation">
          {navItems.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="nav-ref-link"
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
            className="nav-ref-link"
            onClick={onNavigateAdmin}
            style={{ background: 'none', border: 'none', cursor: 'pointer' }}
          >
            Portal
          </button>
          <button
            type="button"
            className="nav-ref-bag"
            onClick={onOpenShortlist}
            aria-label={`Open shortlist (${shortlistCount} items)`}
          >
            <ShoppingBag size={16} />
            <span className="nav-ref-badge">{shortlistCount}</span>
          </button>
        </nav>

        {/* Mobile Controls */}
        <div className="mobile-toggle" style={{ gap: '0.5rem', alignItems: 'center' }}>
          <button type="button" className="nav-ref-bag" onClick={onOpenShortlist} aria-label="Open shortlist">
            <ShoppingBag size={16} />
            <span className="nav-ref-badge">{shortlistCount}</span>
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
                padding: '0.85rem',
                display: 'flex',
                flexDirection: 'column',
                gap: '0.2rem',
              }}
            >
              {navItems.map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  className="nav-ref-link"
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
                className="nav-ref-link"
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
