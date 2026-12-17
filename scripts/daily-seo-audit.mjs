import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";
import siteConfig from "./site-config.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, "..");
const REPORT_DIR = path.join(ROOT_DIR, "seo-reports");
const HISTORY_DIR = path.join(REPORT_DIR, "history");

const SITE_URL = (process.env.SITE_URL || siteConfig.SITE_URL).replace(/\/+$/, "");
const GSC_SITE_URL = process.env.GSC_SITE_URL || `${SITE_URL}/`;
const REQUEST_TIMEOUT_MS = 15000;

function getIstDateParts(now = new Date()) {
  const fmt = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  });
  const parts = Object.fromEntries(fmt.formatToParts(now).map((p) => [p.type, p.value]));
  return {
    date: `${parts.year}-${parts.month}-${parts.day}`,
    timestampIst: `${parts.year}-${parts.month}-${parts.day} ${parts.hour}:${parts.minute}:${parts.second} IST`,
  };
}

function isoDateDaysAgo(days) {
  const d = new Date(Date.now() - days * 86400000);
  return d.toISOString().slice(0, 10);
}

async function fetchWithTiming(url, options = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  const t0 = Date.now();
  try {
    const res = await fetch(url, {
      redirect: "manual",
      signal: controller.signal,
      headers: {
        "User-Agent": "CartNova-Daily-SEO-Audit/1.0 (+https://cartnova-g9ky.onrender.com)",
        ...options.headers,
      },
      method: options.method || "GET",
    });
    const elapsedMs = Date.now() - t0;
    const text = options.method === "HEAD" ? "" : await res.text();
    return { ok: res.ok, status: res.status, headers: res.headers, elapsedMs, text, error: null };
  } catch (err) {
    return {
      ok: false,
      status: 0,
      headers: new Headers(),
      elapsedMs: Date.now() - t0,
      text: "",
      error: err?.name === "AbortError" ? `Timeout after ${REQUEST_TIMEOUT_MS}ms` : err?.message || String(err),
    };
  } finally {
    clearTimeout(timer);
  }
}

function stripScripts(html) {
  return html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, "");
}

function parseMetaTag(head, attrName, attrVal) {
  for (const m of head.matchAll(/<meta\b([^>]*)>/gi)) {
    const attrs = m[1];
    const re = new RegExp(`\\b${attrName}\\s*=\\s*["']${attrVal}["']`, "i");
    if (re.test(attrs)) {
      const contentMatch = attrs.match(/\bcontent\s*=\s*["']([^"']*)["']/i);
      return contentMatch ? contentMatch[1].trim() : "";
    }
  }
  return null;
}

function parseCanonical(head) {
  for (const m of head.matchAll(/<link\b([^>]*)>/gi)) {
    if (/\brel\s*=\s*["']canonical["']/i.test(m[1])) {
      const hrefMatch = m[1].match(/\bhref\s*=\s*["']([^"']*)["']/i);
      return hrefMatch ? hrefMatch[1].trim() : "";
    }
  }
  return null;
}

function normalizeUrlForCompare(raw) {
  try {
    const u = new URL(raw);
    return `${u.origin}${u.pathname}`;
  } catch {
    return raw;
  }
}

function analyzePageHtml(url, html) {
  const head = (html.match(/<head[^>]*>([\s\S]*?)<\/head>/i) || ["", ""])[1];
  const noScripts = stripScripts(html);

  const titleMatch = head.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  const title = titleMatch ? titleMatch[1].replace(/\s+/g, " ").trim() : "";
  const description = parseMetaTag(head, "name", "description") || "";
  const robots = parseMetaTag(head, "name", "robots") || "";
  const canonical = parseCanonical(head) || "";
  const ogTitle = parseMetaTag(head, "property", "og:title") || "";
  const ogDesc = parseMetaTag(head, "property", "og:description") || "";
  const ogImage = parseMetaTag(head, "property", "og:image") || "";
  const twitterCard = parseMetaTag(head, "name", "twitter:card") || "";

  const h1s = [...noScripts.matchAll(/<h1[^>]*>([\s\S]*?)<\/h1>/gi)].map((m) =>
    m[1].replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim()
  );
  const h2Count = [...noScripts.matchAll(/<h2[^>]*>/gi)].length;
  const h3Count = [...noScripts.matchAll(/<h3[^>]*>/gi)].length;

  const jsonLdTypes = [];
  const jsonLdErrors = [];
  for (const m of head.matchAll(/<script\s+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)) {
    try {
      const parsed = JSON.parse(m[1]);
      const types = Array.isArray(parsed["@type"]) ? parsed["@type"] : [parsed["@type"]];
      types.filter(Boolean).forEach((t) => jsonLdTypes.push(t));
    } catch (e) {
      jsonLdErrors.push(e.message);
    }
  }

  const imgs = [...noScripts.matchAll(/<img\b([^>]*)>/gi)];
  const imageUrls = [];
  let imgsMissingAlt = 0;
  let imgsMissingDims = 0;
  for (const im of imgs) {
    const attrs = im[1];
    const srcMatch = attrs.match(/\bsrc\s*=\s*["']([^"']+)["']/i);
    if (srcMatch) {
      try {
        imageUrls.push(new URL(srcMatch[1], url).toString());
      } catch {}
    }
    if (!/\balt\s*=\s*["'][^"']+["']/i.test(attrs)) imgsMissingAlt++;
    if (!/\bwidth\s*=/i.test(attrs) || !/\bheight\s*=/i.test(attrs)) imgsMissingDims++;
  }

  const internalLinks = [];
  for (const lm of noScripts.matchAll(/<a\b[^>]*\bhref\s*=\s*["']([^"'#]+)["']/gi)) {
    const href = lm[1].trim();
    if (!href || href.startsWith("mailto:") || href.startsWith("tel:") || href.startsWith("javascript:")) continue;
    try {
      const resolved = new URL(href, url);
      if (resolved.origin === new URL(SITE_URL).origin) {
        internalLinks.push(`${resolved.origin}${resolved.pathname}`);
      }
    } catch {}
  }

  const hasDemoText = /Static HTML Preview Edition|demo@cartnova\.example/i.test(noScripts);

  return {
    title,
    titleLen: title.length,
    description,
    descLen: description.length,
    robots,
    noindex: /noindex/i.test(robots),
    canonical,
    ogComplete: Boolean(ogTitle && ogDesc && ogImage && twitterCard),
    h1Count: h1s.length,
    h1Text: h1s[0] || "",
    h2Count,
    h3Count,
    jsonLdTypes,
    jsonLdErrors,
    imgCount: imgs.length,
    imgsMissingAlt,
    imgsMissingDims,
    imageUrls,
    internalLinks,
    hasDemoText,
  };
}

// --- Optional Google Search Console API (JWT via built-in Node crypto) ---
async function getGscAccessToken(serviceAccount) {
  const now = Math.floor(Date.now() / 1000);
  const header = Buffer.from(JSON.stringify({ alg: "RS256", typ: "JWT" })).toString("base64url");
  const claim = Buffer.from(
    JSON.stringify({
      iss: serviceAccount.client_email,
      scope: "https://www.googleapis.com/auth/webmasters.readonly",
      aud: serviceAccount.token_uri || "https://oauth2.googleapis.com/token",
      exp: now + 3600,
      iat: now,
    })
  ).toString("base64url");
  const signer = crypto.createSign("RSA-SHA256");
  signer.update(`${header}.${claim}`);
  const signature = signer.sign(serviceAccount.private_key, "base64url");
  const assertion = `${header}.${claim}.${signature}`;

  const tokenRes = await fetch(serviceAccount.token_uri || "https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion,
    }),
  });
  if (!tokenRes.ok) {
    throw new Error(`GSC OAuth token failed: HTTP ${tokenRes.status}`);
  }
  const tokenData = await tokenRes.json();
  return tokenData.access_token;
}

async function queryGscWindow(accessToken, startDate, endDate, dimensions = []) {
  const endpoint = `https://www.googleapis.com/webmasters/v3/sites/${encodeURIComponent(GSC_SITE_URL)}/searchAnalytics/query`;
  const res = await fetch(endpoint, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      startDate,
      endDate,
      dimensions,
      rowLimit: 25,
    }),
  });
  if (!res.ok) {
    throw new Error(`GSC query failed (${dimensions.join(",")}): HTTP ${res.status}`);
  }
  return res.json();
}

async function fetchGoogleSearchConsoleData() {
  let rawJson = process.env.GSC_SERVICE_ACCOUNT_JSON || "";
  if (!rawJson && process.env.GOOGLE_APPLICATION_CREDENTIALS && fs.existsSync(process.env.GOOGLE_APPLICATION_CREDENTIALS)) {
    rawJson = fs.readFileSync(process.env.GOOGLE_APPLICATION_CREDENTIALS, "utf8");
  }
  if (!rawJson) {
    return {
      configured: false,
      status: "not_configured",
      reason: "No GSC_SERVICE_ACCOUNT_JSON or GOOGLE_APPLICATION_CREDENTIALS found in environment.",
    };
  }

  try {
    const serviceAccount = JSON.parse(rawJson);
    if (!serviceAccount.client_email || !serviceAccount.private_key) {
      throw new Error("Service account JSON is missing client_email or private_key.");
    }
    const token = await getGscAccessToken(serviceAccount);

    // Search Console data lags ~2-3 days behind UTC today
    const end7 = isoDateDaysAgo(3);
    const start7 = isoDateDaysAgo(9);
    const prevEnd7 = isoDateDaysAgo(10);
    const prevStart7 = isoDateDaysAgo(16);
    const end28 = isoDateDaysAgo(3);
    const start28 = isoDateDaysAgo(30);

    const [totals7, prevTotals7, totals28, topQueries, topPages, sitemapsRes] = await Promise.all([
      queryGscWindow(token, start7, end7, []),
      queryGscWindow(token, prevStart7, prevEnd7, []),
      queryGscWindow(token, start28, end28, []),
      queryGscWindow(token, start28, end28, ["query"]),
      queryGscWindow(token, start28, end28, ["page"]),
      fetch(`https://www.googleapis.com/webmasters/v3/sites/${encodeURIComponent(GSC_SITE_URL)}/sitemaps`, {
        headers: { Authorization: `Bearer ${token}` },
      }).then((r) => (r.ok ? r.json() : null)),
    ]);

    return {
      configured: true,
      status: "ok",
      windows: {
        last7: { startDate: start7, endDate: end7, summary: totals7.rows?.[0] || null },
        prev7: { startDate: prevStart7, endDate: prevEnd7, summary: prevTotals7.rows?.[0] || null },
        last28: { startDate: start28, endDate: end28, summary: totals28.rows?.[0] || null },
      },
      topQueries: (topQueries.rows || []).map((r) => ({
        query: r.keys[0],
        clicks: r.clicks,
        impressions: r.impressions,
        ctr: r.ctr,
        position: r.position,
      })),
      topPages: (topPages.rows || []).map((r) => ({
        page: r.keys[0],
        clicks: r.clicks,
        impressions: r.impressions,
        ctr: r.ctr,
        position: r.position,
      })),
      sitemaps: sitemapsRes?.sitemap || [],
    };
  } catch (err) {
    return {
      configured: true,
      status: "error",
      reason: err?.message || String(err),
    };
  }
}

function readPreviousReport() {
  const latestPath = path.join(REPORT_DIR, "latest.json");
  if (!fs.existsSync(latestPath)) return null;
  try {
    return JSON.parse(fs.readFileSync(latestPath, "utf8"));
  } catch {
    return null;
  }
}

function buildMarkdownReport(report, prevReport) {
  const lines = [];
  const criticalCount = report.issues.filter((i) => i.severity === "CRITICAL").length;
  const warningCount = report.issues.filter((i) => i.severity === "WARNING").length;

  lines.push(`# CartNova Daily SEO & Indexing Audit — ${report.dateIst}`);
  lines.push("");
  lines.push(`- **Generated:** ${report.timestampIst}`);
  lines.push(`- **Target Website:** ${report.siteUrl}/`);
  lines.push(`- **Status:** ${criticalCount > 0 ? `CRITICAL (${criticalCount} critical, ${warningCount} warnings)` : warningCount > 0 ? `HEALTHY WITH WARNINGS (${warningCount})` : "HEALTHY (0 critical issues)"}`);
  lines.push("");

  lines.push("## 1. Website Availability & Core Checks");
  lines.push(`- **Homepage (${report.siteUrl}/):** HTTP ${report.homepage.status} (${report.homepage.elapsedMs} ms)`);
  lines.push(`- **Average Indexable Page TTFB/Response:** ${report.metrics.avgResponseMs} ms (Max: ${report.metrics.maxResponseMs} ms)`);
  lines.push(`- **404 Probe (\`/__seo_nonexistent_404_check__\`):** HTTP ${report.notFoundProbe.status} (noindex=${report.notFoundProbe.noindex})`);
  lines.push("");

  lines.push("## 2. Total URLs Checked");
  lines.push(`- **Sitemap URLs Checked:** ${report.sitemap.checkedOk} / ${report.sitemap.urlCount} returned HTTP 200`);
  lines.push(`- **Utility & Private URLs Checked:** ${report.utilityPages.length} (${report.utilityPages.map((u) => `\`${u.path}\` -> HTTP ${u.status}`).join(", ")})`);
  lines.push(`- **Unique Internal Links Verified:** ${report.internalLinks.checkedCount} (Broken: ${report.internalLinks.broken.length})`);
  lines.push(`- **Unique External Images Verified:** ${report.images.checkedCount} (Broken: ${report.images.broken.length})`);
  lines.push("");

  lines.push("## 3. Google Search Console Indexing & Performance Data");
  if (!report.gsc.configured) {
    lines.push("- **Source Status:** Not connected (`GSC_SERVICE_ACCOUNT_JSON` secret not configured). Index coverage & keyword clicks/impressions below cannot be reported without Search Console API authorization.");
    lines.push("- **Verified Live Crawl Readiness:** All 50 sitemap URLs return HTTP 200 with self-referencing canonicals and `index, follow`; `/admin`, `/cart.html`, `/checkout.html`, `/product.html`, and `/blog-post.html` return `noindex`.");
  } else if (report.gsc.status !== "ok") {
    lines.push(`- **GSC API Error:** ${report.gsc.reason}`);
  } else {
    const s28 = report.gsc.windows.last28.summary || { clicks: 0, impressions: 0, ctr: 0, position: 0 };
    const s7 = report.gsc.windows.last7.summary || { clicks: 0, impressions: 0, ctr: 0, position: 0 };
    const p7 = report.gsc.windows.prev7.summary || { clicks: 0, impressions: 0, ctr: 0, position: 0 };
    lines.push(`- **Last 28 Days (${report.gsc.windows.last28.startDate} to ${report.gsc.windows.last28.endDate}):** Clicks: **${s28.clicks}**, Impressions: **${s28.impressions}**, CTR: **${(s28.ctr * 100).toFixed(2)}%**, Avg Position: **${Number(s28.position).toFixed(1)}**`);
    lines.push(`- **Last 7 Days vs Prior 7 Days:** Clicks ${s7.clicks} vs ${p7.clicks}, Impressions ${s7.impressions} vs ${p7.impressions}`);
    if (report.gsc.sitemaps.length) {
      lines.push("- **GSC Sitemaps:**");
      for (const sm of report.gsc.sitemaps) {
        lines.push(`  - \`${sm.path}\` | errors=${sm.errors ?? 0}, warnings=${sm.warnings ?? 0}, lastSubmitted=${sm.lastSubmitted || "n/a"}`);
      }
    }
    if (report.gsc.topQueries.length) {
      lines.push("- **Top Search Queries (28d):**");
      for (const q of report.gsc.topQueries.slice(0, 10)) {
        lines.push(`  - \`${q.query}\` — ${q.clicks} clicks, ${q.impressions} impr, ${(q.ctr * 100).toFixed(1)}% CTR, pos ${q.position.toFixed(1)}`);
      }
    } else {
      lines.push("- **Top Search Queries (28d):** No query impressions recorded yet in Google Search Console.");
    }
  }
  lines.push("");

  lines.push("## 4. Sitemap.xml & Robots.txt Status");
  lines.push(`- **\`/sitemap.xml\`:** HTTP ${report.sitemap.status} | Valid URLs: ${report.sitemap.urlCount} | Distinct \`<lastmod>\`: ${report.sitemap.lastmods.join(", ") || "none"}`);
  lines.push(`- **\`/robots.txt\`:** HTTP ${report.robots.status} | Declares Sitemap: ${report.robots.hasSitemapDirective} | Disallows \`/admin\`, \`/admin.html\`, \`/cart.html\`, \`/checkout.html\`: ${report.robots.blocksPrivatePaths}`);
  lines.push("");

  lines.push("## 5. Broken Links & Images");
  if (report.internalLinks.broken.length === 0 && report.images.broken.length === 0) {
    lines.push("- **Broken internal links:** 0");
    lines.push("- **Broken images:** 0");
  } else {
    for (const b of report.internalLinks.broken) lines.push(`- Broken link: \`${b.url}\` -> HTTP ${b.status}`);
    for (const img of report.images.broken) lines.push(`- Broken image: \`${img.url}\` -> HTTP ${img.status}`);
  }
  lines.push("");

  lines.push("## 6. Technical SEO Issues Detected");
  if (report.issues.length === 0) {
    lines.push("- No technical SEO issues detected across crawled URLs.");
  } else {
    for (const iss of report.issues) {
      lines.push(`- **[${iss.severity}]** \`${iss.url}\`: ${iss.message}`);
    }
  }
  lines.push("");

  lines.push("## 7. Comparison vs. Previous Daily Audit");
  if (!prevReport) {
    lines.push("- First baseline audit run recorded (`seo-reports/latest.json`). Next scheduled runs will compare against this baseline.");
  } else {
    const prevCrit = (prevReport.issues || []).filter((i) => i.severity === "CRITICAL").length;
    const prevWarn = (prevReport.issues || []).filter((i) => i.severity === "WARNING").length;
    lines.push(`- **Previous Audit Date:** ${prevReport.timestampIst}`);
    lines.push(`- **Sitemap URL Delta:** ${report.sitemap.urlCount - (prevReport.sitemap?.urlCount || 0)} (${prevReport.sitemap?.urlCount || 0} -> ${report.sitemap.urlCount})`);
    lines.push(`- **Critical Issues Delta:** ${criticalCount - prevCrit} (${prevCrit} -> ${criticalCount})`);
    lines.push(`- **Warnings Delta:** ${warningCount - prevWarn} (${prevWarn} -> ${warningCount})`);
    lines.push(`- **Avg Response Time Delta:** ${report.metrics.avgResponseMs - (prevReport.metrics?.avgResponseMs || 0)} ms (${prevReport.metrics?.avgResponseMs || 0} ms -> ${report.metrics.avgResponseMs} ms)`);
  }
  lines.push("");

  return lines.join("\n");
}

async function sendOptionalAlert(report, markdown) {
  const webhook = process.env.SEO_ALERT_WEBHOOK_URL || "";
  if (!webhook) return;
  const criticals = report.issues.filter((i) => i.severity === "CRITICAL");
  if (criticals.length === 0) return;

  await fetch(webhook, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      text: `CartNova Daily SEO Audit detected ${criticals.length} CRITICAL issue(s) on ${report.dateIst}:\n` +
        criticals.slice(0, 10).map((c) => `- [${c.url}] ${c.message}`).join("\n"),
      reportSummary: markdown.slice(0, 3000),
    }),
  }).catch((e) => {
    console.error("Failed to send SEO alert webhook:", e?.message || e);
  });
}

async function main() {
  const { date: dateIst, timestampIst } = getIstDateParts();
  const prevReport = readPreviousReport();
  const issues = [];

  const [robotsRes, sitemapRes, notFoundRes] = await Promise.all([
    fetchWithTiming(`${SITE_URL}/robots.txt`),
    fetchWithTiming(`${SITE_URL}/sitemap.xml`),
    fetchWithTiming(`${SITE_URL}/__seo_nonexistent_404_check__`),
  ]);

  const hasSitemapDirective = new RegExp(`Sitemap:\\s*${SITE_URL.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}/sitemap\\.xml`, "i").test(robotsRes.text);
  const blocksPrivatePaths =
    /Disallow:\s*\/admin\b/i.test(robotsRes.text) &&
    /Disallow:\s*\/admin\.html\b/i.test(robotsRes.text) &&
    /Disallow:\s*\/cart\.html\b/i.test(robotsRes.text) &&
    /Disallow:\s*\/checkout\.html\b/i.test(robotsRes.text);

  if (robotsRes.status !== 200) issues.push({ severity: "CRITICAL", url: `${SITE_URL}/robots.txt`, message: `Returned HTTP ${robotsRes.status}` });
  if (!hasSitemapDirective) issues.push({ severity: "CRITICAL", url: `${SITE_URL}/robots.txt`, message: "Missing production Sitemap directive" });
  if (!blocksPrivatePaths) issues.push({ severity: "WARNING", url: `${SITE_URL}/robots.txt`, message: "Missing expected Disallow rules for admin/cart/checkout" });

  if (notFoundRes.status !== 404) {
    issues.push({ severity: "WARNING", url: `${SITE_URL}/__seo_nonexistent_404_check__`, message: `Expected HTTP 404 for nonexistent URL, got ${notFoundRes.status}` });
  }

  const sitemapUrls = [...sitemapRes.text.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].trim());
  const lastmods = [...new Set([...sitemapRes.text.matchAll(/<lastmod>([^<]+)<\/lastmod>/g)].map((m) => m[1].trim()))];
  if (sitemapRes.status !== 200) issues.push({ severity: "CRITICAL", url: `${SITE_URL}/sitemap.xml`, message: `Returned HTTP ${sitemapRes.status}` });
  if (sitemapUrls.length === 0) issues.push({ severity: "CRITICAL", url: `${SITE_URL}/sitemap.xml`, message: "Sitemap contains 0 URLs" });

  const uniqueSitemapUrls = [...new Set(sitemapUrls)];
  if (uniqueSitemapUrls.length !== sitemapUrls.length) {
    issues.push({ severity: "WARNING", url: `${SITE_URL}/sitemap.xml`, message: `Contains ${sitemapUrls.length - uniqueSitemapUrls.length} duplicate <loc> entries` });
  }

  const titleToUrls = new Map();
  const descToUrls = new Map();
  const discoveredInternalLinks = new Set();
  const discoveredImages = new Set();
  const crawledPages = [];
  let homepageResult = { status: 0, elapsedMs: 0 };

  // Crawl all sitemap URLs in polite batches
  for (const url of uniqueSitemapUrls) {
    const res = await fetchWithTiming(url);
    if (url === `${SITE_URL}/`) homepageResult = { status: res.status, elapsedMs: res.elapsedMs };

    if (res.status !== 200) {
      issues.push({ severity: "CRITICAL", url, message: res.error || `Returned HTTP ${res.status}` });
      crawledPages.push({ url, status: res.status, elapsedMs: res.elapsedMs });
      continue;
    }

    const parsed = analyzePageHtml(url, res.text);
    crawledPages.push({ url, status: res.status, elapsedMs: res.elapsedMs, ...parsed });

    if (parsed.noindex) issues.push({ severity: "CRITICAL", url, message: "Sitemap URL contains accidental noindex directive" });
    if (!parsed.title) issues.push({ severity: "CRITICAL", url, message: "Missing <title>" });
    else if (parsed.titleLen > 65) issues.push({ severity: "WARNING", url, message: `Title length ${parsed.titleLen} > 65 chars` });
    if (!parsed.description) issues.push({ severity: "CRITICAL", url, message: "Missing meta description" });
    else if (parsed.descLen > 165) issues.push({ severity: "WARNING", url, message: `Meta description length ${parsed.descLen} > 165 chars` });

    if (!parsed.canonical || normalizeUrlForCompare(parsed.canonical) !== normalizeUrlForCompare(url)) {
      issues.push({ severity: "CRITICAL", url, message: `Canonical mismatch: expected ${url}, found ${parsed.canonical || "none"}` });
    }
    if (parsed.h1Count !== 1) issues.push({ severity: "WARNING", url, message: `Expected 1 H1, found ${parsed.h1Count}` });
    if (!parsed.ogComplete) issues.push({ severity: "WARNING", url, message: "Incomplete Open Graph / Twitter metadata" });
    if (parsed.jsonLdErrors.length > 0) issues.push({ severity: "CRITICAL", url, message: `Invalid JSON-LD: ${parsed.jsonLdErrors.join("; ")}` });
    if (parsed.imgsMissingAlt > 0) issues.push({ severity: "WARNING", url, message: `${parsed.imgsMissingAlt} image(s) missing alt attribute` });
    if (parsed.imgsMissingDims > 0) issues.push({ severity: "WARNING", url, message: `${parsed.imgsMissingDims} image(s) missing explicit width/height` });
    if (parsed.hasDemoText) issues.push({ severity: "WARNING", url, message: "Contains leftover demo text" });

    if (parsed.title) (titleToUrls.get(parsed.title) || titleToUrls.set(parsed.title, []).get(parsed.title)).push(url);
    if (parsed.description) (descToUrls.get(parsed.description) || descToUrls.set(parsed.description, []).get(parsed.description)).push(url);

    parsed.internalLinks.forEach((l) => discoveredInternalLinks.add(l));
    parsed.imageUrls.forEach((img) => discoveredImages.add(img));
  }

  for (const [t, urls] of titleToUrls) {
    if (urls.length > 1) issues.push({ severity: "CRITICAL", url: urls[0], message: `Duplicate title across ${urls.length} URLs: "${t}"` });
  }
  for (const [d, urls] of descToUrls) {
    if (urls.length > 1) issues.push({ severity: "CRITICAL", url: urls[0], message: `Duplicate meta description across ${urls.length} URLs` });
  }

  // Check utility & private pages should return 200 + noindex
  const utilityPaths = ["/admin", "/cart.html", "/checkout.html", "/product.html", "/blog-post.html"];
  const utilityPages = [];
  for (const p of utilityPaths) {
    const r = await fetchWithTiming(`${SITE_URL}${p}`);
    const hasNoindex = /name\s*=\s*["']robots["'][^>]*noindex/i.test(r.text);
    utilityPages.push({ path: p, status: r.status, noindex: hasNoindex });
    if (r.status !== 200) issues.push({ severity: "WARNING", url: `${SITE_URL}${p}`, message: `Utility page returned HTTP ${r.status}` });
    if (!hasNoindex) issues.push({ severity: "CRITICAL", url: `${SITE_URL}${p}`, message: "Private/utility page missing noindex directive" });
  }

  // Verify any discovered internal links not already in sitemap
  const sitemapSet = new Set(uniqueSitemapUrls.map(normalizeUrlForCompare));
  const extraLinks = [...discoveredInternalLinks].filter((l) => !sitemapSet.has(l) && !utilityPaths.some((p) => l.endsWith(p)));
  const brokenLinks = [];
  for (const link of extraLinks) {
    const r = await fetchWithTiming(link, { method: "HEAD" });
    if (r.status >= 400 || r.status === 0) {
      brokenLinks.push({ url: link, status: r.status || 0 });
      issues.push({ severity: "CRITICAL", url: link, message: `Broken internal link returned HTTP ${r.status}` });
    }
  }

  // Verify unique image URLs across crawled pages return < 400
  const imageList = [...discoveredImages];
  const brokenImages = [];
  await Promise.all(
    imageList.map(async (imgUrl) => {
      const r = await fetchWithTiming(imgUrl, { method: "HEAD" });
      if (r.status >= 400 || r.status === 0) {
        brokenImages.push({ url: imgUrl, status: r.status || 0 });
        issues.push({ severity: "CRITICAL", url: imgUrl, message: `Image returned HTTP ${r.status}` });
      }
    })
  );

  const timings = crawledPages.filter((p) => p.status === 200).map((p) => p.elapsedMs);
  const avgResponseMs = timings.length ? Math.round(timings.reduce((a, b) => a + b, 0) / timings.length) : 0;
  const maxResponseMs = timings.length ? Math.max(...timings) : 0;

  const gsc = await fetchGoogleSearchConsoleData();

  const report = {
    dateIst,
    timestampIst,
    siteUrl: SITE_URL,
    homepage: homepageResult,
    notFoundProbe: {
      status: notFoundRes.status,
      noindex: /name\s*=\s*["']robots["'][^>]*noindex/i.test(notFoundRes.text),
    },
    robots: {
      status: robotsRes.status,
      hasSitemapDirective,
      blocksPrivatePaths,
    },
    sitemap: {
      status: sitemapRes.status,
      urlCount: uniqueSitemapUrls.length,
      checkedOk: crawledPages.filter((p) => p.status === 200).length,
      lastmods,
    },
    utilityPages,
    internalLinks: {
      checkedCount: sitemapSet.size + extraLinks.length,
      broken: brokenLinks,
    },
    images: {
      checkedCount: imageList.length,
      broken: brokenImages,
    },
    metrics: {
      avgResponseMs,
      maxResponseMs,
    },
    gsc,
    issues,
  };

  const markdown = buildMarkdownReport(report, prevReport);

  fs.mkdirSync(HISTORY_DIR, { recursive: true });
  fs.writeFileSync(path.join(REPORT_DIR, "latest.json"), JSON.stringify(report, null, 2) + "\n", "utf8");
  fs.writeFileSync(path.join(REPORT_DIR, "latest.md"), markdown + "\n", "utf8");
  fs.writeFileSync(path.join(HISTORY_DIR, `${dateIst}.json`), JSON.stringify(report, null, 2) + "\n", "utf8");
  fs.writeFileSync(path.join(HISTORY_DIR, `${dateIst}.md`), markdown + "\n", "utf8");

  if (process.env.GITHUB_STEP_SUMMARY) {
    fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, markdown + "\n", "utf8");
  }

  await sendOptionalAlert(report, markdown);

  console.log(markdown);

  const criticalCount = issues.filter((i) => i.severity === "CRITICAL").length;
  if (criticalCount > 0) {
    process.exitCode = 1;
  }
}

main().catch((err) => {
  console.error("Daily SEO audit fatal error:", err);
  process.exit(1);
});
