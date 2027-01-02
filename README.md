# VYSHUAL — Creative Agency Portfolio & Master CMS

An interactive, editorial creative-agency website built with **React 19 + TypeScript + Vite + Tailwind CSS v4 + Framer Motion + Lenis + Firebase**. Styled in a tactile **beige, rose red, and obsidian black** palette with grain texture, deep studio shadows, magnetic cursor interactions, and smooth scroll-linked motion.

## Services Highlighted
1. **Photography**
2. **Videography**
3. **Video Editing**
4. **Graphics Designing**
5. **Logo Designing**
6. **Reel Shoot**

## Three Primary Sections
1. **Works & Agency (`#work`)** — Kinetic hero, agency brief & stats, interactive 6-service showcase explorer, filterable asymmetric portfolio grid (with watermark-free curated WebP assets + video lightbox supporting Google Drive/YouTube/Vimeo embeds).
2. **Pricing & Contact (`#pricing`, `#contact`)** — Package cards, interactive custom bundle estimator (auto-applies 10% multi-service discount on 3+ picks), direct contact cards (email, phone, WhatsApp, Instagram), and private inquiry form.
3. **Public Reviews (`#reviews`)** — Live public review submission form (star rating, role, service tag, comment) with verified/featured review cards and average score telemetry.

## Hidden Admin Master Vault (5 Authorized Gmail Accounts)
No login button or admin link is exposed anywhere in the public UI. Authorized team members can open the Vault via:
- Direct URL: `/vault`
- Keyboard shortcut: `Ctrl + Shift + A` (or `Cmd + Shift + A`)
- Triple-clicking the agency wordmark in the footer

Inside the Vault, admins can edit:
- Brand name, tagline, hero headline, accent word, description, ticker items, hero images
- **Initial number of portfolio images displayed on the homepage** (slider)
- Add/edit/reorder/hide portfolio works, upload compressed images, attach Google Drive / YouTube / Vimeo video links
- Pricing packages, rates, highlights & features
- Contact details & all 6 core service descriptions
- Moderate public reviews (approve/hide/verify/feature/delete)
- View & manage private client project inquiries
- One-click seed starter data into a fresh Firestore database

## Firebase Setup (5-Gmail Security Enforcement)
1. Create a Firebase project at [console.firebase.google.com](https://console.firebase.google.com).
2. Enable **Authentication → Sign-in method → Google** and add your local/Vercel domains to **Authorized domains**.
3. Create a **Cloud Firestore** database.
4. Copy `.env.example` to `.env` and fill in your Firebase web app config and exact **5 admin Gmail addresses**:
   ```env
   VITE_FIREBASE_API_KEY=...
   VITE_FIREBASE_AUTH_DOMAIN=...
   VITE_FIREBASE_PROJECT_ID=...
   VITE_FIREBASE_STORAGE_BUCKET=...
   VITE_FIREBASE_MESSAGING_SENDER_ID=...
   VITE_FIREBASE_APP_ID=...
   VITE_ADMIN_EMAILS=subhajitmandal497@gmail.com,admin2@gmail.com,admin3@gmail.com,admin4@gmail.com,admin5@gmail.com
   ```
5. **Mirror those exact 5 lowercase Gmail addresses inside `firestore.rules`** (`isAdmin()`).
6. Deploy the security rules:
   ```bash
   npx -y firebase-tools@latest deploy --only firestore:rules
   ```
7. Log in to `/vault` with an authorized Gmail and click **Seed Starter Portfolio & Pricing to Firestore** inside the **Access & DB** tab.

> **Google Drive Videos Note:** The two showcase videos referenced in the seed data (`incursion ft. victoria 4k.mp4` and `chennai cinematic (1).mp4`) are linked via Google Drive preview URLs so the repo stays fast and well under GitHub's 100 MB limit. Make sure those two files' Drive sharing is set to *"Anyone with the link can view"* (or replace the URLs with YouTube/Vimeo links from the Admin Vault).

## Local Development & Build
```bash
npm install
npm run dev
npm run build
```

## Deploy to Vercel
1. Push this repo to GitHub (`VYSHUAL`).
2. Import it in Vercel — framework preset is **Vite** (`vercel.json` handles SPA rewrites for `/vault` and immutable caching for `/media/*`).
3. Add the `VITE_FIREBASE_*` and `VITE_ADMIN_EMAILS` environment variables in Vercel Project Settings and redeploy.
4. Add your `*.vercel.app` (and custom domain) to Firebase Authentication → Authorized domains.
