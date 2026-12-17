# CartNova SEO & Website Maintenance Checklist

This checklist complements the automated daily workflow in [`.github/workflows/daily-seo-audit.yml`](../.github/workflows/daily-seo-audit.yml) (`08:00 AM IST` daily) and [`scripts/daily-seo-audit.mjs`](../scripts/daily-seo-audit.mjs).

---

## Daily Maintenance (Automated at 08:00 AM IST + 5-Minute Review)

1. **Website Availability & Speed**
   - Verify HTTP `200` on homepage, `sitemap.xml`, `robots.txt`, and all `50` indexable URLs in `seo-reports/latest.md`.
   - Watch for response-time spikes above `800 ms` average or timeouts.
2. **Indexing & Crawl Directives**
   - Confirm zero sitemap URLs contain `noindex`, `4xx/5xx`, or canonical mismatches.
   - Confirm `/admin`, `/cart.html`, `/checkout.html`, `/product.html`, `/blog-post.html`, and 404 probes remain `noindex`.
3. **Broken Links & Missing Images**
   - Verify `0` broken internal links and `0` broken external image URLs in `seo-reports/latest.md`.
4. **Technical & Metadata Regressions**
   - Check `seo-reports/latest.md` for duplicate titles/descriptions, missing `og:image`, invalid JSON-LD blocks, or missing `alt`/dimension attributes.
5. **Search Console Alerts (When `GSC_SERVICE_ACCOUNT_JSON` Is Configured)**
   - Review daily clicks/impressions/CTR deltas and inspect any newly surfaced GSC coverage or sitemap warnings.
   - Never resubmit unchanged URLs repeatedly; use URL Inspection only for newly added or meaningfully updated URLs.

---

## Monthly Maintenance (Deep Quality & Ranking Growth)

1. **Google Search Console Performance Review**
   - Export 28-day vs. prior 28-day query and page reports.
   - Identify queries ranking between **positions 8–25** with high impressions and low CTR; refine page titles, meta descriptions, and visible headings naturally to match search intent.
   - Inspect **Page Indexing** exclusions (Duplicate without user-selected canonical, Crawled – currently not indexed, Soft 404).
2. **Product Page Quality Audit**
   - Verify every product's INR price, discount price, stock count, `SKU`, and category match active store inventory in `cartnova-html/assets/data.js`.
   - Upgrade thin product descriptions with real material, dimension, sizing, or compatibility details (never fabricate specs or reviews).
   - Validate sample product pages with Google Rich Results Test (`Product`, `Offer`, `MerchantReturnPolicy`, `BreadcrumbList`).
3. **Blog & Category Content Expansion**
   - Refresh existing buying guides (`10-wardrobe-essentials-2025`, `style-home-on-budget`, `ultimate-guide-choosing-headphones`, `5-skincare-mistakes`) with internal links to seasonal or high-priority SKUs.
   - Publish 1–2 genuinely helpful, original guides targeting realistic long-tail Indian e-commerce queries (avoiding low-value thin pages or keyword cannibalization).
4. **Core Web Vitals & Mobile Usability**
   - Check Chrome DevTools / PageSpeed Insights (mobile & desktop) for LCP (`< 2.5s`), INP (`< 200ms`), and CLS (`< 0.1`).
   - Confirm modern image delivery (`auto=format` / WebP / AVIF), zero mobile horizontal overflow at `375px`, and working sticky navigation + cart/checkout flows.
5. **Trust, Legal & Business Information Accuracy**
   - Review About, Contact, and Store Policies (`Privacy`, `Terms`, `Shipping`, `Returns`) to ensure phone, WhatsApp, email, address, hours, shipping fees, and return rules remain current.
   - After any catalog or SEO template change, run:
     ```powershell
     node scripts/generate-seo-pages.mjs
     node scripts/daily-seo-audit.mjs
     ```
