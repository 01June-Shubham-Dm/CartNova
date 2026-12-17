"use strict";

// Single source of truth for the CartNova production base URL.
// Update this URL (or set SITE_URL env var) when moving to a custom domain, then re-run:
//   node scripts/generate-seo-pages.mjs
//   node scripts/generate-sitemap.js
const SITE_URL = (process.env.SITE_URL || "https://cartnova-g9ky.onrender.com").replace(/\/+$/, "");

module.exports = {
  SITE_URL,
};
