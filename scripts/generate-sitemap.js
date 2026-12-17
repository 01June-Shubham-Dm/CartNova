"use strict";

const fs = require("node:fs");
const path = require("node:path");
const { SITE_URL } = require("./site-config.js");

const ROOT_DIR = path.resolve(__dirname, "..");
const HTML_DIR = path.join(ROOT_DIR, "cartnova-html");
const SITEMAP_PATH = path.join(HTML_DIR, "sitemap.xml");

const EXCLUDED_FILES = new Set([
  "admin.html",
  "cart.html",
  "checkout.html",
  "product.html",
  "blog-post.html",
  "404.html",
]);

function walkHtmlFiles(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === "assets") continue;
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walkHtmlFiles(fullPath, out);
    } else if (entry.isFile() && entry.name.endsWith(".html")) {
      out.push(fullPath);
    }
  }
  return out.sort();
}

function getMetadataForRoute(relPath) {
  if (relPath === "index.html") return { urlPath: "/", changefreq: "daily", priority: "1.0", rank: 1 };
  if (relPath === "shop.html") return { urlPath: "/shop.html", changefreq: "daily", priority: "0.9", rank: 2 };
  if (relPath === "blog.html") return { urlPath: "/blog.html", changefreq: "weekly", priority: "0.8", rank: 3 };
  if (relPath === "about.html") return { urlPath: "/about.html", changefreq: "monthly", priority: "0.6", rank: 4 };
  if (relPath === "contact.html") return { urlPath: "/contact.html", changefreq: "monthly", priority: "0.6", rank: 5 };
  if (relPath === "policies/index.html") return { urlPath: "/policies", changefreq: "monthly", priority: "0.6", rank: 6 };

  if (relPath.startsWith("categories/") && relPath.endsWith("/index.html")) {
    const slug = relPath.slice("categories/".length, -"/index.html".length);
    return { urlPath: `/categories/${encodeURIComponent(slug)}/`, changefreq: "weekly", priority: "0.8", rank: 7 };
  }
  if (relPath.startsWith("products/") && relPath.endsWith("/index.html")) {
    const slug = relPath.slice("products/".length, -"/index.html".length);
    return { urlPath: `/products/${encodeURIComponent(slug)}/`, changefreq: "weekly", priority: "0.85", rank: 8 };
  }
  if (relPath.startsWith("blog/") && relPath.endsWith("/index.html")) {
    const slug = relPath.slice("blog/".length, -"/index.html".length);
    return { urlPath: `/blog/${encodeURIComponent(slug)}/`, changefreq: "monthly", priority: "0.75", rank: 9 };
  }

  const cleanRel = relPath.endsWith("/index.html")
    ? `/${relPath.slice(0, -"/index.html".length)}/`
    : `/${relPath}`;
  return { urlPath: cleanRel, changefreq: "monthly", priority: "0.5", rank: 10 };
}

function main() {
  const files = walkHtmlFiles(HTML_DIR);
  const urlEntries = [];

  for (const filePath of files) {
    const relPath = path.relative(HTML_DIR, filePath).replace(/\\/g, "/");
    if (EXCLUDED_FILES.has(relPath) || /^google[0-9a-f]+\.html$/i.test(relPath)) continue;

    const html = fs.readFileSync(filePath, "utf8");
    const robotsMatch = html.match(/<meta[^>]+name=["']robots["'][^>]*content=["']([^"']*)["']/i);
    if (robotsMatch && /noindex/i.test(robotsMatch[1])) continue;

    const meta = getMetadataForRoute(relPath);
    const stat = fs.statSync(filePath);
    const lastmod = stat.mtime.toISOString().slice(0, 10);

    urlEntries.push({
      loc: `${SITE_URL}${meta.urlPath}`,
      lastmod,
      changefreq: meta.changefreq,
      priority: meta.priority,
      rank: meta.rank,
    });
  }

  urlEntries.sort((a, b) => a.rank - b.rank || a.loc.localeCompare(b.loc));

  const xmlEntries = urlEntries
    .map(
      (u) => `  <url>
    <loc>${u.loc}</loc>
    <lastmod>${u.lastmod}</lastmod>
    <changefreq>${u.changefreq}</changefreq>
    <priority>${u.priority}</priority>
  </url>`
    )
    .join("\n");

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${xmlEntries}
</urlset>
`;

  fs.writeFileSync(SITEMAP_PATH, xml, "utf8");
  console.log(`Generated ${SITEMAP_PATH} with ${urlEntries.length} URLs for ${SITE_URL}`);
}

main();
