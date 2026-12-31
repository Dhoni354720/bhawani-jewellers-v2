import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, MessageCircle, Heart, Trash2, ArrowRight, Sparkles, Phone } from 'lucide-react';
import { STORE_INFO, formatPrice, getWhatsAppLink } from '../config/store.js';
import { resolveImageSrc } from '../lib/productsStore.js';

export function ProductDetailModal({ product, isShortlisted, onToggleShortlist, onClose }) {
  return (
    <AnimatePresence>
      {product && (
        <motion.div
          className="modal-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
        >
          <motion.div
            className="product-modal"
            initial={{ opacity: 0, scale: 0.92, y: 24 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 18 }}
            transition={{ type: 'spring', stiffness: 260, damping: 24 }}
            onClick={(e) => e.stopPropagation()}
          >
            <button type="button" className="modal-close" onClick={onClose} aria-label="Close popup">
              <X size={18} />
            </button>

            <div className="modal-media">
              <img src={resolveImageSrc(product.image)} alt={product.name} />
              <span className="product-badge">{product.purity || product.category}</span>
            </div>

            <div className="modal-body">
              <div style={{ fontSize: '0.72rem', letterSpacing: '0.18em', textTransform: 'uppercase', color: 'var(--gold-300)', marginBottom: '0.45rem' }}>
                {product.category} · Bhawani Jewellers
              </div>
              <h3 className="display-font gold-text" style={{ fontSize: 'clamp(1.45rem, 2.6vw, 2rem)', margin: '0 0 0.6rem', lineHeight: 1.2 }}>
                {product.name}
              </h3>
              <div style={{ fontSize: '1.22rem', color: 'var(--gold-100)', fontWeight: 600, marginBottom: '1rem' }}>
                {formatPrice(product)}
              </div>
              <p style={{ fontSize: '0.92rem', lineHeight: 1.72, color: 'var(--text-secondary)', margin: 0 }}>
                {product.description}
              </p>

              <div className="modal-specs">
                <div className="spec-box">
                  <span>Metal</span>
                  <strong>{product.metal || 'BIS Hallmarked Gold'}</strong>
                </div>
                <div className="spec-box">
                  <span>Weight</span>
                  <strong>{product.weight || 'Custom Weight'}</strong>
                </div>
                <div className="spec-box">
                  <span>Purity</span>
                  <strong>{product.purity || '22K BIS 916'}</strong>
                </div>
                <div className="spec-box">
                  <span>Availability</span>
                  <strong>{product.inStock === false ? 'Made to Order' : 'In Showroom'}</strong>
                </div>
              </div>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem' }}>
                <a
                  href={getWhatsAppLink(
                    `Namaste Bhawani Jewellers! I would like to inquire about "${product.name}" (${product.category}, ${formatPrice(product)}).`
                  )}
                  target="_blank"
                  rel="noreferrer"
                  className="btn-gold"
                  style={{ flex: 1 }}
                >
                  <MessageCircle size={16} /> Enquire on WhatsApp
                </a>
                <button
                  type="button"
                  className="btn-glass"
                  onClick={() => onToggleShortlist(product.id)}
                >
                  <Heart
                    size={16}
                    fill={isShortlisted ? '#e5c176' : 'none'}
                    color={isShortlisted ? '#e5c176' : 'currentColor'}
                  />
                  {isShortlisted ? 'Saved' : 'Shortlist'}
                </button>
              </div>

              <div style={{ marginTop: '1.1rem', display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                <Phone size={13} color="#d5b473" />
                <span>Call {STORE_INFO.owner}: {STORE_INFO.phoneDisplay} · {STORE_INFO.shortAddress}</span>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function ShortlistDrawer({ open, items, onRemove, onClose, onInspect }) {
  const message =
    items.length > 0
      ? `Namaste Bhawani Jewellers! I am interested in these shortlisted pieces:\n${items
          .map((p, idx) => `${idx + 1}. ${p.name} (${p.category} - ${formatPrice(p)})`)
          .join('\n')}`
      : 'Namaste Bhawani Jewellers! I would like to schedule a showroom visit.';

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            className="modal-backdrop"
            style={{ justifyContent: 'flex-end', padding: 0 }}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          />
          <motion.aside
            className="drawer-panel"
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', stiffness: 280, damping: 28 }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.5rem' }}>
              <div>
                <h3 className="display-font gold-text" style={{ margin: 0, fontSize: '1.25rem' }}>
                  Your Shortlist
                </h3>
                <span style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                  {items.length} curated {items.length === 1 ? 'piece' : 'pieces'}
                </span>
              </div>
              <button type="button" className="icon-circle" onClick={onClose} aria-label="Close shortlist">
                <X size={16} />
              </button>
            </div>

            {items.length === 0 ? (
              <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', textAlign: 'center', color: 'var(--text-muted)' }}>
                <Sparkles size={28} color="#d5b473" style={{ marginBottom: 12, opacity: 0.7 }} />
                <p style={{ maxWidth: 260, lineHeight: 1.65 }}>
                  Tap the heart icon on any ornament to curate your personal tray and send it directly to Bhawani Jewellers on WhatsApp.
                </p>
              </div>
            ) : (
              <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '0.85rem', paddingRight: 4 }}>
                {items.map((item) => (
                  <div
                    key={item.id}
                    className="admin-row"
                    style={{ gridTemplateColumns: '64px 1fr auto', cursor: 'pointer' }}
                    onClick={() => {
                      onClose();
                      onInspect(item);
                    }}
                  >
                    <img
                      src={resolveImageSrc(item.image)}
                      alt={item.name}
                      style={{ width: 64, height: 64, borderRadius: 12, objectFit: 'cover' }}
                    />
                    <div>
                      <div style={{ fontFamily: 'var(--font-display)', fontSize: '0.88rem', color: 'var(--gold-100)' }}>
                        {item.name}
                      </div>
                      <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: 3 }}>
                        {item.category} · {formatPrice(item)}
                      </div>
                    </div>
                    <button
                      type="button"
                      className="icon-circle"
                      style={{ width: 32, height: 32 }}
                      onClick={(e) => {
                        e.stopPropagation();
                        onRemove(item.id);
                      }}
                      aria-label={`Remove ${item.name}`}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))}
              </div>
            )}

            <div style={{ paddingTop: '1.25rem', borderTop: '1px solid rgba(232,206,152,0.16)', marginTop: '1rem' }}>
              <a
                href={getWhatsAppLink(message)}
                target="_blank"
                rel="noreferrer"
                className="btn-gold"
                style={{ width: '100%' }}
              >
                <MessageCircle size={16} /> Send Shortlist via WhatsApp <ArrowRight size={15} />
              </a>
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}

export function VideoShowcaseModal({ open, onClose }) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="modal-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.92 }}
            className="glass-panel"
            style={{
              position: 'relative',
              width: 'min(420px, 92vw)',
              borderRadius: 28,
              padding: 12,
              overflow: 'hidden',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <button type="button" className="modal-close" onClick={onClose} aria-label="Close video">
              <X size={18} />
            </button>
            <video
              src="./videos/choker-reel.mp4"
              controls
              autoPlay
              loop
              playsInline
              style={{ width: '100%', borderRadius: 20, display: 'block', background: '#000' }}
            />
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
