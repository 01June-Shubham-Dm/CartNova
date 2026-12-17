import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import siteConfig from "./site-config.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SITEMAP_PATH = path.resolve(__dirname, "..", "cartnova-html", "sitemap.xml");
const INDEXNOW_KEY = "d4e8f9a1c3b7420891e56a2c4f8d7103";
const HOST = new URL(siteConfig.SITE_URL).host;

async function main() {
  const xml = fs.readFileSync(SITEMAP_PATH, "utf8");
  const urls = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].trim());
  const payload = {
    host: HOST,
    key: INDEXNOW_KEY,
    keyLocation: `https://${HOST}/${INDEXNOW_KEY}.txt`,
    urlList: urls,
  };

  const res = await fetch("https://api.indexnow.org/indexnow", {
    method: "POST",
    headers: { "Content-Type": "application/json; charset=utf-8" },
    body: JSON.stringify(payload),
  });

  const body = await res.text();
  console.log(`IndexNow response: HTTP ${res.status} (${urls.length} URLs submitted)${body ? ` — ${body}` : ""}`);
  if (res.status < 200 || res.status >= 300) {
    process.exit(1);
  }
}

main();
