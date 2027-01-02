import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion, useScroll, useSpring } from 'framer-motion';
import {
  ChevronLeft,
  ChevronRight,
  Clock,
  Heart,
  Instagram,
  Mail,
  MapPin,
  MessageCircle,
  Pause,
  Phone,
  Play,
  RefreshCw,
  Search,
  Send,
  ShieldCheck,
  Sparkles,
  Star,
} from 'lucide-react';
import { STORE_INFO, formatPrice, getWhatsAppLink } from '../config/store.js';
import { resolveImageSrc } from '../lib/productsStore.js';
import { computePerGramRates, fetchLiveBullionSpot, formatINR } from '../lib/goldRates.js';
import Navbar from './Navbar.jsx';
import { ProductDetailModal, ShortlistDrawer, VideoShowcaseModal } from './Modals.jsx';

const FEATURED_CARDS = [
  {
    tag: 'Signature Bridal',
    title: 'Rani Haar Sets',
    filter: 'Necklaces',
    image: './images/studio/cat-rani-haar.jpg',
  },
  {
    tag: 'Sacred Elegance',
    title: 'Gold Mangalsutras',
    filter: 'Necklaces',
    image: './images/studio/cat-mangalsutra.jpg',
  },
  {
    tag: 'Hand Engraved',
    title: 'Filigree Kadas',
    filter: 'Bracelets',
    image: './images/studio/cat-bangles.jpg',
  },
];

const EXCLUSIVE_CATS = [
  { id: 'Necklaces', label: 'Necklaces', image: './images/studio/cat-necklace.jpg' },
  { id: 'Rings', label: 'Rings', image: './images/studio/cat-rings.jpg' },
  { id: 'Earrings', label: 'Earrings', image: './images/studio/cat-earrings.jpg' },
  { id: 'Bracelets', label: 'Bangles', image: './images/studio/cat-bangles.jpg' },
  { id: 'Pendants', label: 'Pendants', image: './images/studio/cat-mangalsutra.jpg' },
  { id: 'Anklets', label: 'Silver & More', image: './images/studio/cat-silver-kada.jpg' },
];

const FILTER_TABS = [
  { id: 'All', label: 'All Pieces' },
  { id: 'Necklaces', label: 'Necklaces' },
  { id: 'Bracelets', label: 'Bangles & Kadas' },
  { id: 'Rings', label: 'Rings' },
  { id: 'Earrings', label: 'Earrings' },
  { id: 'Pendants', label: 'Pendants' },
  { id: 'Anklets', label: 'Anklets' },
];

export default function Storefront({
  products,
  shortlist,
  onToggleShortlist,
  onNavigateAdmin,
  onToast,
}) {
  const [activeFilter, setActiveFilter] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [shortlistOpen, setShortlistOpen] = useState(false);
  const [videoOpen, setVideoOpen] = useState(false);
  const [shopPlaying, setShopPlaying] = useState(true);
  const [newsletter, setNewsletter] = useState('');
  const [bespokeForm, setBespokeForm] = useState({
    name: '',
    contact: '',
    service: 'Bridal Jewellery Consultation',
    message: '',
  });

  // Live Bullion Rates State
  const [spot, setSpot] = useState({ xauUsd: 3320, xagUsd: 33.4, usdInr: 86.4 });
  const [rateLive, setRateLive] = useState(false);
  const [rateUpdated, setRateUpdated] = useState('');
  const [rateLoading, setRateLoading] = useState(false);
  const [includeGst, setIncludeGst] = useState(true);
  const [unitGrams, setUnitGrams] = useState(10);
  const [calcPurity, setCalcPurity] = useState('22k');
  const [calcWeight, setCalcWeight] = useState('10');

  const catsTrackRef = useRef(null);
  const shopVideoRef = useRef(null);

  const { scrollYProgress } = useScroll();
  const smoothProgress = useSpring(scrollYProgress, { stiffness: 120, damping: 26, restDelta: 0.001 });

  const loadRates = async (manual = false) => {
    setRateLoading(true);
    try {
      const result = await fetchLiveBullionSpot();
      setSpot(result.spot);
      setRateLive(result.live);
      setRateUpdated(result.updatedAt);
      if (manual) {
        onToast(
          result.live ? 'Live gold & silver rates refreshed.' : 'Showing indicative benchmark rates.',
          result.live ? 'success' : 'info'
        );
      }
    } finally {
      setRateLoading(false);
    }
  };

  useEffect(() => {
    loadRates(false);
  }, []);

  const toggleShopVideo = () => {
    const video = shopVideoRef.current;
    if (!video) return;
    if (video.paused) {
      video.play().catch(() => {});
      setShopPlaying(true);
    } else {
      video.pause();
      setShopPlaying(false);
    }
  };

  const perGram = useMemo(() => computePerGramRates(spot, includeGst), [spot, includeGst]);
  const perGramWithGst = useMemo(() => computePerGramRates(spot, true), [spot]);
  const estTotal = useMemo(() => {
    const g = parseFloat(calcWeight) || 0;
    return Math.max(0, g) * (perGram[calcPurity] || perGram['22k']);
  }, [calcWeight, calcPurity, perGram]);

  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      const catOk = activeFilter === 'All' || p.category === activeFilter;
      const q = searchQuery.trim().toLowerCase();
      const qOk =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        (p.metal || '').toLowerCase().includes(q) ||
        (p.description || '').toLowerCase().includes(q);
      return catOk && qOk;
    });
  }, [products, activeFilter, searchQuery]);

  const shortlistedItems = useMemo(
    () => products.filter((p) => shortlist.includes(p.id)),
    [products, shortlist]
  );

  const scrollTo = (id) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const jumpFilter = (filter, sectionId = 'showcase') => {
    setActiveFilter(filter);
    scrollTo(sectionId);
  };

  const handleBespokeSubmit = (e) => {
    e.preventDefault();
    if (!bespokeForm.name.trim()) return;
    const msg = `Namaste Bhawani Jewellers!\nName: ${bespokeForm.name.trim()}${
      bespokeForm.contact.trim() ? `\nContact: ${bespokeForm.contact.trim()}` : ''
    }\nService: ${bespokeForm.service}${
      bespokeForm.message.trim() ? `\nNote: ${bespokeForm.message.trim()}` : ''
    }`;
    window.open(getWhatsAppLink(msg), '_blank', 'noopener,noreferrer');
    onToast('Inquiry opened in WhatsApp!', 'success');
    setBespokeForm({ name: '', contact: '', service: 'Bridal Jewellery Consultation', message: '' });
  };

  const handleNewsletter = (e) => {
    e.preventDefault();
    if (!newsletter.trim()) return;
    const msg = `Namaste Bhawani Jewellers! Please send me daily gold rate alerts & festive launch updates. Contact: ${newsletter.trim()}`;
    window.open(getWhatsAppLink(msg), '_blank', 'noopener,noreferrer');
    onToast('Rate alert request ready on WhatsApp!', 'success');
    setNewsletter('');
  };

  return (
    <div className="bz-page">
      <motion.div className="scroll-progress" style={{ scaleX: smoothProgress }} />

      <Navbar
        shortlistCount={shortlist.length}
        onOpenShortlist={() => setShortlistOpen(true)}
        onNavigateAdmin={onNavigateAdmin}
        onGoHome={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
      />

      <main id="top">
        {/* SECTION 1: CINEMATIC SHOPFRONT HERO */}
        <section className="bz-shop-hero" aria-label="Bhawani Jewellers Showroom">
          {/* Ambient blurred showroom backdrop */}
          <div className="bz-shop-backdrop" aria-hidden="true">
            <img src="./images/shop-hero-poster.jpg" alt="" />
            <div className="bz-shop-backdrop-overlay" />
          </div>

          <div className="container bz-shop-hero-grid">
            {/* Editorial Copy Column */}
            <motion.div
              className="bz-shop-hero-copy"
              initial={{ opacity: 0, y: 22 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
            >
              <div className="bz-shop-eyebrow">
                <Sparkles size={13} />
                <span>Est. {STORE_INFO.since} · Thakurli (East), Mumbai</span>
              </div>

              <h1 className="bz-shop-title">
                <span className="bz-shop-title-main">{STORE_INFO.brand}</span>
                <span className="bz-shop-title-sub">JEWELLERS</span>
              </h1>

              <p className="bz-shop-tagline-editorial">
                BIS 916 Hallmarked Gold &amp; Silver Ornaments
              </p>

              <p className="bz-shop-desc">
                Welcome to our showroom on Station Road, Thakurli (East) — trusted by families
                since {STORE_INFO.since} for bridal necklaces, traditional mangalsutras,
                hand-engraved bangles, and sterling silver keepsakes.
              </p>

              <div className="bz-shop-actions">
                <button
                  type="button"
                  className="btn-gold"
                  onClick={() => scrollTo('showcase')}
                >
                  Explore Collection
                </button>
                <a
                  href={STORE_INFO.mapUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="btn-glass"
                >
                  <MapPin size={15} /> Get Directions
                </a>
              </div>

              <div className="bz-shop-meta-row">
                <span className="bz-shop-trust-pill">
                  <ShieldCheck size={14} /> BIS 916 Hallmark
                </span>
                <span className="bz-shop-trust-pill">
                  <Clock size={14} /> Tue–Sun: 10 AM–2 PM, 4–10 PM · Mon Closed
                </span>
                <button
                  type="button"
                  className="bz-shop-rate-pill"
                  onClick={() => scrollTo('rates')}
                >
                  <span className={`bz-live-dot ${rateLive ? 'is-live' : ''}`} />
                  <span>22K Gold</span>
                  <strong>{formatINR(perGramWithGst['22k'] * 10)} / 10g</strong>
                </button>
              </div>
            </motion.div>

            {/* Framed Animated Showroom Video Stage */}
            <motion.div
              className="bz-shop-stage"
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              transition={{ duration: 0.9, delay: 0.12, ease: [0.22, 1, 0.36, 1] }}
            >
              <div className="bz-shop-halo" aria-hidden="true" />
              <div className="bz-shop-frame">
                <div className="bz-shop-frame-top">
                  <span className="bz-showroom-badge">
                    <span className="bz-showroom-dot" />
                    Our Showroom
                  </span>
                </div>
                <div className="bz-shop-frame-inner">
                  <video
                    ref={shopVideoRef}
                    className={`bz-shop-video ${shopPlaying ? 'is-playing' : ''}`}
                    src="./videos/shop-showcase.mp4"
                    poster="./images/shop-hero-poster.jpg"
                    autoPlay
                    loop
                    muted
                    playsInline
                    preload="metadata"
                    aria-label="Exterior video tour of Bhawani Jewellers showroom in Thakurli East"
                  />
                  <div className="bz-shop-frame-sheen" aria-hidden="true" />
                  <div className="bz-shop-frame-vignette" aria-hidden="true" />

                  <div className="bz-shop-frame-bottom">
                    <div>
                      <div className="bz-shop-devanagari">{STORE_INFO.devanagari}</div>
                      <div className="bz-shop-location">
                        <MapPin size={12} /> Station Road, Thakurli (East)
                      </div>
                    </div>
                    <button
                      type="button"
                      className="bz-shop-toggle"
                      onClick={toggleShopVideo}
                      aria-label={shopPlaying ? 'Pause showroom video' : 'Play showroom video'}
                    >
                      {shopPlaying ? <Pause size={15} /> : <Play size={15} />}
                    </button>
                  </div>
                </div>
              </div>
              <div className="bz-shop-corner-tl" aria-hidden="true" />
              <div className="bz-shop-corner-br" aria-hidden="true" />
            </motion.div>
          </div>
        </section>

        {/* SLIM LIVE BULLION TICKER STRIP */}
        <div className="bz-ticker-bar">
          <div className="container bz-ticker-inner">
            <div className="bz-ticker-status">
              <span className={`bz-live-dot ${rateLive ? 'is-live' : ''}`} />
              <span>{rateLive ? `Live Spot Feed · ${rateUpdated}` : 'Indicative Bullion Rates'}</span>
            </div>
            <div className="bz-ticker-items">
              <div className="bz-ticker-item"><span>24K Gold (999)</span><strong>{formatINR(perGram['24k'] * 10)}</strong></div>
              <span className="bz-ticker-sep" />
              <div className="bz-ticker-item"><span>22K Gold (916)</span><strong>{formatINR(perGram['22k'] * 10)}</strong></div>
              <span className="bz-ticker-sep" />
              <div className="bz-ticker-item"><span>18K Gold (750)</span><strong>{formatINR(perGram['18k'] * 10)}</strong></div>
              <span className="bz-ticker-sep" />
              <div className="bz-ticker-item"><span>Silver (999)</span><strong>{formatINR(perGram.silver * 10)}</strong></div>
            </div>
            <button type="button" className="bz-ticker-link" onClick={() => scrollTo('rates')}>
              Calculator &rarr;
            </button>
          </div>
        </div>

        {/* SECTION 2: SPOTLIGHT COLLECTION */}
        <section className="section bz-spotlight" id="spotlight">
          <div className="container bz-spotlight-inner">
            <motion.div
              className="bz-spotlight-visual"
              initial={{ opacity: 0, x: -24 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.75 }}
            >
              <img
                src="./images/studio/spotlight-ring.jpg"
                alt="The Solstice Gold Filigree Solitaire Ring"
              />
            </motion.div>

            <motion.div
              className="bz-spotlight-text"
              initial={{ opacity: 0, y: 26 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.75 }}
            >
              <span className="bz-eyebrow">SIGNATURE EDITION</span>
              <h2 className="bz-section-heading bz-align-left">
                THE SOLSTICE
                <br />
                COLLECTION
              </h2>

              <div className="glass-panel bz-spotlight-card">
                <p>
                  Defined by luminous scrollwork and delicate hand-carved filigree, The Solstice
                  Collection celebrates brilliance in every curve. Each solitaire silhouette is
                  designed in certified hallmarked gold to shimmer effortlessly from sacred
                  ceremonies to modern evenings.
                </p>
                <div className="bz-spotlight-meta">
                  <span>22K / 18K BIS Hallmarked</span>
                  <span>&bull;</span>
                  <span>Made to Order</span>
                </div>
                <div className="bz-spotlight-actions">
                  <button
                    type="button"
                    className="btn-gold"
                    onClick={() => jumpFilter('Rings', 'showcase')}
                  >
                    View Rings
                  </button>
                  <a
                    href={getWhatsAppLink('Namaste Bhawani Jewellers! I am interested in The Solstice Filigree Solitaire Ring collection.')}
                    target="_blank"
                    rel="noreferrer"
                    className="btn-glass"
                  >
                    Inquire on WhatsApp
                  </a>
                </div>
              </div>
            </motion.div>
          </div>
        </section>

        {/* SECTION 3: FEATURED COLLECTIONS */}
        <section className="section" id="collections">
          <div className="container">
            <div className="bz-section-head">
              <span className="bz-eyebrow">CURATED FOR EVERY OCCASION</span>
              <h2 className="bz-section-heading">FEATURED COLLECTIONS</h2>
            </div>

            <div className="bz-featured-grid">
              {FEATURED_CARDS.map((card, idx) => (
                <motion.button
                  key={card.title}
                  type="button"
                  className="bz-feat-card glass-panel glass-specular"
                  initial={{ opacity: 0, y: 24 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.15 }}
                  transition={{ duration: 0.6, delay: idx * 0.08 }}
                  onClick={() => jumpFilter(card.filter, 'showcase')}
                >
                  <div className="bz-feat-media">
                    <img src={card.image} alt={card.title} loading="lazy" />
                  </div>
                  <div className="bz-feat-foot">
                    <div>
                      <span className="bz-feat-tag">{card.tag}</span>
                      <h3 className="bz-feat-title">{card.title}</h3>
                    </div>
                    <span className="card-arrow-btn">
                      <ChevronRight size={17} />
                    </span>
                  </div>
                </motion.button>
              ))}
            </div>
          </div>
        </section>

        {/* SECTION 4: THE ART OF CRAFTSMANSHIP (THE ATELIER) */}
        <section className="section" id="atelier">
          <div className="container">
            <div className="bz-section-head">
              <span className="bz-eyebrow">PRECISION &amp; PURITY</span>
              <h2 className="bz-section-heading">THE ART OF CRAFTSMANSHIP</h2>
            </div>

            <motion.div
              className="glass-panel bz-atelier-card"
              initial={{ opacity: 0, y: 26 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.18 }}
              transition={{ duration: 0.7 }}
            >
              <div className="bz-atelier-content">
                <h3 className="bz-atelier-title">The Atelier</h3>
                <p className="bz-atelier-copy">
                  Every ornament begins as a sketch and comes to life through meticulous
                  hand-engraving, micro-granulation, and mirror-buffing. Serving Thakurli since{' '}
                  {STORE_INFO.since} under {STORE_INFO.owner}, {STORE_INFO.fullName} pairs classic
                  karigari techniques with BIS Hallmarked assurance for lasting radiance.
                </p>
                <div className="bz-atelier-pillars">
                  <div className="bz-pillar">
                    <Star size={15} color="#d7b269" />
                    <span>BIS 916 Hallmark</span>
                  </div>
                  <div className="bz-pillar">
                    <ShieldCheck size={15} color="#d7b269" />
                    <span>Transparent Exchange</span>
                  </div>
                  <div className="bz-pillar">
                    <Heart size={15} color="#d7b269" />
                    <span>Bespoke Bridal Orders</span>
                  </div>
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem' }}>
                  <a
                    href={getWhatsAppLink('Namaste Bhawani Jewellers! I would like to book a private atelier consultation.')}
                    target="_blank"
                    rel="noreferrer"
                    className="btn-gold"
                  >
                    Book Consultation
                  </a>
                  <button type="button" className="btn-glass" onClick={() => setVideoOpen(true)}>
                    <Play size={14} /> Watch Reel
                  </button>
                </div>
              </div>

              <div className="bz-atelier-media">
                <img
                  src="./images/studio/atelier-craft.jpg"
                  alt="Master goldsmith hand-engraving a 22K gold floral bangle"
                />
                <div className="bz-atelier-fade" />
              </div>
            </motion.div>
          </div>
        </section>

        {/* SECTION 5: EXCLUSIVE CATEGORIES */}
        <section className="section" id="categories">
          <div className="container">
            <div className="bz-section-head">
              <span className="bz-eyebrow">BROWSE BY SILHOUETTE</span>
              <h2 className="bz-section-heading">EXCLUSIVE CATEGORIES</h2>
            </div>

            <div className="bz-cat-shell">
              <button
                type="button"
                className="icon-circle bz-cat-arrow"
                onClick={() => catsTrackRef.current?.scrollBy({ left: -240, behavior: 'smooth' })}
                aria-label="Scroll categories left"
              >
                <ChevronLeft size={18} />
              </button>

              <div className="bz-cat-track" ref={catsTrackRef}>
                {EXCLUSIVE_CATS.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    className={`category-medallion ${activeFilter === cat.id ? 'active' : ''}`}
                    onClick={() => jumpFilter(cat.id, 'showcase')}
                  >
                    <div className="category-ring">
                      <div className="category-ring-inner">
                        <img src={cat.image} alt={cat.label} loading="lazy" />
                      </div>
                    </div>
                    <span>{cat.label}</span>
                  </button>
                ))}
              </div>

              <button
                type="button"
                className="icon-circle bz-cat-arrow"
                onClick={() => catsTrackRef.current?.scrollBy({ left: 240, behavior: 'smooth' })}
                aria-label="Scroll categories right"
              >
                <ChevronRight size={18} />
              </button>
            </div>
          </div>
        </section>

        {/* SECTION 6: SIGNATURE CREATIONS (LIVE products.json CATALOG) */}
        <section className="section" id="showcase">
          <div className="container">
            <div className="bz-section-head">
              <span className="bz-eyebrow">SHOWCASE &amp; WHATSAPP INQUIRY</span>
              <h2 className="bz-section-heading">SIGNATURE CREATIONS</h2>
              <p className="bz-section-sub">
                Save your favourite pieces to your Inquiry Tray or message us directly on WhatsApp
                for weight, availability, and current-day making quotes.
              </p>
            </div>

            <div className="bz-filter-bar">
              {FILTER_TABS.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  className={`bz-filter-pill ${activeFilter === tab.id ? 'is-active' : ''}`}
                  onClick={() => setActiveFilter(tab.id)}
                >
                  {tab.label}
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
                />
              </div>
              <span className="catalog-count">
                Showing {filteredProducts.length} of {products.length} pieces
              </span>
            </div>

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
                      <span className="product-badge">{product.purity || product.category}</span>
                      <button
                        type="button"
                        className="product-heart"
                        onClick={(e) => {
                          e.stopPropagation();
                          onToggleShortlist(product.id);
                        }}
                        aria-label={saved ? 'Remove from tray' : 'Save to tray'}
                      >
                        <Heart
                          size={14}
                          fill={saved ? '#e5c176' : 'none'}
                          color={saved ? '#e5c176' : 'currentColor'}
                        />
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
          </div>
        </section>

        {/* SECTION 7: LIVE GOLD & SILVER RATES + CALCULATOR */}
        <section className="section" id="rates">
          <div className="container">
            <div className="bz-section-head">
              <span className="bz-eyebrow">REAL-TIME BULLION DESK</span>
              <h2 className="bz-section-heading">LIVE GOLD &amp; SILVER RATES</h2>
              <p className="bz-section-sub">
                Indicative Indian retail rates from live XAU/XAG spot + 15% import duty +{' '}
                {includeGst ? '3% GST included' : 'excluding GST'}. Excludes making charges.
              </p>
            </div>

            <div className="glass-panel bz-rates-panel">
              <div className="bz-rates-toolbar">
                <div className="bz-rates-status">
                  <span className={`bz-live-dot ${rateLive ? 'is-live' : ''}`} />
                  <span>
                    {rateLive
                      ? `Live bullion feed connected · Updated ${rateUpdated}`
                      : 'Showing indicative benchmark rates'}
                  </span>
                </div>

                <div className="bz-rates-controls">
                  <div className="bz-toggle-group">
                    <button
                      type="button"
                      className={`bz-toggle-btn ${includeGst ? 'is-active' : ''}`}
                      onClick={() => setIncludeGst(true)}
                    >
                      Incl. GST
                    </button>
                    <button
                      type="button"
                      className={`bz-toggle-btn ${!includeGst ? 'is-active' : ''}`}
                      onClick={() => setIncludeGst(false)}
                    >
                      Excl. GST
                    </button>
                  </div>
                  <div className="bz-toggle-group">
                    <button
                      type="button"
                      className={`bz-toggle-btn ${unitGrams === 10 ? 'is-active' : ''}`}
                      onClick={() => setUnitGrams(10)}
                    >
                      Per 10g
                    </button>
                    <button
                      type="button"
                      className={`bz-toggle-btn ${unitGrams === 1 ? 'is-active' : ''}`}
                      onClick={() => setUnitGrams(1)}
                    >
                      Per 1g
                    </button>
                  </div>
                  <button
                    type="button"
                    className="btn-glass"
                    style={{ padding: '0.45rem 0.9rem', fontSize: '0.72rem' }}
                    onClick={() => loadRates(true)}
                    disabled={rateLoading}
                  >
                    <RefreshCw size={13} className={rateLoading ? 'spin' : ''} /> Refresh
                  </button>
                </div>
              </div>

              <div className="bz-rates-grid">
                <article className="bz-rate-tile is-featured">
                  <div className="bz-rate-top">
                    <span>24K Gold</span>
                    <span className="bz-purity-pill">999 Pure</span>
                  </div>
                  <div className="bz-rate-price">{formatINR(perGram['24k'] * unitGrams)}</div>
                  <div className="bz-rate-unit">per {unitGrams === 10 ? '10 grams' : '1 gram'}</div>
                </article>
                <article className="bz-rate-tile">
                  <div className="bz-rate-top">
                    <span>22K Gold</span>
                    <span className="bz-purity-pill">916 Hallmark</span>
                  </div>
                  <div className="bz-rate-price">{formatINR(perGram['22k'] * unitGrams)}</div>
                  <div className="bz-rate-unit">per {unitGrams === 10 ? '10 grams' : '1 gram'}</div>
                </article>
                <article className="bz-rate-tile">
                  <div className="bz-rate-top">
                    <span>18K Gold</span>
                    <span className="bz-purity-pill">750 Studded</span>
                  </div>
                  <div className="bz-rate-price">{formatINR(perGram['18k'] * unitGrams)}</div>
                  <div className="bz-rate-unit">per {unitGrams === 10 ? '10 grams' : '1 gram'}</div>
                </article>
                <article className="bz-rate-tile">
                  <div className="bz-rate-top">
                    <span>Silver</span>
                    <span className="bz-purity-pill">999 Fine</span>
                  </div>
                  <div className="bz-rate-price">{formatINR(perGram.silver * unitGrams)}</div>
                  <div className="bz-rate-unit">per {unitGrams === 10 ? '10 grams' : '1 gram'}</div>
                </article>
              </div>

              <div className="bz-rate-calc">
                <div>
                  <h4 style={{ margin: 0, fontFamily: 'var(--font-display)', color: 'var(--gold-100)' }}>
                    Quick Value Estimator
                  </h4>
                  <p style={{ margin: '3px 0 0', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                    Estimate today&apos;s metal value before making charges
                  </p>
                </div>
                <div className="bz-calc-inputs">
                  <select
                    className="glass-select"
                    value={calcPurity}
                    onChange={(e) => setCalcPurity(e.target.value)}
                    style={{ width: 'auto', padding: '0.62rem 1rem' }}
                  >
                    <option value="22k">22K Gold (916)</option>
                    <option value="24k">24K Gold (999)</option>
                    <option value="18k">18K Gold (750)</option>
                    <option value="silver">Silver (999)</option>
                  </select>
                  <input
                    type="number"
                    min="0.5"
                    step="0.5"
                    className="glass-input"
                    value={calcWeight}
                    onChange={(e) => setCalcWeight(e.target.value)}
                    style={{ width: 110, padding: '0.62rem 0.9rem' }}
                    aria-label="Weight in grams"
                  />
                  <div className="bz-calc-out">
                    <span>Est. Metal Value</span>
                    <strong>{formatINR(estTotal)}</strong>
                  </div>
                  <a
                    href={getWhatsAppLink(
                      `Namaste Bhawani Jewellers! Please confirm today's counter rate for ${calcWeight}g of ${calcPurity.toUpperCase()} (Est. ${formatINR(estTotal)}).`
                    )}
                    target="_blank"
                    rel="noreferrer"
                    className="btn-gold"
                    style={{ padding: '0.68rem 1.25rem', fontSize: '0.72rem' }}
                  >
                    Lock Rate
                  </a>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 8: THE BESPOKE EXPERIENCE */}
        <section className="section" id="bespoke">
          <div className="container">
            <div className="bz-section-head">
              <span className="bz-eyebrow">PERSONALIZED SERVICE</span>
              <h2 className="bz-section-heading">THE BESPOKE EXPERIENCE</h2>
            </div>

            <div className="glass-panel bz-bespoke-card">
              <form className="bz-bespoke-form" onSubmit={handleBespokeSubmit}>
                <div>
                  <h3 style={{ margin: '0 0 0.4rem', fontFamily: 'var(--font-display)', fontSize: '1.5rem', color: 'var(--gold-100)' }}>
                    Begin Your Inquiry
                  </h3>
                  <p style={{ margin: 0, fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
                    Share your requirements below to connect directly with {STORE_INFO.owner} on
                    WhatsApp ({STORE_INFO.phoneDisplay}).
                  </p>
                </div>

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
                  placeholder="Phone Number or Email (optional)"
                  value={bespokeForm.contact}
                  onChange={(e) => setBespokeForm((f) => ({ ...f, contact: e.target.value }))}
                />
                <select
                  className="glass-select"
                  value={bespokeForm.service}
                  onChange={(e) => setBespokeForm((f) => ({ ...f, service: e.target.value }))}
                >
                  <option value="Bridal Jewellery Consultation">Bridal Jewellery Consultation</option>
                  <option value="Gold Necklaces & Rani Haar">Gold Necklaces &amp; Rani Haar</option>
                  <option value="Custom Mangalsutra Design">Custom Mangalsutra Design</option>
                  <option value="Bangles, Kadas & Rings">Bangles, Kadas &amp; Rings</option>
                  <option value="Sterling Silver Collection">Sterling Silver Collection</option>
                  <option value="Old Gold Exchange / Valuation">Old Gold Exchange / Valuation</option>
                  <option value="Repair & Polishing Service">Repair &amp; Polishing Service</option>
                </select>
                <textarea
                  className="glass-textarea"
                  placeholder="Preferred weight, occasion, or design note (optional)"
                  value={bespokeForm.message}
                  onChange={(e) => setBespokeForm((f) => ({ ...f, message: e.target.value }))}
                />
                <button type="submit" className="btn-gold" style={{ width: '100%' }}>
                  <MessageCircle size={16} /> Inquire on WhatsApp
                </button>
              </form>

              <div className="bz-bespoke-media" aria-hidden="true">
                <img src="./images/studio/bespoke-pendant.jpg" alt="" />
                <div className="bz-bespoke-fade" />
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* FOOTER */}
      <footer className="site-footer">
        <div className="container">
          <div className="footer-top">
            <img
              src="./images/bhawani-monogram.png"
              alt="Bhawani Jewellers"
              style={{ width: 58, height: 58, objectFit: 'contain', marginBottom: 10 }}
            />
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
              <h4>Collections</h4>
              <ul>
                <li><a href="#showcase" onClick={(e) => { e.preventDefault(); jumpFilter('Necklaces'); }}>Bridal Necklaces</a></li>
                <li><a href="#showcase" onClick={(e) => { e.preventDefault(); jumpFilter('Bracelets'); }}>Bangles &amp; Kadas</a></li>
                <li><a href="#showcase" onClick={(e) => { e.preventDefault(); jumpFilter('Rings'); }}>Rings</a></li>
                <li><a href="#showcase" onClick={(e) => { e.preventDefault(); jumpFilter('Earrings'); }}>Earrings</a></li>
              </ul>
            </div>

            <div className="footer-col">
              <h4>Showroom</h4>
              <ul>
                <li><a href="#atelier">The Atelier</a></li>
                <li><a href="#rates">Live Gold Rates</a></li>
                <li><a href="#bespoke">Bespoke Orders</a></li>
                <li>
                  <button
                    type="button"
                    onClick={onNavigateAdmin}
                    style={{ background: 'none', border: 'none', padding: 0, color: 'var(--gold-200)', cursor: 'pointer', fontSize: '0.86rem', display: 'inline-flex', alignItems: 'center', gap: 5 }}
                  >
                    <ShieldCheck size={14} /> Owner Portal
                  </button>
                </li>
              </ul>
            </div>

            <div className="footer-col">
              <h4>Visit &amp; Contact</h4>
              <ul>
                <li style={{ display: 'flex', gap: 8, alignItems: 'flex-start' }}>
                  <MapPin size={15} color="#d5b473" style={{ flexShrink: 0, marginTop: 3 }} />
                  <a href={STORE_INFO.mapUrl} target="_blank" rel="noreferrer">{STORE_INFO.address}</a>
                </li>
                <li>{STORE_INFO.hours}</li>
                <li>{STORE_INFO.owner} · {STORE_INFO.phoneDisplay}</li>
                <li>{STORE_INFO.email}</li>
              </ul>
            </div>

            <div className="footer-col">
              <h4>Get Rate Alerts</h4>
              <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', margin: '0 0 0.85rem', lineHeight: 1.55 }}>
                Receive festival launches &amp; daily gold rate updates on WhatsApp.
              </p>
              <form onSubmit={handleNewsletter} style={{ display: 'flex', gap: '0.45rem' }}>
                <input
                  type="text"
                  className="glass-input"
                  style={{ padding: '0.68rem 1rem', fontSize: '0.82rem' }}
                  placeholder="Phone or Email"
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
            <span>@{STORE_INFO.instagram} · Live Bullion Spot Feed</span>
          </div>
        </div>
      </footer>

      {/* Floating WhatsApp Inquire Pill */}
      <a
        href={getWhatsAppLink('Namaste Bhawani Jewellers! I would like to inquire about your jewellery collection.')}
        target="_blank"
        rel="noreferrer"
        className="hero-inquire-fab"
      >
        <MessageCircle size={16} />
        <span>Inquire</span>
      </a>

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
