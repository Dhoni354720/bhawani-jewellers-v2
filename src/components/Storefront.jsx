import React, { useMemo, useRef, useState, useEffect } from 'react';
import { motion, useScroll, useTransform, useSpring, AnimatePresence } from 'framer-motion';
import {
  ChevronRight,
  Heart,
  Search,
  Sparkles,
  Play,
  Instagram,
  Phone,
  Mail,
  MapPin,
  ShieldCheck,
  Award,
  MessageCircle,
  CheckCircle2,
  ArrowRight,
  Send,
} from 'lucide-react';
import { CATEGORIES, STORE_INFO, formatPrice, getWhatsAppLink } from '../config/store.js';
import { resolveImageSrc } from '../lib/productsStore.js';
import Navbar from './Navbar.jsx';
import { ProductDetailModal, ShortlistDrawer, VideoShowcaseModal } from './Modals.jsx';

const fadeUp = {
  hidden: { opacity: 0, y: 34 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.72, ease: [0.22, 1, 0.36, 1] },
  },
};

export default function Storefront({
  products,
  shortlist,
  onToggleShortlist,
  onNavigateAdmin,
  onToast,
}) {
  const [heroIndex, setHeroIndex] = useState(0);
  const [activeCategory, setActiveCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [shortlistOpen, setShortlistOpen] = useState(false);
  const [videoOpen, setVideoOpen] = useState(false);
  const [newsletter, setNewsletter] = useState('');
  const [bespokeForm, setBespokeForm] = useState({
    name: '',
    contact: '',
    service: 'Bridal Custom Jewellery',
  });

  const { scrollYProgress } = useScroll();
  const smoothProgress = useSpring(scrollYProgress, { stiffness: 120, damping: 24, restDelta: 0.001 });

  const heroRef = useRef(null);
  const { scrollYProgress: heroScroll } = useScroll({
    target: heroRef,
    offset: ['start start', 'end start'],
  });
  const heroParallax = useTransform(heroScroll, [0, 1], [0, 88]);
  const heroTitleY = useTransform(heroScroll, [0, 1], [0, -40]);

  const heroSlides = useMemo(() => {
    const findOr = (id, fallbackImg, fallbackName) => {
      const match = products.find((p) => p.id === id);
      return match
        ? { ...match, heroImg: fallbackImg }
        : {
            id,
            name: fallbackName,
            category: 'Necklaces',
            purity: '22K',
            image: fallbackImg,
            heroImg: fallbackImg,
          };
    };
    return [
      findOr('bj-001', 'images/hero-seamless-temple.jpg', 'Devaki Temple Gold Necklace'),
      findOr('bj-002', 'images/hero-seamless-earrings.jpg', 'Swarna Tassel Chandelier Earrings'),
      findOr('bj-008', 'images/hero-seamless-mala.jpg', 'Nitya Gold Beaded Mala'),
    ];
  }, [products]);

  useEffect(() => {
    if (heroSlides.length <= 1) return;
    const id = setInterval(() => {
      setHeroIndex((prev) => (prev + 1) % heroSlides.length);
    }, 5200);
    return () => clearInterval(id);
  }, [heroSlides.length]);

  const featuredProducts = useMemo(() => {
    const feat = products.filter((p) => p.featured);
    return (feat.length >= 3 ? feat : products).slice(0, 6);
  }, [products]);

  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      const catMatch = activeCategory === 'All' || p.category === activeCategory;
      const q = searchQuery.trim().toLowerCase();
      const qMatch =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        (p.metal || '').toLowerCase().includes(q) ||
        (p.description || '').toLowerCase().includes(q);
      return catMatch && qMatch;
    });
  }, [products, activeCategory, searchQuery]);

  const shortlistedItems = useMemo(
    () => products.filter((p) => shortlist.includes(p.id)),
    [products, shortlist]
  );

  const signaturePiece = useMemo(
    () =>
      products.find((p) => p.id === 'bj-005') ||
      products.find((p) => p.category === 'Rings') ||
      products[0],
    [products]
  );

  const currentHero = heroSlides[heroIndex] || products[0];

  const scrollToSection = (id) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleBespokeSubmit = (e) => {
    e.preventDefault();
    if (!bespokeForm.name.trim()) {
      onToast('Please enter your name to book a consultation.', 'warn');
      return;
    }
    const msg = `Namaste Bhawani Jewellers! My name is ${bespokeForm.name.trim()}${
      bespokeForm.contact.trim() ? ` (${bespokeForm.contact.trim()})` : ''
    }. I would like to inquire about: ${bespokeForm.service}.`;
    window.open(getWhatsAppLink(msg), '_blank', 'noopener,noreferrer');
    onToast('Consultation details opened on WhatsApp!', 'success');
    setBespokeForm({ name: '', contact: '', service: 'Bridal Custom Jewellery' });
  };

  const handleNewsletterSubmit = (e) => {
    e.preventDefault();
    if (!newsletter.trim()) return;
    onToast('Thank you! You are subscribed to Bhawani Jewellers previews.', 'success');
    setNewsletter('');
  };

  return (
    <div style={{ position: 'relative' }}>
      <motion.div className="scroll-progress" style={{ scaleX: smoothProgress }} />

      <Navbar
        shortlistCount={shortlist.length}
        onOpenShortlist={() => setShortlistOpen(true)}
        onNavigateAdmin={onNavigateAdmin}
        onGoHome={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
      />

      {/* FULL-BLEED OBSIDIAN HERO (REFERENCE LAYOUT) */}
      <section className="hero-ref" ref={heroRef}>
        <div className="hero-ref-glow" aria-hidden="true" />

        {/* Subtle Left Edge Editorial Marks */}
        <div className="hero-edge-marks" aria-hidden="true">
          <span>+</span>
          <ChevronRight size={14} style={{ transform: 'rotate(180deg)' }} />
        </div>

        {/* Colossal Frameless Floating Jewellery Layer */}
        {currentHero && (
          <div className="hero-ref-stage-outer">
            <motion.div
              className="hero-ref-stage"
              style={{ y: heroParallax }}
              onClick={() => {
                const found = products.find((p) => p.id === currentHero.id);
                if (found) setSelectedProduct(found);
              }}
              role="button"
              tabIndex={0}
              aria-label={`Inspect ${currentHero.name}`}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  const found = products.find((p) => p.id === currentHero.id);
                  if (found) setSelectedProduct(found);
                }
              }}
            >
              <AnimatePresence mode="wait">
                <motion.img
                  key={currentHero.heroImg}
                  src={`./${currentHero.heroImg}`}
                  alt={currentHero.name}
                  className="hero-ref-image"
                  initial={{ opacity: 0.12, scale: 1.04 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0.12, scale: 0.98 }}
                  transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
                />
              </AnimatePresence>
            </motion.div>
          </div>
        )}

        <div className="container hero-ref-content">
          {/* Monumental Single-Line Serif Headline */}
          <motion.h1
            className="hero-ref-title gold-text"
            style={{ y: heroTitleY }}
            initial={{ opacity: 1, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
          >
            ELEGANCE IN EVERY DETAIL
          </motion.h1>

          {/* Bottom Corner Anchors */}
          <div className="hero-ref-bottom">
            <div className="hero-ref-left">
              <p className="hero-ref-desc">
                Discover BIS 916 hallmarked gold artistry where luminous bridal
                collars, heirloom haar sets, and contemporary silhouettes meet
                refined craftsmanship.
              </p>

              <div className="hero-ref-cta-group">
                <button
                  type="button"
                  className="btn-gold"
                  style={{ padding: '0.88rem 1.95rem' }}
                  onClick={() => scrollToSection('collections')}
                >
                  Explore Collection
                </button>
                <button
                  type="button"
                  className="icon-circle"
                  onClick={() => scrollToSection('featured')}
                  aria-label="Jump to featured creations"
                >
                  <ChevronRight size={16} />
                </button>
              </div>

              <div className="hero-ref-status-pill">
                <span className="hero-live-dot" aria-hidden="true" />
                <span>22K BIS 916 · EST. {STORE_INFO.since}</span>
              </div>
            </div>

            <div className="hero-ref-center">
              <div className="hero-ref-bars">
                {heroSlides.map((slide, idx) => (
                  <button
                    key={slide.id}
                    type="button"
                    className={`hero-ref-bar ${idx === heroIndex ? 'active' : ''}`}
                    onClick={() => setHeroIndex(idx)}
                    aria-label={`View slide ${idx + 1}: ${slide.name}`}
                  />
                ))}
              </div>
            </div>

            <div className="hero-ref-right">
              <button
                type="button"
                className="hero-ref-arrivals"
                onClick={() => scrollToSection('featured')}
              >
                <span>Explore New Arrivals</span>
                <ChevronRight size={15} />
              </button>
            </div>
          </div>
        </div>

        {/* Floating Corner Inquire Pill */}
        <a
          href={getWhatsAppLink('Namaste Bhawani Jewellers! I would like to inquire about your jewellery collection.')}
          target="_blank"
          rel="noreferrer"
          className="hero-inquire-fab"
        >
          <MessageCircle size={15} />
          <span>Inquire</span>
        </a>
      </section>

      {/* REFINED HALLMARK TRUST RIBBON */}
      <div className="trust-ribbon">
        <div className="container trust-ribbon-inner">
          <div className="trust-item">
            <Award size={15} color="#d5b473" />
            <span>BIS 916 Hallmarked Gold</span>
          </div>
          <span className="trust-divider" aria-hidden="true" />
          <div className="trust-item">
            <Sparkles size={15} color="#d5b473" />
            <span>925 Certified Sterling Silver</span>
          </div>
          <span className="trust-divider" aria-hidden="true" />
          <div className="trust-item">
            <ShieldCheck size={15} color="#d5b473" />
            <span>Transparent Weight &amp; Purity</span>
          </div>
          <span className="trust-divider" aria-hidden="true" />
          <div className="trust-item">
            <MapPin size={15} color="#d5b473" />
            <span>Thakurli East · Since {STORE_INFO.since}</span>
          </div>
        </div>
      </div>

      {/* DARK EDITORIAL BENTO SHOWCASE (ARCHITECTURAL SWISS GRID) */}
      <section className="section bento-section" id="featured">
        <div className="container">
          <motion.div
            className="bento-shell"
            initial={{ opacity: 1, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.08 }}
            transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
          >
            {/* Row 1: Editorial Portrait Tile + 2x2 Product Quad */}
            <div className="bento-row">
              {/* Top-Left: Giant Brand Watermark + Model Editorial */}
              <div
                className="bento-tile bento-brand-tile"
                onClick={() => setVideoOpen(true)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') setVideoOpen(true);
                }}
              >
                <div className="bento-watermark display-font" aria-hidden="true">
                  BHAWANI
                </div>
                <img
                  src="./images/editorial-choker-model.jpg"
                  alt="Bhawani Jewellers Bridal Choker Editorial"
                  className="bento-model-img"
                />
                <div className="bento-model-fade" aria-hidden="true" />
                <div className="bento-brand-footer">
                  <span className="bento-bracket">[ Since {STORE_INFO.since} ]</span>
                  <p className="bento-editorial-note">
                    Each design reflects the dialogue between heritage karigari
                    and modern grace—crafted in Thakurli for generations to cherish.
                  </p>
                </div>
              </div>

              {/* Top-Right: 2x2 Crisp Product Grid */}
              <div className="bento-quad">
                {featuredProducts.slice(0, 4).map((item, idx) => (
                  <button
                    key={item.id}
                    type="button"
                    className="bento-mini-card"
                    onClick={() => setSelectedProduct(item)}
                  >
                    <div className="bento-mini-head">
                      <strong>{item.name.split(' ').slice(0, 2).join(' ')}</strong>
                      <span>{item.purity || item.category}</span>
                    </div>
                    <div className="bento-mini-media">
                      <img src={resolveImageSrc(item.image)} alt={item.name} loading="lazy" />
                    </div>
                    <div className="bento-mini-foot">
                      <span className="bento-dots" aria-hidden="true">
                        <i className={idx % 3 === 0 ? 'on' : ''} />
                        <i className={idx % 3 === 1 ? 'on' : ''} />
                        <i className={idx % 3 === 2 ? 'on' : ''} />
                      </span>
                      <span className="bento-mini-arrow">
                        {formatPrice(item)} <ChevronRight size={12} />
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* Row 2: Signature Spotlight Price Tile + [ Count ] Editorial Tile */}
            <div className="bento-row">
              {/* Bottom-Left: Signature Feature Card (dark obsidian version of spotlight card) */}
              {(() => {
                const spot =
                  products.find((p) => p.id === 'bj-002') ||
                  featuredProducts[0] ||
                  products[0];
                if (!spot) return null;
                return (
                  <div
                    className="bento-tile bento-spot-tile"
                    onClick={() => setSelectedProduct(spot)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') setSelectedProduct(spot);
                    }}
                  >
                    <div className="bento-spot-inner">
                      <div className="bento-spot-head">
                        <h3 className="display-font gold-text">{spot.name}</h3>
                        <span>{spot.metal || '22K BIS Hallmarked Gold'}</span>
                      </div>
                      <div className="bento-spot-media">
                        <img src={resolveImageSrc(spot.image)} alt={spot.name} />
                      </div>
                      <div className="bento-spot-foot">
                        <div>
                          <span className="bento-spot-from">Starting From</span>
                          <strong className="bento-spot-price">{formatPrice(spot)}</strong>
                        </div>
                        <span className="bento-spot-btn" aria-hidden="true">
                          <ArrowRight size={18} style={{ transform: 'rotate(-45deg)' }} />
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })()}

              {/* Bottom-Right: [ Count ] Heritage & Choker Feature Split */}
              <div
                className="bento-tile bento-award-tile"
                onClick={() => scrollToSection('collections')}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') scrollToSection('collections');
                }}
              >
                <div className="bento-award-copy">
                  <span className="bento-big-bracket">
                    [ {String(products.length).padStart(2, '0')} ]
                  </span>
                  <div className="bento-award-caption">
                    <h3 className="display-font gold-text">
                      Curated Showroom
                      <br />
                      Editions
                    </h3>
                    <span>BIS 916 Gold &amp; 925 Silver</span>
                  </div>
                </div>
                <div className="bento-award-media">
                  <img
                    src="./images/choker-droplet-gold.jpg"
                    alt="Signature Droplet Gold Choker"
                    loading="lazy"
                  />
                  <div className="bento-award-fade" aria-hidden="true" />
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* THE ART OF CRAFTSMANSHIP / ATELIER */}
      <section className="section" id="atelier">
        <div className="container">
          <motion.h2
            className="section-heading gold-text"
            variants={fadeUp}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.25 }}
            style={{ marginBottom: '2.5rem' }}
          >
            The Art of Craftsmanship
          </motion.h2>

          <motion.div
            className="atelier-card glass-panel glass-specular"
            variants={fadeUp}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.2 }}
          >
            <div className="atelier-copy">
              <h3 className="gold-text">The atelier</h3>
              <p>
                At {STORE_INFO.fullName}, every ornament carries the quiet discipline of master
                karigars—from delicate jali filigree and meenakari enamel to contemporary everyday
                silver. Led by {STORE_INFO.owner} since {STORE_INFO.since}, our showroom offers
                transparent weight checks, genuine BIS 916 hallmarking, and bespoke bridal design
                tailored to your story.
              </p>

              <div className="atelier-stats">
                <div className="atelier-stat">
                  <strong>{STORE_INFO.since}</strong>
                  <span>Serving Thakurli</span>
                </div>
                <div className="atelier-stat">
                  <strong>916 BIS</strong>
                  <span>Certified Gold</span>
                </div>
                <div className="atelier-stat">
                  <strong>925</strong>
                  <span>Pure Silver</span>
                </div>
              </div>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.8rem' }}>
                <button type="button" className="btn-gold" onClick={() => scrollToSection('bespoke')}>
                  Book Visit
                </button>
                <button type="button" className="btn-glass" onClick={() => setVideoOpen(true)}>
                  <Play size={14} /> Watch Reel
                </button>
              </div>
            </div>

            <div className="atelier-media">
              <img src="./images/choker-droplet-gold.jpg" alt="Handcrafted 22K Gold Droplet Choker" />
              <button type="button" className="atelier-play-btn" onClick={() => setVideoOpen(true)}>
                <Play size={14} fill="currentColor" /> Showcase Reel
              </button>
            </div>
          </motion.div>
        </div>
      </section>

      {/* EXCLUSIVE CATEGORIES & FULL CATALOG */}
      <section className="section" id="collections">
        <div className="container">
          <motion.div variants={fadeUp} initial="hidden" whileInView="visible" viewport={{ once: true, amount: 0.2 }}>
            <h2 className="section-heading gold-text">Exclusive Categories</h2>
            <p className="section-sub">
              Explore our complete live catalog directly synced from Bhawani Jewellers. Select a
              medallion to filter instantly.
            </p>
          </motion.div>

          <div className="categories-row" role="tablist" aria-label="Jewellery categories">
            {CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                type="button"
                role="tab"
                aria-selected={activeCategory === cat.id}
                className={`category-medallion ${activeCategory === cat.id ? 'active' : ''}`}
                onClick={() => setActiveCategory(cat.id)}
              >
                <div className="category-ring">
                  <div className="category-ring-inner">
                    <img src={`./${cat.image}`} alt={cat.label} loading="lazy" />
                  </div>
                </div>
                <span>{cat.label}</span>
              </button>
            ))}
          </div>

          <div className="catalog-toolbar glass-panel">
            <div className="catalog-search">
              <Search size={16} />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search necklaces, rings, 22K, silver..."
                aria-label="Search jewellery catalog"
              />
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.9rem' }}>
              <span className="catalog-count">
                Showing {filteredProducts.length} of {products.length} pieces
              </span>
              {(activeCategory !== 'All' || searchQuery) && (
                <button
                  type="button"
                  className="btn-glass"
                  style={{ padding: '0.45rem 0.9rem', fontSize: '0.7rem' }}
                  onClick={() => {
                    setActiveCategory('All');
                    setSearchQuery('');
                  }}
                >
                  Reset
                </button>
              )}
            </div>
          </div>

          {filteredProducts.length === 0 ? (
            <div className="glass-panel" style={{ borderRadius: 24, padding: '3.5rem 2rem', textAlign: 'center', color: 'var(--text-muted)' }}>
              No ornaments matched your search. Try another keyword or view all creations.
            </div>
          ) : (
            <div className="catalog-grid">
              {filteredProducts.map((product) => {
                const saved = shortlist.includes(product.id);
                return (
                  <motion.article
                    layout
                    key={product.id}
                    className="product-card glass-panel"
                    initial={{ opacity: 0, scale: 0.96 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ duration: 0.35 }}
                    onClick={() => setSelectedProduct(product)}
                  >
                    <div className="product-card-media">
                      <img src={resolveImageSrc(product.image)} alt={product.name} loading="lazy" />
                      {product.weight && product.weight !== 'Custom Weight' && (
                        <span className="product-badge">{product.weight}</span>
                      )}
                      <button
                        type="button"
                        className="product-heart"
                        onClick={(e) => {
                          e.stopPropagation();
                          onToggleShortlist(product.id);
                        }}
                        aria-label={saved ? 'Remove from shortlist' : 'Save to shortlist'}
                      >
                        <Heart size={14} fill={saved ? '#e5c176' : 'none'} color={saved ? '#e5c176' : 'currentColor'} />
                      </button>
                    </div>
                    <div className="product-card-footer">
                      <div>
                        <div className="product-cat">{product.category}</div>
                        <h3 className="product-name">{product.name}</h3>
                        <div className="product-price">{formatPrice(product)}</div>
                      </div>
                      <button
                        type="button"
                        className="card-arrow-btn"
                        style={{ width: 32, height: 32 }}
                        aria-label={`View ${product.name}`}
                      >
                        <ChevronRight size={15} />
                      </button>
                    </div>
                  </motion.article>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* THE BESPOKE EXPERIENCE */}
      <section className="section" id="bespoke">
        <div className="container">
          <motion.h2
            className="section-heading gold-text"
            variants={fadeUp}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.2 }}
            style={{ marginBottom: '2.5rem' }}
          >
            The Bespoke Experience
          </motion.h2>

          <motion.div
            className="bespoke-card glass-panel glass-specular"
            variants={fadeUp}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.2 }}
          >
            <form className="bespoke-form" onSubmit={handleBespokeSubmit}>
              <p style={{ margin: '0 0 0.6rem', color: 'var(--text-secondary)', lineHeight: 1.65, fontSize: '0.95rem' }}>
                Commission a custom bridal set, exchange heirloom gold, or reserve a private
                showroom appointment directly with {STORE_INFO.owner}.
              </p>

              <input
                type="text"
                className="glass-input"
                placeholder="Your Name"
                value={bespokeForm.name}
                onChange={(e) => setBespokeForm((f) => ({ ...f, name: e.target.value }))}
                required
              />
              <input
                type="text"
                className="glass-input"
                placeholder="Phone Number or Email"
                value={bespokeForm.contact}
                onChange={(e) => setBespokeForm((f) => ({ ...f, contact: e.target.value }))}
              />
              <select
                className="glass-select"
                value={bespokeForm.service}
                onChange={(e) => setBespokeForm((f) => ({ ...f, service: e.target.value }))}
              >
                <option value="Bridal Custom Jewellery">Bridal Custom Jewellery</option>
                <option value="22K Gold Exchange & Upgrade">22K Gold Exchange &amp; Upgrade</option>
                <option value="Private Showroom Appointment">Private Showroom Appointment</option>
                <option value="Silver & Festive Gifting">Silver &amp; Festive Gifting</option>
                <option value="Repair & Polishing Service">Repair &amp; Polishing Service</option>
              </select>

              <button type="submit" className="btn-gold" style={{ marginTop: '0.35rem' }}>
                <MessageCircle size={16} /> Contact Now on WhatsApp
              </button>

              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>
                <CheckCircle2 size={14} color="#d5b473" />
                <span>Direct response from {STORE_INFO.phoneDisplay} · {STORE_INFO.hours}</span>
              </div>
            </form>

            <div className="bespoke-visual">
              <div className="signature-halo" aria-hidden="true" />
              <motion.div
                className="bespoke-orb"
                animate={{ y: [0, -8, 0] }}
                transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut' }}
              >
                <img src="./images/editorial-choker-model.jpg" alt="Bhawani Jewellers Bridal Choker" />
              </motion.div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="site-footer">
        <div className="container">
          <div className="footer-top">
            <h2 className="footer-brand gold-text">{STORE_INFO.brand}</h2>
            <p className="footer-sub">{STORE_INFO.tagline} · {STORE_INFO.devanagari}</p>
            <div style={{ display: 'flex', gap: '0.7rem' }}>
              <a className="icon-circle" href={STORE_INFO.instagramUrl} target="_blank" rel="noreferrer" aria-label="Instagram">
                <Instagram size={17} />
              </a>
              <a className="icon-circle" href={getWhatsAppLink('Namaste Bhawani Jewellers!')} target="_blank" rel="noreferrer" aria-label="WhatsApp">
                <MessageCircle size={17} />
              </a>
              <a className="icon-circle" href={`tel:+${STORE_INFO.whatsappNumber}`} aria-label="Call showroom">
                <Phone size={17} />
              </a>
              <a className="icon-circle" href={`mailto:${STORE_INFO.email}`} aria-label="Email">
                <Mail size={17} />
              </a>
            </div>
          </div>

          <div className="footer-cols">
            <div className="footer-col">
              <h4>Explore</h4>
              <ul>
                <li><a href="#featured">Featured Creations</a></li>
                <li><a href="#collections">All Categories</a></li>
                <li><a href="#atelier">The Atelier</a></li>
                <li><a href="#bespoke">Bespoke Experience</a></li>
              </ul>
            </div>

            <div className="footer-col">
              <h4>Services</h4>
              <ul>
                <li>BIS 916 Gold Ornaments</li>
                <li>925 Sterling Silver</li>
                <li>Bridal Custom Designs</li>
                <li>
                  <button
                    type="button"
                    onClick={onNavigateAdmin}
                    style={{
                      background: 'none',
                      border: 'none',
                      padding: 0,
                      color: 'var(--gold-200)',
                      cursor: 'pointer',
                      fontSize: '0.86rem',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 5,
                    }}
                  >
                    <ShieldCheck size={14} /> Owner Admin Panel
                  </button>
                </li>
              </ul>
            </div>

            <div className="footer-col">
              <h4>Visit Showroom</h4>
              <ul>
                <li style={{ display: 'flex', gap: 8, alignItems: 'flex-start' }}>
                  <MapPin size={15} color="#d5b473" style={{ flexShrink: 0, marginTop: 3 }} />
                  <a href={STORE_INFO.mapUrl} target="_blank" rel="noreferrer">{STORE_INFO.address}</a>
                </li>
                <li>Prop: {STORE_INFO.owner} · {STORE_INFO.phoneDisplay}</li>
                <li>{STORE_INFO.email}</li>
              </ul>
            </div>

            <div className="footer-col">
              <h4>Subscribe to Elegance</h4>
              <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', margin: '0 0 0.85rem', lineHeight: 1.55 }}>
                Receive festive launch alerts and exclusive bridal previews.
              </p>
              <form onSubmit={handleNewsletterSubmit} style={{ display: 'flex', gap: '0.45rem' }}>
                <input
                  type="email"
                  className="glass-input"
                  style={{ padding: '0.68rem 1rem', fontSize: '0.82rem' }}
                  placeholder="Enter Email"
                  value={newsletter}
                  onChange={(e) => setNewsletter(e.target.value)}
                  required
                />
                <button type="submit" className="btn-gold" style={{ padding: '0 1rem', flexShrink: 0 }} aria-label="Subscribe">
                  <Send size={14} />
                </button>
              </form>
            </div>
          </div>

          <div className="footer-bottom">
            <span>© {new Date().getFullYear()} {STORE_INFO.fullName}. Serving Thakurli Since {STORE_INFO.since}.</span>
            <span>Crafted with Gold &amp; Trust · @{STORE_INFO.instagram}</span>
          </div>
        </div>
      </footer>

      {/* POPUPS & DRAWERS */}
      <ProductDetailModal
        product={selectedProduct}
        isShortlisted={selectedProduct ? shortlist.includes(selectedProduct.id) : false}
        onToggleShortlist={onToggleShortlist}
        onClose={() => setSelectedProduct(null)}
      />

      <ShortlistDrawer
        open={shortlistOpen}
        items={shortlistedItems}
        onRemove={onToggleShortlist}
        onClose={() => setShortlistOpen(false)}
        onInspect={(item) => setSelectedProduct(item)}
      />

      <VideoShowcaseModal open={videoOpen} onClose={() => setVideoOpen(false)} />
    </div>
  );
}
