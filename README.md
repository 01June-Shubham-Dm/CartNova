# CartNova

> **Your Style. Your Choice. Your Store.**

A modern, responsive multi-category e-commerce storefront featuring Fashion, Electronics, Beauty & Personal Care, Home & Living, Footwear, Accessories, and Kids Collections.

## Repository Structure

```text
CartNova/
├── cartnova-html/       # Standalone Static HTML/CSS/JS Edition + localStorage Admin Panel (deployed on Render)
├── cartnova/            # Full-Stack Next.js 16 + TypeScript + Tailwind CSS + Supabase Edition
└── render.yaml          # Render Blueprint configuration for deploying cartnova-html/
```

## Deploy on Render

### Recommended: Static HTML Edition (`cartnova-html/`) via Blueprint
`render.yaml` at the repository root configures a free **Render Static Site** serving `./cartnova-html` with security headers and zero required environment variables:
- Storefront with 8 categories, 32 products, search, filters, persistent cart, and checkout
- Editorial blog, About page, and Contact page with embedded Rajkot location map
- Clickable Facebook, Instagram, WhatsApp, and Google Business Profile links
- Client-side Admin Panel (`/admin.html`) backed by `localStorage`

**Steps on Render:**
1. Open [dashboard.render.com](https://dashboard.render.com) → **New +** → **Blueprint** (or **Static Site**).
2. Connect the GitHub repository [`01June-Shubham-Dm/CartNova`](https://github.com/01June-Shubham-Dm/CartNova).
3. If deploying manually as a **Static Site** without Blueprint:
   - **Branch**: `main`
   - **Build Command**: *(leave blank)*
   - **Publish Directory**: `cartnova-html`

### Optional: Full-Stack Next.js + Supabase Edition (`cartnova/`)
If you want PostgreSQL persistence, Supabase Auth, and optional Razorpay payments:
1. Create a Supabase project and run [`cartnova/supabase/schema.sql`](cartnova/supabase/schema.sql) and [`cartnova/supabase/seed.sql`](cartnova/supabase/seed.sql).
2. Create a **Render Web Service (Node)** on the `cartnova` root directory (`Root Directory: cartnova`):
   - **Build Command**: `npm install && npm run build`
   - **Start Command**: `npm run start`
3. Add the environment variables from [`cartnova/.env.local.example`](cartnova/.env.local.example) (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `NEXT_PUBLIC_SITE_URL`).

## Local Development

- **Static HTML Edition**: Open `cartnova-html/index.html` or serve locally:
  ```bash
  npx serve cartnova-html
  ```
- **Next.js Edition**: See [`cartnova/README.md`](cartnova/README.md) for local setup instructions.
