# Bhawani Jewellers — Luxury Website & Owner Portal

A dark-obsidian and champagne-gold glassmorphic website crafted for **Bhawani Jewellers** (Thakurli East, est. 2012), featuring smooth scroll animations, frosted glassmorphism, interactive product popups, WhatsApp inquiry integration, and a clean, secure **Username & Password Owner Portal** at `/admin`.

## Local Development

```bash
npm install
npm run dev
```

- Storefront: `http://localhost:5173/`
- Owner Portal: `http://localhost:5173/admin`

Default local preview credentials:
- Username: `admin`
- Password: `Bhawani@2012`

## Production Deployment & Secure Backend Setup (Vercel)

All authentication and storage credentials live strictly in **server-side environment variables**—nothing sensitive is ever exposed in the browser or asked from the owner on `/admin`.

1. Generate a secure `scrypt` password hash for the owner's password:
   ```bash
   npm run hash-password -- "YourStrongOwnerPassword"
   ```
2. Generate a random 64-character `SESSION_SECRET`:
   ```bash
   node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
   ```
3. Add these Environment Variables in **Vercel → Project Settings → Environment Variables**:

   | Variable | Purpose |
   | --- | --- |
   | `ADMIN_USERNAME` | Owner login username (e.g. `suresh`) |
   | `ADMIN_PASSWORD_HASH` | Output from `npm run hash-password` (`scrypt:...`) |
   | `SESSION_SECRET` | Random secret used to sign `HttpOnly` session cookies |
   | `GITHUB_TOKEN` | Server-side Fine-grained token (`Contents: Read & Write`) |
   | `GITHUB_OWNER` | `Dhoni354720` |
   | `GITHUB_REPO` | `bhawani-jewellers-v2` |
   | `GITHUB_BRANCH` | `main` |

4. Redeploy on Vercel. Every upload, edit, and deletion inside `/admin` is protected by:
   - `scrypt` password hashing + timing-safe comparison (`crypto.timingSafeEqual`)
   - Signed `HttpOnly; SameSite=Strict; Secure` session cookies
   - Brute-force rate limiting & temporary account lockout after 5 failed attempts
   - `X-Content-Type-Options`, `X-Frame-Options: DENY`, and `no-store` cache headers
   - Zero tokens, repo names, or internal file paths exposed in the client UI
