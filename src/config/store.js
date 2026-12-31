export const STORE_INFO = {
  brand: 'BHAWANI',
  fullName: 'Bhawani Jewellers',
  devanagari: 'भवानी ज्वेलर्स',
  tagline: 'Gold & Silver Ornaments',
  since: '2012',
  owner: 'Suresh',
  phone: '9029888120',
  phoneDisplay: '+91 90298 88120',
  whatsappNumber: '919029888120',
  email: 'bhawanijewellers17@gmail.com',
  instagram: 'bhawanijewellersofficial',
  instagramUrl: 'https://www.instagram.com/bhawanijewellersofficial/',
  address:
    'Chandraprakash Apt, Shop No. 11, Near Avinash Niwas, Neera Nagar, Station Road, Thakurli (East) - 421 201',
  shortAddress: 'Thakurli (East), Mumbai — 421 201',
  hours: 'Open Daily · 10:30 AM – 8:30 PM',
  mapUrl:
    'https://www.google.com/maps/search/?api=1&query=Chandraprakash+Apartment+Neera+Nagar+Station+Road+Thakurli+East+421201',
};

export const CATEGORIES = [
  { id: 'All', label: 'All Creations', image: 'images/necklace-temple-gold.jpg' },
  { id: 'Necklaces', label: 'Necklaces', image: 'images/choker-droplet-gold.jpg' },
  { id: 'Rings', label: 'Rings', image: 'images/ring-floral-gold.jpg' },
  { id: 'Earrings', label: 'Earrings', image: 'images/earrings-tassel-gold.jpg' },
  { id: 'Bracelets', label: 'Bracelets', image: 'images/bracelet-mens-dual-tone.jpg' },
  { id: 'Pendants', label: 'Pendants', image: 'images/pendant-mangalsutra-filigree.jpg' },
  { id: 'Anklets', label: 'Anklets', image: 'images/anklet-black-bead-silver.jpg' },
];

export const DEFAULT_GITHUB_CONFIG = {
  owner: import.meta.env.VITE_GITHUB_OWNER || '',
  repo: import.meta.env.VITE_GITHUB_REPO || '',
  branch: import.meta.env.VITE_GITHUB_BRANCH || 'main',
  // Set to "public/products.json" for Vite source repos (triggers rebuild on push),
  // or "products.json" for static root / gh-pages repos.
  productsPath: import.meta.env.VITE_GITHUB_PRODUCTS_PATH || 'public/products.json',
  imagesDir: import.meta.env.VITE_GITHUB_IMAGES_DIR || 'public/images',
  // Path prefix stored inside products.json (relative to web root)
  publicImagePrefix: 'images',
};

export function getWhatsAppLink(message) {
  return `https://wa.me/${STORE_INFO.whatsappNumber}?text=${encodeURIComponent(message)}`;
}

export function formatPrice(product) {
  if (product.priceLabel && product.priceLabel.trim()) return product.priceLabel;
  if (product.price && Number(product.price) > 0) {
    return `₹${Number(product.price).toLocaleString('en-IN')}`;
  }
  return 'Price on Request';
}
