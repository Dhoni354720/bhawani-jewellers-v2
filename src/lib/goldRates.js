// Live Indian retail bullion rate estimator using public XAU/XAG spot + USD/INR feeds.
// Includes 15% import duty (10% BCD + 5% AIDC) and optional 3% GST.

const TROY_OZ_TO_GRAMS = 31.1034768;
const IMPORT_DUTY_MULT = 1.15;
const GST_MULT = 1.03;

const FALLBACK_SPOT = {
  xauUsd: 3320,
  xagUsd: 33.4,
  usdInr: 86.4,
};

async function fetchWithTimeout(url, ms = 6500) {
  const ctrl = new AbortController();
  const id = setTimeout(() => ctrl.abort(), ms);
  try {
    const res = await fetch(url, { signal: ctrl.signal });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } finally {
    clearTimeout(id);
  }
}

export function computePerGramRates({ xauUsd, xagUsd, usdInr }, includeGst = true) {
  const gst = includeGst ? GST_MULT : 1;
  const g24 = (xauUsd / TROY_OZ_TO_GRAMS) * usdInr * IMPORT_DUTY_MULT * gst;
  const silver = (xagUsd / TROY_OZ_TO_GRAMS) * usdInr * IMPORT_DUTY_MULT * gst;
  return {
    '24k': Math.round(g24),
    '22k': Math.round(g24 * (22 / 24)),
    '18k': Math.round(g24 * (18 / 24)),
    silver: Math.round(silver),
  };
}

export function formatINR(amount) {
  if (!Number.isFinite(amount)) return '₹—';
  return `₹${Math.round(amount).toLocaleString('en-IN')}`;
}

export async function fetchLiveBullionSpot() {
  const [xauRes, xagRes, fxRes] = await Promise.allSettled([
    fetchWithTimeout('https://api.gold-api.com/price/XAU'),
    fetchWithTimeout('https://api.gold-api.com/price/XAG'),
    fetchWithTimeout('https://open.er-api.com/v6/latest/USD'),
  ]);

  let live = false;
  const spot = { ...FALLBACK_SPOT };

  if (xauRes.status === 'fulfilled' && Number(xauRes.value?.price) > 500) {
    spot.xauUsd = Number(xauRes.value.price);
    live = true;
  }
  if (xagRes.status === 'fulfilled' && Number(xagRes.value?.price) > 5) {
    spot.xagUsd = Number(xagRes.value.price);
  }
  if (fxRes.status === 'fulfilled' && Number(fxRes.value?.rates?.INR) > 50) {
    spot.usdInr = Number(fxRes.value.rates.INR);
  }

  return {
    spot,
    live,
    updatedAt: new Date().toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
    }),
  };
}
