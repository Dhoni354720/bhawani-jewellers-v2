import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ShoppingBag, Menu, X, ShieldCheck } from 'lucide-react';
import { STORE_INFO } from '../config/store.js';

export default function Navbar({ shortlistCount, onOpenShortlist, onNavigateAdmin, onGoHome }) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems = [
    { label: 'Collections', href: '#collections' },
    { label: 'Atelier', href: '#atelier' },
    { label: 'Heritage', href: '#bespoke' },
  ];

  const handleAnchor = (href) => {
    setMobileOpen(false);
    const el = document.querySelector(href);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <header className="nav-wrap">
      <div className="container nav-inner">
        <button
          type="button"
          className="nav-brand"
          onClick={onGoHome}
          style={{ background: 'none', border: 'none', padding: 0, textAlign: 'left' }}
          aria-label="Bhawani Jewellers home"
        >
          <span className="nav-logo-ring">
            <img src="./images/bhawani-logo.jpg" alt="Bhawani Jewellers Emblem" />
          </span>
          <span>
            <span className="nav-brand-title gold-text">{STORE_INFO.brand}</span>
            <span className="nav-brand-sub">Est. {STORE_INFO.since} · Thakurli</span>
          </span>
        </button>

        <nav className="nav-pill glass-panel glass-specular" aria-label="Main navigation">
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
            onClick={onNavigateAdmin}
            style={{ background: 'none', border: 'none', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 5 }}
            title="Owner Admin Panel"
          >
            <ShieldCheck size={14} /> Admin
          </button>
          <button
            type="button"
            className="nav-bag"
            onClick={onOpenShortlist}
            aria-label={`Open shortlist (${shortlistCount} items)`}
          >
            <ShoppingBag size={16} />
            {shortlistCount > 0 && <span className="nav-bag-badge">{shortlistCount}</span>}
          </button>
        </nav>

        <div className="mobile-toggle" style={{ gap: '0.5rem', alignItems: 'center' }}>
          <button type="button" className="nav-bag" onClick={onOpenShortlist} aria-label="Open shortlist">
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
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.24 }}
            className="container"
            style={{ marginTop: 10 }}
          >
            <div
              className="glass-panel"
              style={{
                borderRadius: 22,
                padding: '1rem',
                display: 'flex',
                flexDirection: 'column',
                gap: '0.4rem',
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
                <ShieldCheck size={14} /> Owner Admin Panel
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
