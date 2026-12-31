import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ShoppingBag, Menu, X } from 'lucide-react';
import { STORE_INFO } from '../config/store.js';

export default function Navbar({ shortlistCount, onOpenShortlist, onNavigateAdmin, onGoHome }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 30);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const navItems = [
    { label: 'Collections', href: '#collections' },
    { label: 'Atelier', href: '#atelier' },
    { label: 'Showcase', href: '#showcase' },
    { label: 'Live Rates', href: '#rates' },
    { label: 'Bespoke', href: '#bespoke' },
  ];

  const handleAnchor = (href) => {
    setMobileOpen(false);
    const el = document.querySelector(href);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <header className={`bz-header ${scrolled ? 'is-scrolled' : ''}`}>
      <div className="bz-header-inner">
        <button
          type="button"
          className="bz-brand"
          onClick={onGoHome}
          aria-label="Bhawani Jewellers home"
        >
          <img
            src="./images/bhawani-monogram.png"
            alt="Bhawani Jewellers Logo"
            className="bz-brand-logo"
          />
          <div className="bz-brand-text">
            <span className="bz-brand-name">{STORE_INFO.brand}</span>
            <span className="bz-brand-sub">FINE JEWELLERY</span>
          </div>
        </button>

        <nav className="bz-nav-pill" aria-label="Primary Navigation">
          <div className="bz-nav-glow" aria-hidden="true" />
          {navItems.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="bz-nav-link"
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
            className="bz-nav-link"
            onClick={onNavigateAdmin}
          >
            Portal
          </button>

          <button
            type="button"
            className="bz-tray-trigger"
            onClick={onOpenShortlist}
            aria-label={`Open saved inquiry tray (${shortlistCount})`}
          >
            <ShoppingBag size={18} />
            <span className="bz-tray-badge">{shortlistCount}</span>
          </button>

          <button
            type="button"
            className="bz-menu-toggle"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label="Toggle menu"
          >
            {mobileOpen ? <X size={18} /> : <Menu size={18} />}
          </button>
        </nav>
      </div>

      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            className="bz-mobile-nav"
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.22 }}
          >
            {navItems.map((item) => (
              <a
                key={item.href}
                href={item.href}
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
              onClick={() => {
                setMobileOpen(false);
                onNavigateAdmin();
              }}
            >
              Owner Portal
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
