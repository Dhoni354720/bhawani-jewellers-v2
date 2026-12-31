# Bhawani Jewellers — Luxury Website & GitHub-Backed `/admin` Panel

A dark-obsidian and champagne-gold glassmorphic website crafted for **Bhawani Jewellers** (Thakurli East, est. 2012), featuring:
- Smooth scroll choreography, floating golden stardust particles, silk orbital light trails, and frosted glassmorphism (`backdrop-filter`).
- Real Bhawani Jewellers jewellery catalog loaded dynamically from `public/products.json` and `public/images/` (22 curated pieces + showcase reel modal).
- Interactive Product Detail Popup modals, live category medallion filtering, search, Shortlist tray with instant **WhatsApp** enquiry integration (`+91 90298 88120`), and Bespoke consultation form.
- Ready-made **`/admin` panel** that commits **uploads, edits, and deletions directly to `products.json` and `images/` on GitHub** via the GitHub Contents API — zero backend server or database required!

## Local Development

```bash
npm install
npm run dev
```

Visit:
- Storefront: `http://localhost:5173/`
- Owner Admin Panel: `http://localhost:5173/admin` (or `/#/admin`)

## Production Build

```bash
npm run build
npm run preview
```

## Connecting `/admin` to GitHub (Live CMS)

1. Push this project to a GitHub repository (and deploy via **Vercel**, **Netlify**, or **GitHub Pages** — `vercel.json` and `public/_redirects` are already included so `/admin` routes cleanly).
2. Create a **Fine-grained Personal Access Token** on GitHub:
   - Go to **GitHub → Settings → Developer settings → Personal access tokens → Fine-grained tokens**.
   - Select **Only select repositories** → choose your Bhawani website repository.
   - Under **Repository permissions**, set **Contents** to **Read and write**.
3. Open `/admin` → select **GitHub Live Sync** → enter:
   - Repository (`owner/repo`)
   - Branch (`main`)
   - Repository Structure: `Vite (public/products.json)` for source repos (auto-rebuilds on commit) or `Static Root (products.json)` for deployed static repos
   - Your Personal Access Token (never committed to Git — stored strictly in your browser if you check "Remember").
4. Upload or delete any product! Behind the scenes, `/admin` auto-compresses uploaded photos to JPEG, commits them to `images/`, and updates `products.json` automatically.

### Local Preview Mode
Want to test `/admin` before connecting GitHub? Open `/admin` → **Local Preview** tab with passcode `bhawani2012` (customizable via `VITE_ADMIN_PASSCODE`). Changes appear instantly on the storefront and can be exported as `products.json`.

### Optional `.env` Pre-fill
```env
VITE_GITHUB_OWNER=your-github-username
VITE_GITHUB_REPO=bhawani-jewellers
VITE_GITHUB_BRANCH=main
VITE_GITHUB_PRODUCTS_PATH=public/products.json
VITE_GITHUB_IMAGES_DIR=public/images
VITE_ADMIN_PASSCODE=your-custom-preview-passcode
```
