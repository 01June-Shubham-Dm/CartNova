import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";
import siteConfig from "./site-config.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, "..");
const HTML_DIR = path.join(ROOT_DIR, "cartnova-html");
const DATA_PATH = path.join(HTML_DIR, "assets", "data.js");

const SITE_URL = siteConfig.SITE_URL;
const LASTMOD = "2026-12-17";
const STYLES_ASSET_VERSION = "20261228a";
const ASSET_VERSION = "20261228a";
const DATA_ASSET_VERSION = "20261228a";
const GTM_ID = "GTM-NMZ5VW3K";
const ADSENSE_CLIENT = "ca-pub-9041728530401183";

const FACEBOOK_ICON = `<svg viewBox="0 0 24 24" width="15" height="15" fill="currentColor" aria-hidden="true"><path d="M13.5 22v-8.2h2.75l.41-3.2H13.5V8.55c0-.93.26-1.56 1.59-1.56H16.8V4.12c-.3-.04-1.32-.12-2.51-.12-2.48 0-4.19 1.52-4.19 4.3v2.3H7.3v3.2h2.8V22h3.4z"/></svg>`;
const INSTAGRAM_ICON = `<svg viewBox="0 0 24 24" width="15" height="15" fill="currentColor" aria-hidden="true"><path d="M7.5 2h9A5.5 5.5 0 0 1 22 7.5v9a5.5 5.5 0 0 1-5.5 5.5h-9A5.5 5.5 0 0 1 2 16.5v-9A5.5 5.5 0 0 1 7.5 2zm0 2A3.5 3.5 0 0 0 4 7.5v9A3.5 3.5 0 0 0 7.5 20h9a3.5 3.5 0 0 0 3.5-3.5v-9A3.5 3.5 0 0 0 16.5 4h-9zm9.75 1.5a1.25 1.25 0 1 1 0 2.5 1.25 1.25 0 0 1 0-2.5zM12 7a5 5 0 1 1 0 10 5 5 0 0 1 0-10zm0 2a3 3 0 1 0 0 6 3 3 0 0 0 0-6z"/></svg>`;
const WHATSAPP_ICON = `<svg viewBox="0 0 24 24" width="15" height="15" fill="currentColor" aria-hidden="true"><path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91S17.5 2 12.04 2zm5.82 14.12c-.24.68-1.41 1.3-1.95 1.38-.52.08-1.18.11-1.9-.12-.44-.14-1-.33-1.72-.64-3.03-1.31-5.01-4.37-5.16-4.57-.15-.2-1.23-1.64-1.23-3.13 0-1.49.78-2.22 1.06-2.52.28-.3.6-.38.8-.38h.58c.19 0 .44-.07.69.52.24.59.84 2.04.91 2.19.07.15.12.33.02.53-.1.2-.15.33-.3.5-.15.17-.32.39-.45.52-.15.15-.3.31-.13.61.18.3.78 1.29 1.67 2.08 1.15 1.03 2.12 1.35 2.42 1.5.3.15.48.13.66-.07.18-.2.75-.88.95-1.18.2-.3.4-.25.67-.15.28.1 1.75.82 2.05.97.3.15.5.22.58.35.08.13.08.73-.16 1.41z"/></svg>`;
const GOOGLE_BUSINESS_ICON = `<svg viewBox="0 0 24 24" width="15" height="15" fill="currentColor" aria-hidden="true"><path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5A2.5 2.5 0 1 1 12 6.5a2.5 2.5 0 0 1 0 5z"/></svg>`;

const BLOG_SEO_MAP = {
  "10-wardrobe-essentials-2025": {
    title: "10 Wardrobe Essentials for Minimalists | CartNova Blog",
    description:
      "Build a capsule wardrobe with Oxford shirts, tailored outerwear, and sneakers. Explore our minimalist clothing guide and shop CartNova essentials.",
  },
  "style-home-on-budget": {
    title: "Style a Calm Home on a Budget | CartNova Blog",
    description:
      "Interior styling ideas on a budget: warm ambient task lighting, woven throws, and ceramic accents. Explore Home & Living picks at CartNova India.",
  },
  "ultimate-guide-choosing-headphones": {
    title: "Noise-Cancelling Headphones Buying Guide | CartNova Blog",
    description:
      "Compare hybrid ANC, 40-hour battery life, and Bluetooth audio codecs before buying wireless headphones. Read CartNova tech buying advice.",
  },
  "5-skincare-mistakes": {
    title: "5 Daily Skincare Habits for Clear Skin | CartNova Blog",
    description:
      "Improve skin clarity with Vitamin C serum, daily SPF protection, and gentle barrier-safe routines. Explore CartNova beauty guides.",
  },
};

const CATEGORY_SEO_MAP = {
  "womens-fashion": {
    title: "Women's Clothing & Fashion Online India | CartNova",
    description:
      "Shop women's clothing online in India at CartNova: floral dresses, kurti sets, palazzos & cashmere cardigans. Free delivery over ₹999.",
  },
  "mens-fashion": {
    title: "Men's Clothing & Apparel Online India | CartNova",
    description:
      "Shop men's clothing online in India at CartNova: Oxford shirts, slim stretch chinos, leather jackets, and navy blazers with free delivery over ₹999.",
  },
  electronics: {
    title: "Consumer Electronics & Audio Online India | CartNova",
    description:
      "Buy wireless ANC headphones, AMOLED smartwatches, Bluetooth speakers, and mechanical keyboards online at CartNova India with COD and fast shipping.",
  },
  "beauty-personal-care": {
    title: "Skincare & Beauty Products Online India | CartNova",
    description:
      "Shop Vitamin C facial serum, matte lipsticks, argan hair care kits, and luxury fragrance online in India at CartNova with free shipping over ₹999.",
  },
  "home-living": {
    title: "Modern Home Decor & Living Online India | CartNova",
    description:
      "Shop LED desk lamps, organic cotton throws, stoneware planters, and botanical soy candles online at CartNova India with free express shipping above ₹999.",
  },
  "shoes-footwear": {
    title: "Shoes, Sneakers & Boots Online India | CartNova",
    description:
      "Buy handcrafted Chelsea boots, canvas sneakers, knit running shoes, and suede block heels online in India at CartNova with free shipping over ₹999.",
  },
  accessories: {
    title: "Watches, Bags & Fashion Accessories India | CartNova",
    description:
      "Shop minimalist watches, full-grain leather tote bags, polarized aviator sunglasses, and mulberry silk scarves online in India at CartNova.",
  },
  "kids-collection": {
    title: "Kids Clothing, Shoes & Toys Online India | CartNova",
    description:
      "Shop organic cotton kids tees, weatherproof rain boots, animal daypacks, and 500-piece building blocks online in India at CartNova Store.",
  },
};

const BLOG_CATEGORY_MAP = {
  "10-wardrobe-essentials-2025": [
    "mens-fashion",
    "womens-fashion",
    "shoes-footwear",
    "accessories",
  ],
  "style-home-on-budget": ["home-living"],
  "ultimate-guide-choosing-headphones": ["electronics"],
  "5-skincare-mistakes": ["beauty-personal-care"],
};

const BLOG_ENRICHMENT_MAP = {
  "10-wardrobe-essentials-2025": `
        <section class="guide-section">
          <h2>How to Match &amp; Layer Core Capsule Pieces</h2>
          <p>A dependable everyday wardrobe in India balances breathable natural weaves with versatile silhouettes you can wear from weekday desk hours to weekend evenings. Start with structured foundations and layer selectively according to season and occasion.</p>
          <h3>Workwear &amp; Smart-Casual Pairings</h3>
          <ul class="guide-list">
            <li>Pair the <a href="/products/classic-oxford-shirt/">Classic Oxford Shirt</a> with <a href="/products/slim-fit-chinos/">Slim Fit Stretch Chinos</a> for breathable weekday tailoring, or layer with our <a href="/products/formal-blazer-navy/">Tailored Navy Wool Blazer</a> for client meetings.</li>
            <li>For relaxed women's smart-casual looks, combine the <a href="/products/high-waist-palazzo-pants/">High-Waist Crepe Palazzo</a> with natural knitwear such as the <a href="/products/cashmere-cardigan/">Pure Cashmere Crew Cardigan</a>.</li>
            <li>For ethnic-to-fusion occasions, opt for breathable heritage tailoring like the <a href="/products/embroidered-kurti-set/">Chikankari Embroidered Kurti Set</a> or flowy <a href="/products/floral-maxi-dress/">Botanical Floral Maxi Dress</a>.</li>
          </ul>
          <h3>Footwear &amp; Finishing Accessories</h3>
          <p>Minimal accessories elevate foundational outfits without adding wardrobe clutter. Ground tailored denim and chinos in <a href="/products/white-canvas-sneakers/">Court Classic Canvas Sneakers</a> or step up to <a href="/products/leather-chelsea-boots/">handcrafted leather Chelsea boots</a>, finished with a <a href="/products/minimalist-watch-silver/">minimalist silver watch</a> and a <a href="/products/leather-tote-bag/">structured pebble leather tote</a>.</p>
          <h3>Capsule Wardrobe FAQ</h3>
          <ul class="guide-list">
            <li><strong>Which fabrics work best year-round in India?</strong> Combed cotton, light crepe, and breathable knit blends regulate heat well during warmer months and layer effortlessly indoors or during winter evenings.</li>
            <li><strong>Where can I browse individual collections?</strong> Explore curated filters across <a href="/categories/mens-fashion/">Men's Fashion</a>, <a href="/categories/womens-fashion/">Women's Fashion</a>, <a href="/categories/shoes-footwear/">Shoes &amp; Footwear</a>, and <a href="/categories/accessories/">Accessories</a>.</li>
          </ul>
        </section>`,
  "style-home-on-budget": `
        <section class="guide-section">
          <h2>Room-by-Room Styling Checklist on a Budget</h2>
          <p>Refreshing a bedroom, study desk, or living corner does not require replacing heavy furniture. Focusing on warm lighting, layered textiles, and tactile ceramic surfaces transforms both visual warmth and everyday utility at a modest budget.</p>
          <h3>Three High-Impact Living &amp; Workspace Upgrades</h3>
          <ul class="guide-list">
            <li><strong>Upgrade Desk &amp; Reading Lighting:</strong> Replace harsh overhead glare with focused directional task illumination like the <a href="/products/ergonomic-desk-lamp/">Architect LED Task Lamp</a> to define an ergonomic study or reading zone.</li>
            <li><strong>Introduce Tactile Cotton Layers:</strong> Drape a neutral herringbone <a href="/products/handwoven-cotton-throw/">Handloom Organic Cotton Throw</a> across sofas or footboards to soften crisp edges with breathable unbleached texture.</li>
            <li><strong>Anchor Shelves with Ceramic &amp; Scent:</strong> Pair matte botanical vessels such as the <a href="/products/ceramic-planter-set/">Matte Stoneware Planter Trio</a> with subtle natural ambiance from our <a href="/products/scented-candle-collection/">Botanical Soy Candle Quartet</a>.</li>
          </ul>
          <h3>Home Decor Care &amp; Buying FAQ</h3>
          <ul class="guide-list">
            <li><strong>Do unbleached organic cotton throws suit humid Indian climates?</strong> Yes. Handwoven organic cotton offers breathable warmth for air-conditioned rooms without trapping excess heat.</li>
            <li><strong>How can I shop the full decor collection?</strong> Visit our curated <a href="/categories/home-living/">Home &amp; Living category</a>, with free shipping on orders above ₹999.</li>
          </ul>
        </section>`,
  "ultimate-guide-choosing-headphones": `
        <section class="guide-section">
          <h2>Wireless Audio Buying Checklist for Indian Commuters &amp; Remote Work</h2>
          <p>When comparing wireless headphones and desktop audio gear in India, prioritize physical breathability, multi-hour clamping comfort, clean call pickup, and fast USB-C charging alongside Active Noise Cancellation (ANC).</p>
          <h3>Key Technical &amp; Comfort Benchmarks</h3>
          <ul class="guide-list">
            <li><strong>ANC vs. Call Clarity:</strong> Look for hybrid dual-microphone ANC to soften metro, flight, or fan drone, paired with clean vocal pickup for calls—featured in our <a href="/products/wireless-nc-headphones/">Studio ANC Wireless Headphones</a>.</li>
            <li><strong>Long-Session Cushion Breathability:</strong> Lightweight earcups and balanced headband tension reduce heat buildup and ear fatigue during multi-hour workdays.</li>
            <li><strong>Pairing Desk &amp; Portable Audio:</strong> Complement over-ear headphones with a compact travel speaker like the <a href="/products/portable-bt-speaker/">Acoustic 360 Bluetooth Speaker</a>, or pair with wrist activity tracking via the <a href="/products/smart-fitness-watch/">Pulse AMOLED Fitness Watch</a> and responsive typing from the <a href="/products/mechanical-gaming-keyboard/">Tactile Pro Mechanical Keyboard</a>.</li>
          </ul>
          <h3>Audio Buying FAQ</h3>
          <ul class="guide-list">
            <li><strong>How long should ANC headphone batteries last?</strong> Targeting 30+ hours of ANC playback with quick USB-C top-ups ensures reliable multi-day commuting without carrying chargers daily.</li>
            <li><strong>Where can I compare prices across Electronics?</strong> Browse all audio and tech gear in our <a href="/categories/electronics/">Electronics collection</a> with COD and Razorpay UPI support.</li>
          </ul>
        </section>`,
  "5-skincare-mistakes": `
        <section class="guide-section">
          <h2>Building a Practical Morning &amp; Evening Personal Care Routine</h2>
          <p>Effective daily skincare and hair care rely on ingredient stability and consistency rather than overflowing vanity shelves. Focusing on antioxidant daytime protection and gentle nourishment helps avoid barrier sensitivity.</p>
          <h3>Essential Steps &amp; Curated Routine Pairings</h3>
          <ul class="guide-list">
            <li><strong>Morning Antioxidant Step:</strong> Apply a stabilized formula like the <a href="/products/vitamin-c-serum/">Radiance 15% Vitamin C Serum</a> onto clean skin before moisturizer and daily broad-spectrum sunscreen to brighten tone.</li>
            <li><strong>Non-Drying Color &amp; Fragrance:</strong> Choose hydrating everyday pigments such as the <a href="/products/matte-lipstick-collection/">Velvet Matte Lip Quartet</a> and clean signature notes like <a href="/products/luxury-perfume-noir/">Obsidian Noir Eau de Parfum</a>.</li>
            <li><strong>Gentle Scalp &amp; Strand Care:</strong> Pair skin routines with cold-pressed hair conditioning using the <a href="/products/premium-hair-care-kit/">Botanical Argan Hair Ritual</a> for smooth, manageable strands.</li>
          </ul>
          <h3>Skincare &amp; Personal Care FAQ</h3>
          <ul class="guide-list">
            <li><strong>In what order should Vitamin C serum and SPF be applied?</strong> Apply Vitamin C serum right after cleansing onto dry or slightly damp skin, follow with moisturizer if needed, and finish with broad-spectrum SPF 30+ every morning.</li>
            <li><strong>Where can I explore all beauty essentials?</strong> Shop tested favorites in our <a href="/categories/beauty-personal-care/">Beauty &amp; Personal Care collection</a>.</li>
          </ul>
        </section>`,
};

const CATEGORY_GUIDE_MAP = {
  "womens-fashion": {
    tips: [
      "Mix everyday fusion staples like the Chikankari Embroidered Kurti Set with flowy western options such as the Botanical Floral Maxi Dress.",
      "Choose breathable natural drapes and soft layering knits—pair the High-Waist Crepe Palazzo with our Pure Cashmere Crew Cardigan for desk-to-evening versatility.",
      "Check product descriptions carefully for fabric weave, fit notes, and transparent single-price vs discounted INR savings.",
    ],
  },
  "mens-fashion": {
    tips: [
      "Build a dependable rotation starting with breathable 100% combed cotton in the Classic Oxford Shirt paired with Slim Fit Stretch Chinos.",
      "Elevate smart-casual and evening outfits with structured outerwear such as the Full-Grain Leather Bomber or Tailored Navy Wool Blazer.",
      "All orders above ₹999 qualify automatically for free express shipping across India, with COD and Razorpay UPI available at checkout.",
    ],
  },
  electronics: {
    tips: [
      "Compare wireless audio endurance and ergonomic fit across the Studio ANC Wireless Headphones and portable Acoustic 360 Bluetooth Speaker.",
      "Optimize daily productivity and fitness tracking with our Tactile Pro Mechanical Keyboard and Pulse AMOLED Fitness Watch.",
      "Every Electronics item shows real-time stock count, transparent INR discount pricing, and 7-day customer return assistance from Rajkot.",
    ],
  },
  "beauty-personal-care": {
    tips: [
      "Keep skincare simple with stabilized morning antioxidants like the Radiance 15% Vitamin C Serum followed by broad-spectrum sunscreen.",
      "Pair sulfate-free strand nourishment in the Botanical Argan Hair Ritual with hydration-friendly Velvet Matte Lip Quartet shades.",
      "Add Obsidian Noir Eau de Parfum or bundle above ₹999 to unlock complimentary express shipping nationwide.",
    ],
  },
  "home-living": {
    tips: [
      "Balance workspace ergonomics and warm lighting using the Architect LED Task Lamp alongside soft ambient Soy Candle accents.",
      "Introduce natural organic textures effortlessly with the Handloom Organic Cotton Throw and Matte Stoneware Planter Trio.",
      "Curated for modern Indian homes with protective packaging, transparent pricing, and easy Cash on Delivery.",
    ],
  },
  "shoes-footwear": {
    tips: [
      "Select cushioned knit comfort in Velocity Knit Running Shoes for active daily walks or minimalist Court Classic Canvas Sneakers for everyday styling.",
      "Upgrade formal and smart-casual rotation with handcrafted Leather Chelsea Boots or Sculpted Suede Block Heels.",
      "Compare discounted INR prices and stock availability directly on each footwear product page.",
    ],
  },
  accessories: {
    tips: [
      "Choose durable full-grain finishing with our Structured Pebble Leather Tote and timeless Chrono Minimalist Silver Watch.",
      "Add sunny-day glare reduction using Polarized Titanium Aviators or tactile print accents with the Hand-Rolled Mulberry Silk Scarf.",
      "All four signature accessories ship with complimentary express delivery across India over ₹999.",
    ],
  },
  "kids-collection": {
    tips: [
      "Prioritize breathable all-day comfort for active kids with the Organic Dino Graphic Tee Pack and cushioned Explorer Kids Daypack.",
      "Stay ready for monsoon play and indoor STEM learning with All-Weather Kids Rain Boots and Creative Architect 500pc Blocks.",
      "Order toys, school bags, and kids apparel together with COD support and transparent pricing.",
    ],
  },
};

const CATEGORY_GUIDE_PRODUCT_LINKS = {
  accessories: [
    { name: "Structured Pebble Leather Tote", slug: "leather-tote-bag" },
  ],
  "kids-collection": [
    { name: "Organic Dino Graphic Tee Pack", slug: "dino-print-tshirt-set" },
    { name: "Explorer Kids Daypack", slug: "kids-backpack-animal" },
  ],
};

const PRODUCT_SEO_NOTES = {
  "dino-print-tshirt-set":
    "This set includes three pre-shrunk organic cotton jersey tees with water-based graphic prints, suited for everyday play and casual wear. Having three coordinated tees in one pack simplifies weekly dressing rotation. Browse the rest of our Kids Collection to pair them with rain boots, daypacks, or building block sets.",
  "kids-backpack-animal":
    "Built for school days and short outings, this water-resistant daypack features an insulated lunch pocket and a wipe-clean lining for straightforward tidying after spills. A reflective chest strap helps keep the bag steady during movement. Explore the Kids Collection to see matching apparel, rain boots, and building sets.",
  "leather-tote-bag":
    "An everyday structured carryall suited for commutes, errands, and days when you need a tote rather than a backpack. The zip-top closure keeps items contained in transit, and the padded sleeve fits a 15-inch laptop alongside daily essentials. Browse our Accessories collection for watches, sunglasses, and scarves.",
};

function renderCategoryTip(catSlug, tip) {
  let html = escapeHtml(tip);
  const links = CATEGORY_GUIDE_PRODUCT_LINKS[catSlug];
  if (!links) return html;
  for (const { name, slug } of links) {
    const escapedName = escapeHtml(name);
    html = html.replace(
      escapedName,
      `<a href="/products/${encodeURIComponent(slug)}/">${escapedName}</a>`
    );
  }
  return html;
}

const CATEGORY_BLOG_MAP = {
  "mens-fashion": "10-wardrobe-essentials-2025",
  "womens-fashion": "10-wardrobe-essentials-2025",
  "shoes-footwear": "10-wardrobe-essentials-2025",
  accessories: "10-wardrobe-essentials-2025",
  "kids-collection": "10-wardrobe-essentials-2025",
  "home-living": "style-home-on-budget",
  electronics: "ultimate-guide-choosing-headphones",
  "beauty-personal-care": "5-skincare-mistakes",
};

function loadCatalogData() {
  const code = fs.readFileSync(DATA_PATH, "utf8");
  const context = { window: {} };
  vm.runInNewContext(code, context);
  const data = context.window.CARTNOVA_DATA;
  if (!data || !Array.isArray(data.categories) || !Array.isArray(data.products)) {
    throw new Error("Unable to load window.CARTNOVA_DATA from cartnova-html/assets/data.js");
  }
  return data;
}

function escapeHtml(str) {
  return String(str ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function formatINR(amount) {
  return "₹" + Number(amount || 0).toLocaleString("en-IN");
}

function effectivePrice(product) {
  if (
    product.discount_price &&
    Number(product.discount_price) > 0 &&
    Number(product.discount_price) < Number(product.price)
  ) {
    return Number(product.discount_price);
  }
  return Number(product.price);
}

function discountPercent(price, discountPrice) {
  if (!discountPrice || discountPrice <= 0 || discountPrice >= price) return 0;
  return Math.round(((price - discountPrice) / price) * 100);
}

function fitTitle(primary, suffix = " | CartNova") {
  const full = `${primary}${suffix}`;
  if (full.length <= 59) return full;
  const maxPrimary = 59 - suffix.length;
  const cut = primary.slice(0, Math.max(20, maxPrimary));
  const lastSpace = cut.lastIndexOf(" ");
  const clean = lastSpace > 15 ? cut.slice(0, lastSpace) : cut;
  return `${clean}${suffix}`;
}

const DANGLING_STOP_WORDS = new Set([
  "and",
  "or",
  "for",
  "from",
  "to",
  "with",
  "of",
  "in",
  "on",
  "at",
  "by",
  "the",
  "a",
  "an",
  "as",
  "into",
  "onto",
]);

function trimCleanWords(text, maxLen) {
  let clean = String(text || "").replace(/\s+/g, " ").trim();
  if (clean.length <= maxLen) return clean.replace(/[,:;.\s-]+$/, "");
  const sliced = clean.slice(0, maxLen);
  const lastSpace = sliced.lastIndexOf(" ");
  let cut = (lastSpace > 60 ? sliced.slice(0, lastSpace) : sliced).replace(/[,:;.\s-]+$/, "");
  const parts = cut.split(" ");
  while (parts.length > 5 && DANGLING_STOP_WORDS.has(parts[parts.length - 1].toLowerCase())) {
    parts.pop();
  }
  return parts.join(" ").replace(/[,:;.\s-]+$/, "");
}

function fitDescription(
  primary,
  extra = "Shop online at CartNova India with free shipping over ₹999."
) {
  const cleanPrimary = String(primary || "").replace(/\s+/g, " ").trim();
  if (cleanPrimary.length >= 120 && cleanPrimary.length <= 155) {
    return cleanPrimary.endsWith(".") ? cleanPrimary : `${cleanPrimary}.`;
  }
  const firstSentenceMatch = cleanPrimary.match(/^[^.!?]+[.!?]/);
  const firstSentence = firstSentenceMatch ? firstSentenceMatch[0].trim() : cleanPrimary;
  if (firstSentence.length <= 105) {
    const withExtra = `${firstSentence} ${extra}`;
    if (withExtra.length >= 120 && withExtra.length <= 155) {
      return withExtra;
    }
    if (withExtra.length < 120) {
      return `${withExtra} COD and UPI accepted.`;
    }
    return `${trimCleanWords(withExtra, 154)}.`;
  }
  let combined = cleanPrimary.endsWith(".") ? `${cleanPrimary} ${extra}` : `${cleanPrimary}. ${extra}`;
  if (combined.length < 120) {
    combined += " COD and UPI supported.";
  }
  if (combined.length <= 155) {
    return combined;
  }
  if (firstSentence.length >= 115 && firstSentence.length <= 155) {
    return firstSentence;
  }
  return `${trimCleanWords(combined, 154)}.`;
}

function parseDateToISO(dateStr) {
  const parsed = new Date(dateStr);
  if (Number.isNaN(parsed.getTime())) return LASTMOD;
  return parsed.toISOString().slice(0, 10);
}

function safeJsonLd(obj) {
  return JSON.stringify(obj, null, 2).replace(/<\//g, "<\\/");
}

function renderGtmHead() {
  return `  <!-- Google Tag Manager -->
  <script>(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':
  new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],
  j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src=
  'https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);
  })(window,document,'script','dataLayer','${GTM_ID}');</script>
  <!-- End Google Tag Manager -->`;
}

function renderGtmNoScript() {
  return `  <!-- Google Tag Manager (noscript) -->
  <noscript><iframe src="https://www.googletagmanager.com/ns.html?id=${GTM_ID}"
  height="0" width="0" style="display:none;visibility:hidden"></iframe></noscript>
  <!-- End Google Tag Manager (noscript) -->`;
}

function renderSsrHeader(base, data, activePage = "") {
  const catMenu = data.categories
    .map(
      (c) =>
        `<a href="/categories/${encodeURIComponent(c.slug)}/"><span>${escapeHtml(c.name)}</span><span>→</span></a>`
    )
    .join("");

  return `<!-- SSR:HEADER:START -->
        <a href="#main-content" class="skip-link">Skip to main content</a>
        <header class="site-header">
          <div class="container nav-row">
            <div class="brand-inline-group">
              <button type="button" class="mobile-toggle" aria-label="Toggle Menu" id="mobile-menu-btn">☰</button>
              <a href="/" class="brand">
                <img src="${base}assets/logo.png" alt="CartNova Logo" class="brand-logo" width="44" height="44" decoding="async" />
                <span class="brand-wordmark"><span class="brand-cart">CART</span><span class="brand-nova">NOVA</span></span>
              </a>
            </div>
            <nav class="nav-links" aria-label="Main navigation">
              <a href="/" class="nav-link ${activePage === "home" ? "active" : ""}">Home</a>
              <a href="/shop.html" class="nav-link ${activePage === "shop" ? "active" : ""}">Shop</a>
              <div class="nav-dropdown" id="cat-dropdown">
                <a href="/shop.html" class="nav-link">Categories ▾</a>
                <div class="nav-dropdown-menu">${catMenu}</div>
              </div>
              <a href="/blog.html" class="nav-link ${activePage === "blog" ? "active" : ""}">Blog</a>
              <a href="/about.html" class="nav-link ${activePage === "about" ? "active" : ""}">About</a>
              <a href="/contact.html" class="nav-link ${activePage === "contact" ? "active" : ""}">Contact</a>
            </nav>
            <div class="nav-actions">
              <form class="search-box" id="nav-search-form" role="search">
                <input type="search" id="nav-search-input" placeholder="Search products..." aria-label="Search products" />
              </form>
              <a href="/cart.html" rel="nofollow" class="cart-btn">
                <span>Cart</span>
                <span class="cart-count" data-cart-count>0</span>
              </a>
            </div>
          </div>
          <div class="mobile-drawer" id="mobile-drawer">
            <form id="mobile-search-form" class="mobile-search-form" role="search">
              <input type="search" id="mobile-search-input" class="input" placeholder="Search CartNova..." aria-label="Search CartNova" />
            </form>
            <a href="/">Home</a>
            <a href="/shop.html">Shop All</a>
            <a href="/blog.html">Blog</a>
            <a href="/about.html">About Us</a>
            <a href="/contact.html">Contact Us</a>
            <a href="/cart.html" rel="nofollow">Shopping Cart</a>
          </div>
        </header>
  <!-- SSR:HEADER:END -->`;
}

function renderSsrFooter(base, data) {
  const catLinks = data.categories
    .map(
      (c) =>
        `<li><a href="/categories/${encodeURIComponent(c.slug)}/">${escapeHtml(c.name)}</a></li>`
    )
    .join("");
  const telHref = `tel:${data.brand.phone.replace(/\s+/g, "")}`;

  return `<!-- SSR:FOOTER:START -->
        <footer class="site-footer">
          <div class="container">
            <div class="footer-grid">
              <div>
                <a href="/" class="brand brand-footer">
                  <img src="${base}assets/logo.png" alt="CartNova Logo" class="brand-logo brand-logo-lg" width="52" height="52" decoding="async" />
                  <span class="brand-wordmark"><span class="brand-cart">CART</span><span class="brand-nova">NOVA</span></span>
                </a>
                <p class="footer-tagline">${escapeHtml(data.brand.tagline)}</p>
                <p class="footer-blurb">Curated fashion, technology, home architecture, and lifestyle essentials crafted for modern living.</p>
                <div class="social-row">
                  <a href="${escapeHtml(data.brand.facebook)}" target="_blank" rel="noopener noreferrer" aria-label="Follow CartNova on Facebook" class="social-btn">${FACEBOOK_ICON}<span>Facebook</span></a>
                  <a href="${escapeHtml(data.brand.instagram)}" target="_blank" rel="noopener noreferrer" aria-label="Follow CartNova on Instagram" class="social-btn">${INSTAGRAM_ICON}<span>Instagram</span></a>
                  <a href="${escapeHtml(data.brand.whatsapp)}" target="_blank" rel="noopener noreferrer" aria-label="Chat with CartNova on WhatsApp" class="social-btn whatsapp-hover">${WHATSAPP_ICON}<span>WhatsApp</span></a>
                  <a href="${escapeHtml(data.brand.googleBusiness)}" target="_blank" rel="noopener noreferrer" aria-label="View CartNova Google Business Profile" class="social-btn">${GOOGLE_BUSINESS_ICON}<span>Google Business</span></a>
                </div>
              </div>
              <div>
                <h2 class="footer-title">Shop Categories</h2>
                <ul class="footer-list">${catLinks}</ul>
              </div>
              <div>
                <h2 class="footer-title">Useful Links</h2>
                <ul class="footer-list">
                  <li><a href="/shop.html">All Products</a></li>
                  <li><a href="/shop.html?deals=true">Special Offers</a></li>
                  <li><a href="/blog.html">Editorial Blog</a></li>
                  <li><a href="/about.html">About CartNova</a></li>
                  <li><a href="/contact.html">Contact Us</a></li>
                  <li><a href="/policies#privacy">Privacy Policy</a></li>
                  <li><a href="/policies#terms">Terms of Service</a></li>
                  <li><a href="/policies#shipping">Shipping Policy</a></li>
                  <li><a href="/policies#returns">Returns &amp; Refund Policy</a></li>
                  <li><a href="/cart.html" rel="nofollow">Shopping Cart</a></li>
                </ul>
              </div>
              <div>
                <h2 class="footer-title">Contact Us</h2>
                <ul class="footer-list footer-contact-list">
                  <li><address class="footer-address">${escapeHtml(data.brand.address)}, India</address></li>
                  <li><a href="${telHref}">${escapeHtml(data.brand.phone)}</a></li>
                  <li><a href="mailto:${escapeHtml(data.brand.email)}">${escapeHtml(data.brand.email)}</a></li>
                  <li>${escapeHtml(data.brand.hours)}</li>
                </ul>
              </div>
            </div>
            <div class="footer-bottom">
              <span>© 2026 CartNova. All rights reserved.</span>
              <span>Educational Demo Store • No Real Payments</span>
            </div>
          </div>
        </footer>
        <div class="demo-banner" role="note">
          <strong>Educational Demo Store:</strong> CartNova is a static HTML learning project. No real orders are processed, no emails are sent, and no real payments are accepted.
        </div>
  <!-- SSR:FOOTER:END -->`;
}

function renderHead({
  base,
  title,
  description,
  canonicalUrl,
  ogType = "website",
  ogImage,
  preloadImage = "",
  jsonLdItems = [],
  extraMeta = "",
}) {
  const jsonLdScripts = jsonLdItems
    .map(
      (item) =>
        `  <script type="application/ld+json">\n${safeJsonLd(item)}\n  </script>`
    )
    .join("\n");

  return `<head>
${renderGtmHead()}
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta name="theme-color" content="#111827" />
  <meta name="google-adsense-account" content="${ADSENSE_CLIENT}" />
  <script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${ADSENSE_CLIENT}" crossorigin="anonymous"></script>
  <title>${escapeHtml(title)}</title>
  <meta name="description" content="${escapeHtml(description)}" />
  <meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1" />
  <link rel="canonical" href="${escapeHtml(canonicalUrl)}" />
  <link rel="preconnect" href="https://images.unsplash.com" crossorigin />
${preloadImage ? `  <link rel="preload" as="image" href="${escapeHtml(preloadImage)}" />\n` : ""}  <link rel="icon" type="image/svg+xml" href="${base}assets/favicon.svg" />
  <link rel="icon" type="image/x-icon" href="${base}assets/favicon.ico" />
  <link rel="apple-touch-icon" sizes="180x180" href="${base}assets/apple-touch-icon.png" />
  <meta property="og:type" content="${escapeHtml(ogType)}" />
  <meta property="og:site_name" content="CartNova" />
  <meta property="og:locale" content="en_IN" />
  <meta property="og:title" content="${escapeHtml(title)}" />
  <meta property="og:description" content="${escapeHtml(description)}" />
  <meta property="og:url" content="${escapeHtml(canonicalUrl)}" />
  <meta property="og:image" content="${escapeHtml(ogImage)}" />
  <meta property="og:image:alt" content="${escapeHtml(title)}" />
${extraMeta}  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="${escapeHtml(title)}" />
  <meta name="twitter:description" content="${escapeHtml(description)}" />
  <meta name="twitter:image" content="${escapeHtml(ogImage)}" />
  <link rel="stylesheet" href="${base}assets/styles.css?v=${STYLES_ASSET_VERSION}" />
${jsonLdScripts}
</head>`;
}

function renderStaticProductCard(product, categoryMap, base) {
  const pct = discountPercent(product.price, product.discount_price);
  const price = effectivePrice(product);
  const img = (product.images && product.images[0]) || `${SITE_URL}/assets/logo.png`;
  const outOfStock = Number(product.stock) <= 0;
  const catName = categoryMap.get(product.category)?.name || product.category;
  const safeName = escapeHtml(product.name);
  const safeCat = escapeHtml(catName);
  const pHref = `/products/${encodeURIComponent(product.slug)}/`;
  const cHref = `/categories/${encodeURIComponent(product.category)}/`;
  const altText = `${safeName} — ${safeCat} at CartNova Store`;

  return `          <article class="product-card">
            <a href="${pHref}" class="product-thumb">
              <img src="${escapeHtml(img)}" alt="${altText}" width="400" height="400" loading="lazy" decoding="async" />
              ${pct > 0 ? `<span class="badge-discount">-${pct}%</span>` : ""}
              ${outOfStock ? `<span class="badge-soldout">Out of Stock</span>` : ""}
            </a>
            <div class="product-body">
              <a href="${cHref}" class="product-cat">${safeCat}</a>
              <a href="${pHref}" class="product-title">${safeName}</a>
              <div class="product-footer">
                <div class="price-row">
                  <span class="price-current">${formatINR(price)}</span>
                  ${product.discount_price ? `<span class="price-old">${formatINR(product.price)}</span>` : ""}
                </div>
                <button type="button" class="btn btn-primary btn-sm" onclick="CartNova.addToCart('${escapeHtml(product.id)}')" ${outOfStock ? "disabled" : ""}>Add</button>
              </div>
            </div>
          </article>`;
}

function buildCategoryPage(cat, data, categoryMap) {
  const base = "../../";
  const canonicalUrl = `${SITE_URL}/categories/${encodeURIComponent(cat.slug)}/`;
  const catProducts = data.products.filter((p) => p.category === cat.slug);
  const otherCategories = data.categories.filter((c) => c.slug !== cat.slug);
  const relatedBlogSlug = CATEGORY_BLOG_MAP[cat.slug];
  const relatedBlog = data.blogPosts.find((b) => b.slug === relatedBlogSlug);

  const seoOverride = CATEGORY_SEO_MAP[cat.slug];
  const title = seoOverride ? seoOverride.title : fitTitle(`${cat.name} Online India`, " | CartNova");
  const description = seoOverride
    ? seoOverride.description
    : fitDescription(
        `Shop ${cat.name} online at CartNova India: ${cat.description}`,
        `Browse ${catProducts.length} curated items with free shipping over ₹999.`
      );

  const collectionSchema = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    "@id": `${canonicalUrl}#collection`,
    name: `${cat.name} — CartNova Store`,
    description,
    url: canonicalUrl,
    isPartOf: { "@id": `${SITE_URL}/#website` },
    mainEntity: {
      "@type": "ItemList",
      numberOfItems: catProducts.length,
      itemListElement: catProducts.map((p, idx) => ({
        "@type": "ListItem",
        position: idx + 1,
        name: p.name,
        url: `${SITE_URL}/products/${encodeURIComponent(p.slug)}/`,
        image: (p.images && p.images[0]) || cat.image,
      })),
    },
  };

  const breadcrumbSchema = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: `${SITE_URL}/` },
      { "@type": "ListItem", position: 2, name: "Shop", item: `${SITE_URL}/shop.html` },
      { "@type": "ListItem", position: 3, name: cat.name, item: canonicalUrl },
    ],
  };

  const catPrices = catProducts.map((p) => effectivePrice(p)).filter((n) => n > 0);
  const lowPrice = catPrices.length ? Math.min(...catPrices) : 0;
  const highPrice = catPrices.length ? Math.max(...catPrices) : 0;
  const freeShippingCount = catProducts.filter((p) => effectivePrice(p) >= 999).length;

  const faqEntries = [
    {
      q: `What is the price range for ${cat.name} at CartNova?`,
      a: `Verified items in ${cat.name} range from ${formatINR(lowPrice)} to ${formatINR(highPrice)}, with ${freeShippingCount} of ${catProducts.length} items qualifying directly for complimentary express shipping (orders ₹999 and above).`,
    },
    {
      q: `Which payment and return options apply to ${cat.name} orders?`,
      a: `Every order across India supports Cash on Delivery (COD), Razorpay UPI, cards, and 7-day customer return support from our Rajkot studio.`,
    },
    {
      q: `How are shipping charges calculated below ₹999?`,
      a: `Orders below ₹999 carry a transparent flat ₹99 standard shipping fee shown clearly before checkout, while orders of ₹999 or more ship free.`,
    },
  ];

  const faqSchema = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqEntries.map((item) => ({
      "@type": "Question",
      name: item.q,
      acceptedAnswer: {
        "@type": "Answer",
        text: item.a,
      },
    })),
  };

  const head = renderHead({
    base,
    title,
    description,
    canonicalUrl,
    ogType: "website",
    ogImage: cat.image,
    jsonLdItems: [collectionSchema, breadcrumbSchema, faqSchema],
  });

  const cardsHtml = catProducts
    .map((p) => renderStaticProductCard(p, categoryMap, base))
    .join("\n");

  const otherCatLinks = otherCategories
    .map(
      (c) =>
        `<li><a href="/categories/${encodeURIComponent(c.slug)}/">${escapeHtml(c.name)}</a></li>`
    )
    .join("\n              ");

  const catGuide = CATEGORY_GUIDE_MAP[cat.slug];
  const categoryGuideBlock = `
        <section class="guide-section">
          <h2>${escapeHtml(cat.name)} Buying Guide &amp; Store Highlights</h2>
          <p>Explore ${catProducts.length} curated products in <strong>${escapeHtml(cat.name)}</strong> at CartNova India${catPrices.length ? `, with transparent prices ranging from ${formatINR(lowPrice)} to ${formatINR(highPrice)}` : ""}. ${escapeHtml(cat.description)} Shoppers enjoy complimentary express delivery on all orders above ₹999 (₹99 flat shipping below ₹999), flexible Cash on Delivery (COD) or Razorpay UPI payments, and responsive 7-day support from our Rajkot team.</p>
          ${
            catGuide?.tips?.length
              ? `<h3>How to Choose from ${escapeHtml(cat.name)}</h3>
          <ul class="guide-list">
            ${catGuide.tips.map((t) => `<li>${renderCategoryTip(cat.slug, t)}</li>`).join("\n            ")}
          </ul>`
              : ""
          }
          <h3>${escapeHtml(cat.name)} Shopping FAQ</h3>
          <ul class="guide-list">
            ${faqEntries.map((item) => `<li><strong>${escapeHtml(item.q)}</strong> ${escapeHtml(item.a)}</li>`).join("\n            ")}
          </ul>
          <p style="margin:12px 0 0;font-size:14px;">Review full delivery and exchange guidelines on our <a href="/policies#shipping" style="text-decoration:underline;font-weight:600;">Shipping</a> and <a href="/policies#returns" style="text-decoration:underline;font-weight:600;">Returns Policies</a>, or reach our team on <a href="/contact.html" style="text-decoration:underline;font-weight:600;">Customer Support</a>.</p>
        </section>`;

  const relatedBlogBlock = relatedBlog
    ? `<div class="seo-crosslinks" style="margin-top:20px;">
        <h2 class="seo-crosslinks-title">Editorial Guide</h2>
        <p style="margin:0 0 10px;color:var(--muted);font-size:14px;">${escapeHtml(relatedBlog.excerpt)}</p>
        <a href="/blog/${encodeURIComponent(relatedBlog.slug)}/" class="btn btn-outline btn-sm">Read: ${escapeHtml(relatedBlog.title)} →</a>
      </div>`
    : "";

  return `<!DOCTYPE html>
<html lang="en-IN">
${head}
<body>
${renderGtmNoScript()}
  <div id="site-header">${renderSsrHeader(base, data, "shop")}</div>

  <main id="main-content">
    <section class="section">
      <div class="container">
        <nav class="breadcrumb-nav" aria-label="Breadcrumb">
          <a href="/">Home</a>
          <span aria-hidden="true">/</span>
          <a href="/shop.html">Shop</a>
          <span aria-hidden="true">/</span>
          <span aria-current="page">${escapeHtml(cat.name)}</span>
        </nav>

        <div class="section-head" style="align-items:flex-end;">
          <div>
            <div class="eyebrow">Collection</div>
            <h1 class="section-title" style="margin-top:6px;">${escapeHtml(cat.name)}</h1>
            <p style="margin:8px 0 0;color:var(--muted);max-width:680px;">${escapeHtml(cat.description)}</p>
          </div>
          <div style="display:flex;flex-wrap:wrap;align-items:center;gap:12px;">
            <span id="cat-count" style="font-size:13px;font-weight:600;color:var(--muted);">${catProducts.length} products</span>
            <select id="cat-sort" class="select" aria-label="Sort category products" style="width:auto;min-width:155px;max-width:100%;">
              <option value="featured">Featured First</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
            </select>
          </div>
        </div>

        <h2 class="visually-hidden">All ${escapeHtml(cat.name)} Products</h2>
        <div class="grid-4" id="category-product-grid">
${cardsHtml}
        </div>

        ${categoryGuideBlock}

        ${relatedBlogBlock}

        <div class="seo-crosslinks">
          <h2 class="seo-crosslinks-title">Explore Other Categories</h2>
          <ul class="seo-crosslinks-list">
              <li><a href="/shop.html">All Products</a></li>
              ${otherCatLinks}
          </ul>
        </div>
      </div>
    </section>
  </main>

  <div id="site-footer">${renderSsrFooter(base, data)}</div>

  <script>window.CARTNOVA_BASE = "${base}";</script>
  <script src="${base}assets/data.js?v=${DATA_ASSET_VERSION}"></script>
  <script src="${base}assets/app.js?v=${ASSET_VERSION}"></script>
  <script>
    CartNova.renderLayout("shop");

    (function () {
      const catSlug = ${JSON.stringify(cat.slug)};
      const grid = document.getElementById("category-product-grid");
      const sortEl = document.getElementById("cat-sort");
      const countEl = document.getElementById("cat-count");
      if (!grid || !sortEl) return;

      function renderDynamic() {
        let items = CartNova.DATA.products.filter((p) => p.category === catSlug);
        const mode = sortEl.value;
        if (mode === "price-asc") {
          items = [...items].sort((a, b) => CartNova.effectivePrice(a) - CartNova.effectivePrice(b));
        } else if (mode === "price-desc") {
          items = [...items].sort((a, b) => CartNova.effectivePrice(b) - CartNova.effectivePrice(a));
        }
        if (countEl) countEl.textContent = items.length + (items.length === 1 ? " product" : " products");
        grid.innerHTML = items.map(CartNova.renderProductCard).join("");
      }

      sortEl.addEventListener("change", renderDynamic);
      if (CartNova.DATA.products.some((p) => !p.id.startsWith("p"))) {
        renderDynamic();
      }
    })();
  </script>
</body>
</html>
`;
}

function buildProductPage(product, data, categoryMap) {
  const base = "../../";
  const canonicalUrl = `${SITE_URL}/products/${encodeURIComponent(product.slug)}/`;
  const cat = categoryMap.get(product.category);
  const catName = cat ? cat.name : product.category;
  const price = effectivePrice(product);
  const pct = discountPercent(product.price, product.discount_price);
  const outOfStock = Number(product.stock) <= 0;
  const images =
    Array.isArray(product.images) && product.images.length
      ? product.images
      : [`${SITE_URL}/assets/logo.png`];
  const primaryImage = images[0];
  const reviews = (data.reviews && data.reviews[product.slug]) || [];

  const title = fitTitle(`Buy ${product.name} Online`, " | CartNova");
  const prodFirstSentence = String(product.description || "").replace(/\s+/g, " ").trim().split(/(?<=[.!?])\s+/)[0] || product.description;
  const rawProdDesc = `Buy ${product.name} (${catName}) for ${formatINR(price)} at CartNova India. ${prodFirstSentence}`;
  const description =
    rawProdDesc.length <= 158
      ? rawProdDesc.length >= 120
        ? rawProdDesc
        : `${rawProdDesc} Free shipping over ₹999.`
      : `${trimCleanWords(rawProdDesc, 154)}.`;

  const productSchema = {
    "@context": "https://schema.org",
    "@type": "Product",
    "@id": `${canonicalUrl}#product`,
    name: product.name,
    description: product.description,
    sku: String(product.id || product.slug).toUpperCase(),
    image: images,
    category: catName,
    url: canonicalUrl,
    brand: {
      "@type": "Brand",
      name: "CartNova",
    },
    offers: {
      "@type": "Offer",
      url: canonicalUrl,
      priceCurrency: "INR",
      price: String(price),
      availability: outOfStock
        ? "https://schema.org/OutOfStock"
        : "https://schema.org/InStock",
      itemCondition: "https://schema.org/NewCondition",
      seller: {
        "@type": "Organization",
        name: "CartNova",
      },
      shippingDetails: {
        "@type": "OfferShippingDetails",
        shippingRate: {
          "@type": "MonetaryAmount",
          value: price >= 999 ? "0" : "99",
          currency: "INR",
        },
        shippingDestination: {
          "@type": "DefinedRegion",
          addressCountry: "IN",
        },
      },
      hasMerchantReturnPolicy: {
        "@type": "MerchantReturnPolicy",
        applicableCountry: "IN",
        returnPolicyCategory: "https://schema.org/MerchantReturnFiniteReturnWindow",
        merchantReturnDays: 7,
      },
    },
  };

  if (reviews.length > 0) {
    const avgRating =
      Math.round(
        (reviews.reduce((sum, r) => sum + Number(r.rating || 0), 0) / reviews.length) * 10
      ) / 10;
    productSchema.aggregateRating = {
      "@type": "AggregateRating",
      ratingValue: String(avgRating),
      reviewCount: String(reviews.length),
      bestRating: "5",
      worstRating: "1",
    };
    productSchema.review = reviews.map((r) => ({
      "@type": "Review",
      author: { "@type": "Person", name: r.author },
      reviewRating: {
        "@type": "Rating",
        ratingValue: String(r.rating),
        bestRating: "5",
        worstRating: "1",
      },
      reviewBody: r.comment,
      datePublished: parseDateToISO(r.date),
    }));
  }

  const breadcrumbSchema = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: `${SITE_URL}/` },
      { "@type": "ListItem", position: 2, name: "Shop", item: `${SITE_URL}/shop.html` },
      {
        "@type": "ListItem",
        position: 3,
        name: catName,
        item: `${SITE_URL}/categories/${encodeURIComponent(product.category)}/`,
      },
      { "@type": "ListItem", position: 4, name: product.name, item: canonicalUrl },
    ],
  };

  const extraMeta = `  <meta property="product:price:amount" content="${price}" />
  <meta property="product:price:currency" content="INR" />
  <meta property="product:availability" content="${outOfStock ? "out of stock" : "in stock"}" />
`;

  const head = renderHead({
    base,
    title,
    description,
    canonicalUrl,
    ogType: "product",
    ogImage: primaryImage,
    preloadImage: primaryImage,
    extraMeta,
    jsonLdItems: [productSchema, breadcrumbSchema],
  });

  const thumbButtons =
    images.length > 1
      ? `<div style="display:flex;gap:10px;margin-top:12px;flex-wrap:wrap;">
            ${images
              .map(
                (src, idx) =>
                  `<button type="button" class="pill ${idx === 0 ? "active" : ""}" data-thumb-idx="${idx}" onclick="selectProductImage(${idx})" style="padding:4px;border-radius:10px;overflow:hidden;width:68px;height:68px;">
                <img src="${escapeHtml(src)}" alt="${escapeHtml(product.name)} angle ${idx + 1} — ${escapeHtml(catName)}" width="68" height="68" loading="lazy" decoding="async" style="width:100%;height:100%;object-fit:cover;border-radius:6px;" />
              </button>`
              )
              .join("\n            ")}
          </div>`
      : "";

  const reviewsSection =
    reviews.length > 0
      ? `<section style="margin-top:48px;">
          <h2 class="section-title" style="font-size:22px;margin-bottom:16px;">Verified Customer Reviews (${reviews.length})</h2>
          <div class="grid-2" style="gap:16px;">
            ${reviews
              .map(
                (r) => `<article class="card" style="padding:18px;">
              <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
                <strong>${escapeHtml(r.author)}</strong>
                <span style="font-size:13px;color:var(--accent);font-weight:700;">${"★".repeat(r.rating)}${"☆".repeat(5 - r.rating)}</span>
              </div>
              <p style="margin:0 0 8px;color:#374151;font-size:14px;">${escapeHtml(r.comment)}</p>
              <span style="font-size:12px;color:var(--muted);">${escapeHtml(r.date)}</span>
            </article>`
              )
              .join("\n            ")}
          </div>
        </section>`
      : "";

  const related = data.products
    .filter((p) => p.category === product.category && p.id !== product.id)
    .slice(0, 4);

  const relatedCards = related
    .map((p) => renderStaticProductCard(p, categoryMap, base))
    .join("\n");

  const relatedBlogSlug = CATEGORY_BLOG_MAP[product.category];
  const relatedBlog = data.blogPosts.find((b) => b.slug === relatedBlogSlug);

  return `<!DOCTYPE html>
<html lang="en-IN">
${head}
<body>
${renderGtmNoScript()}
  <div id="site-header">${renderSsrHeader(base, data, "shop")}</div>

  <main id="main-content">
    <section class="section">
      <div class="container">
        <nav class="breadcrumb-nav" aria-label="Breadcrumb">
          <a href="/">Home</a>
          <span aria-hidden="true">/</span>
          <a href="/shop.html">Shop</a>
          <span aria-hidden="true">/</span>
          <a href="/categories/${encodeURIComponent(product.category)}/">${escapeHtml(catName)}</a>
          <span aria-hidden="true">/</span>
          <span aria-current="page">${escapeHtml(product.name)}</span>
        </nav>

        <div class="grid-2 product-gallery-layout" style="gap:40px;align-items:start;">
          <div>
            <div class="card" style="overflow:hidden;border-radius:20px;position:relative;aspect-ratio:1/1;background:#f9fafb;">
              <img id="main-product-img" src="${escapeHtml(primaryImage)}" alt="${escapeHtml(product.name)} — ${escapeHtml(catName)} at CartNova Store" width="800" height="800" fetchpriority="high" decoding="async" style="width:100%;height:100%;object-fit:cover;" />
              ${pct > 0 ? `<span class="badge-discount">-${pct}%</span>` : ""}
              ${outOfStock ? `<span class="badge-soldout">Out of Stock</span>` : ""}
            </div>
            ${thumbButtons}
          </div>

          <div>
            <a href="/categories/${encodeURIComponent(product.category)}/" class="eyebrow" style="display:inline-block;margin-bottom:8px;">${escapeHtml(catName)}</a>
            <h1 style="margin:0 0 12px;font-size:clamp(26px,3.2vw,36px);line-height:1.2;">${escapeHtml(product.name)}</h1>

            <div class="price-row" style="margin-bottom:14px;gap:12px;">
              <span class="price-current" style="font-size:28px;">${formatINR(price)}</span>
              ${product.discount_price ? `<span class="price-old" style="font-size:18px;">${formatINR(product.price)}</span>` : ""}
              ${pct > 0 ? `<span class="pill active" style="font-size:12px;padding:4px 10px;">Save ${pct}%</span>` : ""}
            </div>

            <p style="font-size:13px;font-weight:600;color:${outOfStock ? "#b91c1c" : "#15803d"};margin:0 0 18px;">
              ${outOfStock ? "Currently out of stock" : `In Stock (${product.stock} available)`} • SKU: ${escapeHtml(String(product.id).toUpperCase())}
            </p>

            <h2 style="font-size:16px;margin:0 0 8px;">Product Details</h2>
            <p style="margin:0 0 22px;color:#374151;line-height:1.7;">${escapeHtml(product.description)}</p>

            <div style="display:flex;flex-wrap:wrap;align-items:center;gap:12px;margin-bottom:24px;">
              <div style="display:inline-flex;align-items:center;border:1px solid var(--border);border-radius:10px;overflow:hidden;">
                <button type="button" id="qty-minus" aria-label="Decrease quantity" style="padding:10px 14px;background:#fff;border:none;cursor:pointer;font-weight:700;">−</button>
                <span id="qty-value" style="padding:0 14px;font-weight:700;min-width:28px;text-align:center;">1</span>
                <button type="button" id="qty-plus" aria-label="Increase quantity" style="padding:10px 14px;background:#fff;border:none;cursor:pointer;font-weight:700;">+</button>
              </div>
              <button type="button" id="add-btn" class="btn btn-primary" ${outOfStock ? "disabled" : ""}>Add to Cart</button>
              <button type="button" id="buy-btn" class="btn btn-accent" ${outOfStock ? "disabled" : ""}>Buy Now</button>
            </div>

            <div class="card card-muted" style="padding:16px;font-size:13px;color:#4b5563;display:grid;gap:8px;">
              <div><strong>Free Express Shipping:</strong> Complimentary delivery on orders above ₹999 (₹99 standard below ₹999).</div>
              <div><strong>Flexible Payment:</strong> Pay securely via Razorpay UPI / Cards or Cash on Delivery (COD).</div>
              <div><strong>Easy Returns:</strong> 7-day return support from Rajkot, Gujarat. <a href="/contact.html" style="text-decoration:underline;">Contact Support</a>.</div>
            </div>
          </div>
        </div>

        ${reviewsSection}

        <section class="guide-section">
          <h2>Shopping Summary for ${escapeHtml(product.name)}</h2>
          ${PRODUCT_SEO_NOTES[product.slug] ? `<p>${escapeHtml(PRODUCT_SEO_NOTES[product.slug])}</p>\n          ` : ""}<p>${escapeHtml(product.name)} belongs to our curated <a href="/categories/${encodeURIComponent(product.category)}/">${escapeHtml(catName)}</a> collection and is currently priced at <strong>${formatINR(price)}</strong>${pct > 0 ? ` (${pct}% off regular price ${formatINR(product.price)})` : ""}. ${price >= 999 ? "This item automatically qualifies for complimentary express shipping across India." : "Combine it with any order totaling ₹999 or more to unlock complimentary express shipping (₹99 standard shipping below ₹999)."}</p>
          <ul class="guide-list">
            <li><strong>Availability:</strong> ${outOfStock ? "Currently out of stock" : `${product.stock} demo stock units (educational catalog)`} (SKU: ${escapeHtml(String(product.id).toUpperCase())}).</li>
            <li><strong>Checkout Options:</strong> Supports Cash on Delivery (COD) as well as Razorpay UPI, cards, and online payments.</li>
            <li><strong>Support &amp; Returns:</strong> Backed by 7-day customer return support from our studio in Rajkot, Gujarat (<a href="/policies#returns">Returns Policy</a> • <a href="/policies#shipping">Shipping Policy</a> • <a href="/contact.html">Contact Support</a>).</li>
          </ul>
        </section>

        <section style="margin-top:52px;">
          <div class="section-head">
            <div>
              <div class="eyebrow">You May Also Like</div>
              <h2 class="section-title">More in ${escapeHtml(catName)}</h2>
            </div>
            <a href="/categories/${encodeURIComponent(product.category)}/" class="btn btn-outline btn-sm">View Full Collection →</a>
          </div>
          <div class="grid-4">
${relatedCards}
          </div>
        </section>

        ${
          relatedBlog
            ? `<div class="seo-crosslinks">
          <h2 class="seo-crosslinks-title">Related Reading & Shopping Links</h2>
          <ul class="seo-crosslinks-list">
            <li><a href="/categories/${encodeURIComponent(product.category)}/">All ${escapeHtml(catName)}</a></li>
            <li><a href="/blog/${encodeURIComponent(relatedBlog.slug)}/">Guide: ${escapeHtml(relatedBlog.title)}</a></li>
            <li><a href="/shop.html">Browse Full Catalog</a></li>
          </ul>
        </div>`
            : ""
        }
      </div>
    </section>
  </main>

  <div id="site-footer">${renderSsrFooter(base, data)}</div>

  <script>window.CARTNOVA_BASE = "${base}";</script>
  <script src="${base}assets/data.js?v=${DATA_ASSET_VERSION}"></script>
  <script src="${base}assets/app.js?v=${ASSET_VERSION}"></script>
  <script>
    CartNova.renderLayout("shop");

    const PRODUCT_IMAGES = ${JSON.stringify(images)};
    function selectProductImage(idx) {
      const mainImg = document.getElementById("main-product-img");
      if (mainImg && PRODUCT_IMAGES[idx]) mainImg.src = PRODUCT_IMAGES[idx];
      document.querySelectorAll("[data-thumb-idx]").forEach((btn) => {
        btn.classList.toggle("active", Number(btn.getAttribute("data-thumb-idx")) === idx);
      });
    }

    (function () {
      const productId = ${JSON.stringify(product.id)};
      if (!window.__cnViewItemSent) {
        window.__cnViewItemSent = true;
        const p = CartNova.DATA.products.find((x) => x.id === productId);
        if (p) {
          CartNova.pushEcommerceEvent("view_item", [CartNova.toGa4Item(p, 1)], CartNova.effectivePrice(p));
        }
      }
      const maxStock = ${Math.max(1, Number(product.stock || 1))};
      let qty = 1;
      const qtyEl = document.getElementById("qty-value");
      document.getElementById("qty-minus")?.addEventListener("click", () => {
        if (qty > 1) {
          qty -= 1;
          qtyEl.textContent = String(qty);
        }
      });
      document.getElementById("qty-plus")?.addEventListener("click", () => {
        if (qty < maxStock) {
          qty += 1;
          qtyEl.textContent = String(qty);
        }
      });
      document.getElementById("add-btn")?.addEventListener("click", () => {
        CartNova.addToCart(productId, qty);
      });
      document.getElementById("buy-btn")?.addEventListener("click", () => {
        CartNova.addToCart(productId, qty);
        window.location.href = "/checkout.html";
      });
    })();
  </script>
</body>
</html>
`;
}

function buildBlogPage(post, data, categoryMap) {
  const base = "../../";
  const canonicalUrl = `${SITE_URL}/blog/${encodeURIComponent(post.slug)}/`;
  const isoDate = parseDateToISO(post.date);
  const seoOverride = BLOG_SEO_MAP[post.slug];
  const title = seoOverride ? seoOverride.title : fitTitle(post.title, " | CartNova Blog");
  const description = seoOverride
    ? seoOverride.description
    : fitDescription(
        post.excerpt,
        "Read the full curated lifestyle and shopping guide from CartNova India."
      );

  const relatedCatSlugs = BLOG_CATEGORY_MAP[post.slug] || [];
  const relatedCategories = relatedCatSlugs
    .map((slug) => categoryMap.get(slug))
    .filter(Boolean);
  const recommendedProducts = data.products
    .filter((p) => relatedCatSlugs.includes(p.category))
    .slice(0, 4);
  const otherPosts = data.blogPosts.filter((b) => b.slug !== post.slug);

  const blogSchema = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    "@id": `${canonicalUrl}#article`,
    headline: post.title,
    description,
    image: [post.image],
    datePublished: isoDate,
    dateModified: LASTMOD,
    articleSection: post.category,
    author: {
      "@type": "Organization",
      name: post.author || "CartNova Editorial",
    },
    publisher: {
      "@type": "Organization",
      name: "CartNova",
      logo: {
        "@type": "ImageObject",
        url: `${SITE_URL}/assets/logo.png`,
      },
    },
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": canonicalUrl,
    },
  };

  const breadcrumbSchema = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: `${SITE_URL}/` },
      { "@type": "ListItem", position: 2, name: "Blog", item: `${SITE_URL}/blog.html` },
      { "@type": "ListItem", position: 3, name: post.title, item: canonicalUrl },
    ],
  };

  const extraMeta = `  <meta property="article:published_time" content="${isoDate}" />
  <meta property="article:section" content="${escapeHtml(post.category)}" />
  <meta property="article:author" content="${escapeHtml(post.author || "CartNova Editorial")}" />
`;

  const head = renderHead({
    base,
    title,
    description,
    canonicalUrl,
    ogType: "article",
    ogImage: post.image,
    preloadImage: post.image,
    extraMeta,
    jsonLdItems: [blogSchema, breadcrumbSchema],
  });

  const catLinksHtml = relatedCategories
    .map(
      (c) =>
        `<li><a href="/categories/${encodeURIComponent(c.slug)}/">Shop ${escapeHtml(c.name)}</a></li>`
    )
    .join("\n              ");

  const productCardsHtml = recommendedProducts
    .map((p) => renderStaticProductCard(p, categoryMap, base))
    .join("\n");

  const otherPostsHtml = otherPosts
    .map(
      (b) =>
        `<li><a href="/blog/${encodeURIComponent(b.slug)}/">${escapeHtml(b.title)}</a></li>`
    )
    .join("\n              ");

  return `<!DOCTYPE html>
<html lang="en-IN">
${head}
<body>
${renderGtmNoScript()}
  <div id="site-header">${renderSsrHeader(base, data, "blog")}</div>

  <main id="main-content">
    <article class="section">
      <div class="container" style="max-width:920px;">
        <nav class="breadcrumb-nav" aria-label="Breadcrumb">
          <a href="/">Home</a>
          <span aria-hidden="true">/</span>
          <a href="/blog.html">Blog</a>
          <span aria-hidden="true">/</span>
          <span aria-current="page">${escapeHtml(post.title)}</span>
        </nav>

        <header style="margin-bottom:28px;">
          <div class="eyebrow">${escapeHtml(post.category)}</div>
          <h1 style="margin:8px 0 12px;font-size:clamp(28px,3.6vw,42px);line-height:1.18;">${escapeHtml(post.title)}</h1>
          <p style="margin:0 0 18px;font-size:17px;color:var(--muted);line-height:1.6;">${escapeHtml(post.excerpt)}</p>
          <div style="font-size:13px;color:var(--muted);">
            By <strong>${escapeHtml(post.author || "CartNova Editorial")}</strong> • <time datetime="${isoDate}">${escapeHtml(post.date)}</time>
          </div>
        </header>

        <div class="card" style="overflow:hidden;border-radius:20px;margin-bottom:32px;aspect-ratio:16/9;">
          <img src="${escapeHtml(post.image)}" alt="${escapeHtml(post.title)} — CartNova ${escapeHtml(post.category)} guide" width="1200" height="675" fetchpriority="high" decoding="async" style="width:100%;height:100%;object-fit:cover;" />
        </div>

        <div style="font-size:16px;line-height:1.8;color:#1f2937;">
          ${post.content}
        </div>

        ${BLOG_ENRICHMENT_MAP[post.slug] || ""}

        <div class="seo-crosslinks">
          <h2 class="seo-crosslinks-title">Shop Categories Featured in This Guide</h2>
          <ul class="seo-crosslinks-list">
              ${catLinksHtml}
              <li><a href="/shop.html">View Full Store</a></li>
          </ul>
        </div>
      </div>

      ${
        recommendedProducts.length
          ? `<div class="container" style="margin-top:48px;">
        <div class="section-head">
          <div>
            <div class="eyebrow">Featured Products</div>
            <h2 class="section-title">Shop Recommended Picks</h2>
          </div>
          <a href="/shop.html" class="btn btn-outline btn-sm">Browse All →</a>
        </div>
        <div class="grid-4">
${productCardsHtml}
        </div>
      </div>`
          : ""
      }

      <div class="container" style="max-width:920px;margin-top:32px;">
        <div class="seo-crosslinks">
          <h2 class="seo-crosslinks-title">More Stories from CartNova Journal</h2>
          <ul class="seo-crosslinks-list">
              <li><a href="/blog.html">All Editorial Guides</a></li>
              ${otherPostsHtml}
          </ul>
        </div>
      </div>
    </article>
  </main>

  <div id="site-footer">${renderSsrFooter(base, data)}</div>

  <script>window.CARTNOVA_BASE = "${base}";</script>
  <script src="${base}assets/data.js?v=${DATA_ASSET_VERSION}"></script>
  <script src="${base}assets/app.js?v=${ASSET_VERSION}"></script>
  <script>
    CartNova.renderLayout("blog");
  </script>
</body>
</html>
`;
}

function buildPoliciesPage(data) {
  const base = "../";
  const canonicalUrl = `${SITE_URL}/policies`;
  const title = "Store Policies — Privacy, Shipping & Returns | CartNova";
  const description =
    "Read CartNova India's Privacy Policy, Terms of Service, Shipping Policy (free over ₹999), and Returns & Refund Policy for online orders.";

  const webPageSchema = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    "@id": `${canonicalUrl}#webpage`,
    url: canonicalUrl,
    name: title,
    description,
    isPartOf: { "@id": `${SITE_URL}/#website` },
  };

  const breadcrumbSchema = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: `${SITE_URL}/` },
      { "@type": "ListItem", position: 2, name: "Policies", item: canonicalUrl },
    ],
  };

  const head = renderHead({
    base,
    title,
    description,
    canonicalUrl,
    ogType: "website",
    ogImage: `${SITE_URL}/assets/logo.png`,
    jsonLdItems: [webPageSchema, breadcrumbSchema],
  });

  const email = escapeHtml(data.brand.email);
  const phone = escapeHtml(data.brand.phone);
  const telHref = `tel:${data.brand.phone.replace(/\s+/g, "")}`;
  const address = escapeHtml(data.brand.address);
  const hours = escapeHtml(data.brand.hours);

  return `<!DOCTYPE html>
<html lang="en-IN">
${head}
<body>
${renderGtmNoScript()}
  <div id="site-header">${renderSsrHeader(base, data, "")}</div>

  <main id="main-content">
    <section class="section">
      <div class="container">
        <nav class="breadcrumb-nav" aria-label="Breadcrumb">
          <a href="/">Home</a>
          <span aria-hidden="true">/</span>
          <span aria-current="page">Store Policies</span>
        </nav>

        <div class="policy-hero-box">
          <p class="eyebrow">Customer Care &amp; Legal</p>
          <h1 class="section-title">CartNova Store Policies</h1>
          <p class="policy-hero-sub">Transparent customer policies governing personal data privacy, terms of service, Pan-India shipping, and returns or refunds for online clothing and lifestyle orders placed at CartNova. Last updated: December 9, 2026.</p>
          <nav class="policy-nav-pills" aria-label="Policy sections">
            <a href="#privacy" class="pill active" data-policy-link="privacy">Privacy Policy</a>
            <a href="#terms" class="pill" data-policy-link="terms">Terms of Service</a>
            <a href="#shipping" class="pill" data-policy-link="shipping">Shipping Policy</a>
            <a href="#returns" class="pill" data-policy-link="returns">Returns &amp; Refund Policy</a>
          </nav>
        </div>

        <div class="policy-stack">
          <section id="privacy" class="card policy-card">
            <div class="policy-card-head">
              <div>
                <p class="eyebrow">Section 01</p>
                <h2>Privacy Policy</h2>
              </div>
              <span class="policy-badge">Data Protection</span>
            </div>
            <p>CartNova (operated from <strong>Rajkot, Gujarat, India</strong>) values your trust and handles customer information responsibly in line with applicable Indian digital data and consumer protection laws.</p>

            <h3>1. Personal Information We Collect</h3>
            <ul class="policy-list">
              <li><strong>Order &amp; Contact Information:</strong> Full name, email address, phone number, street address, city, and PIN code submitted during checkout or via our <a href="/contact.html">Contact Us</a> form.</li>
              <li><strong>Transaction Details:</strong> Ordered apparel or lifestyle items, order reference code, and payment mode selected (Cash on Delivery or Razorpay). Card numbers, UPI PINs, and bank passwords are processed directly by Razorpay and are not stored in plaintext on CartNova.</li>
              <li><strong>Technical &amp; Usage Information:</strong> Browser storage used locally for your shopping cart and session state, along with site analytics and ad measurement signals from Google Tag Manager and Google AdSense.</li>
            </ul>

            <h3>2. How We Use Information &amp; Cookies</h3>
            <p>Customer contact and shipping details are used strictly to confirm orders, coordinate delivery, process return requests, answer customer queries, and optionally send promotional updates if you subscribe via our newsletter form. Essential browser storage keeps your shopping bag items saved, while analytics and advertising cookies may be controlled in your browser settings.</p>

            <h3>3. Data Retention, Sharing &amp; Grievance Contact</h3>
            <p>Information is shared only with fulfillment couriers, payment gateways (Razorpay), and statutory authorities where required by law, and retained only as needed for order fulfillment, customer support, and applicable Indian accounting regulations. For data access, correction, or privacy requests, contact the <strong>CartNova Support Team</strong> at <a href="mailto:${email}">${email}</a>, call <a href="${telHref}">${phone}</a> (${hours}), or write to ${address}, India.</p>
          </section>

          <section id="terms" class="card policy-card">
            <div class="policy-card-head">
              <div>
                <p class="eyebrow">Section 02</p>
                <h2>Terms of Service</h2>
              </div>
              <span class="policy-badge">Website &amp; Orders</span>
            </div>
            <p>Welcome to CartNova (<code>https://cartnova-g9ky.onrender.com/</code>). By browsing our store or placing an order, you agree to the terms outlined below for our Indian online storefront.</p>

            <h3>1. Website Access, Eligibility &amp; Customer Responsibilities</h3>
            <ul class="policy-list">
              <li><strong>Contractual Capacity:</strong> You confirm that you are at least 18 years of age (or shopping under parental/guardian supervision) as required under the Indian Contract Act, 1872.</li>
              <li><strong>Accurate Order Details:</strong> You agree to provide accurate contact, phone, and shipping address details so deliveries and order confirmations reach you without delay.</li>
              <li><strong>Acceptable Use:</strong> Automated scraping, unauthorized reproduction of catalog photography or copy, and interference with storefront or admin systems are prohibited.</li>
            </ul>

            <h3>2. Product Accuracy, Pricing &amp; Order Acceptance</h3>
            <p>We strive to display garment textures, shades, stock counts, and product descriptions accurately; slight color variance may appear due to lighting or screen calibration. All product prices appear in Indian Rupees (INR), and the final payable amount is shown clearly before checkout confirmation. In the event of a pricing, typographical, or stock discrepancy, CartNova reserves the right to cancel an affected order prior to dispatch and notify you promptly.</p>

            <h3>3. Payments, Intellectual Property &amp; Governing Law</h3>
            <p>Checkout supports Cash on Delivery (COD) and online Razorpay payments. All CartNova brand names, logos, and original store content remain proprietary to CartNova. These terms are governed by the laws of India, with disputes subject to the courts of <strong>Rajkot, Gujarat, India</strong>.</p>
          </section>

          <section id="shipping" class="card policy-card">
            <div class="policy-card-head">
              <div>
                <p class="eyebrow">Section 03</p>
                <h2>Shipping Policy</h2>
              </div>
              <span class="policy-badge">Delivery &amp; Tracking</span>
            </div>
            <p>CartNova ships clothing, footwear, electronics, home decor, beauty, accessories, and kids products across serviceable locations in India from Rajkot, Gujarat.</p>

            <h3>1. Verified Shipping Charges</h3>
            <ul class="policy-list">
              <li><strong>Orders ₹999 &amp; Above:</strong> Free express shipping.</li>
              <li><strong>Orders Below ₹999:</strong> Flat ₹99 shipping fee clearly calculated at checkout before order placement.</li>
              <li><strong>Serviceability:</strong> Delivery availability depends on domestic courier coverage at the destination PIN code; any applicable order total and shipping fee are displayed before checkout confirmation.</li>
            </ul>

            <h3>2. Order Processing &amp; Tracking</h3>
            <p>Orders are verified, packed, and handed over to our domestic courier partners from our Rajkot studio. Dispatch and tracking details are coordinated via your checkout contact information (email or phone/WhatsApp), excluding Sundays and public holidays.</p>

            <h3>3. Delivery Attempts &amp; Address Changes</h3>
            <p>Shipping address changes can only be accommodated before dispatch by contacting <a href="${telHref}">${phone}</a> or <a href="mailto:${email}">${email}</a>. If a shipment returns due to an incorrect address or missed delivery attempts, re-dispatch arrangements will be coordinated directly with you.</p>
          </section>

          <section id="returns" class="card policy-card">
            <div class="policy-card-head">
              <div>
                <p class="eyebrow">Section 04</p>
                <h2>Returns &amp; Refund Policy</h2>
              </div>
              <span class="policy-badge">7-Day Support</span>
            </div>
            <p>Customer satisfaction matters to us. CartNova provides <strong>7-day return support</strong> from our Rajkot studio for eligible orders delivered across India.</p>

            <h3>1. Return &amp; Exchange Eligibility Conditions</h3>
            <ul class="policy-list">
              <li><strong>Clothing &amp; Accessories Condition:</strong> Apparel must be unworn, unwashed, unaltered, odor-free, and returned with original brand tags, price labels, and intact packaging/invoice.</li>
              <li><strong>Exchanges &amp; Stock Availability:</strong> Eligible size or variant exchanges are fulfilled subject to current inventory availability.</li>
              <li><strong>Hygiene &amp; Category Exceptions:</strong> For safety and hygiene, opened skincare, lipsticks, personal care items, and unsealed fragrances are not eligible for return unless received damaged or incorrect.</li>
            </ul>

            <h3>2. Order Cancellations &amp; Damaged / Wrong Products</h3>
            <p>You may request order cancellation prior to dispatch by reaching support on <a href="${telHref}">${phone}</a> or <a href="mailto:${email}">${email}</a>. If an item arrives damaged, defective, or incorrect, report it promptly after delivery with clear parcel photos and your order reference for prioritized assistance.</p>

            <h3>3. Return Process &amp; Refund Procedures</h3>
            <p>To initiate a return within 7 days of delivery, contact us with your CartNova order reference (<code>CN-...</code>) so our team can confirm pickup or return instructions. Once the returned item passes quality inspection at our Rajkot studio, approved refunds are issued to your original Razorpay payment method for prepaid orders or via bank transfer/UPI for Cash on Delivery orders.</p>
          </section>
        </div>

        <div class="seo-crosslinks">
          <h2 class="seo-crosslinks-title">Continue Shopping &amp; Support</h2>
          <ul class="seo-crosslinks-list">
            <li><a href="/shop.html">Shop All Products</a></li>
            <li><a href="/categories/womens-fashion/">Women's Fashion</a></li>
            <li><a href="/categories/mens-fashion/">Men's Fashion</a></li>
            <li><a href="/contact.html">Contact Support</a></li>
            <li><a href="/about.html">About CartNova</a></li>
          </ul>
        </div>
      </div>
    </section>
  </main>

  <div id="site-footer">${renderSsrFooter(base, data)}</div>

  <script>window.CARTNOVA_BASE = "${base}";</script>
  <script src="${base}assets/data.js?v=${DATA_ASSET_VERSION}"></script>
  <script src="${base}assets/app.js?v=${ASSET_VERSION}"></script>
  <script>
    CartNova.renderLayout("policies");

    (function () {
      const links = document.querySelectorAll("[data-policy-link]");
      function syncActivePill() {
        const current = (window.location.hash || "#privacy").replace("#", "");
        links.forEach((a) => {
          a.classList.toggle("active", a.getAttribute("data-policy-link") === current);
        });
      }
      window.addEventListener("hashchange", syncActivePill);
      links.forEach((a) => {
        a.addEventListener("click", () => {
          setTimeout(syncActivePill, 10);
        });
      });
      syncActivePill();
    })();
  </script>
</body>
</html>
`;
}

function replaceBlock(html, startMarker, endMarker, innerContent) {
  const startIdx = html.indexOf(startMarker);
  const endIdx = html.indexOf(endMarker);
  if (startIdx === -1 || endIdx === -1 || endIdx < startIdx) return html;
  return (
    html.slice(0, startIdx) +
    `${startMarker}\n${innerContent}\n${endMarker}` +
    html.slice(endIdx + endMarker.length)
  );
}

function updateRootSsrContent(data, categoryMap) {
  const robotsPath = path.join(HTML_DIR, "robots.txt");
  let previousOrigin = null;
  if (fs.existsSync(robotsPath)) {
    const robotsTxt = fs.readFileSync(robotsPath, "utf8");
    const smMatch = robotsTxt.match(/^Sitemap:\s*(https?:\/\/[^/\s]+)\/sitemap\.xml/im);
    if (smMatch && smMatch[1] && smMatch[1].replace(/\/+$/, "") !== SITE_URL) {
      previousOrigin = smMatch[1].replace(/\/+$/, "");
      fs.writeFileSync(robotsPath, robotsTxt.replaceAll(previousOrigin, SITE_URL), "utf8");
    }
  }

  const rootHeaderMap = [
    ["index.html", "home"],
    ["shop.html", "shop"],
    ["blog.html", "blog"],
    ["about.html", "about"],
    ["contact.html", "contact"],
    ["product.html", "shop"],
    ["blog-post.html", "blog"],
    ["cart.html", ""],
    ["checkout.html", ""],
    ["404.html", ""],
  ];

  // Sync SSR header, footer, and versioned asset URLs across root HTML pages
  const rootAssetFiles = rootHeaderMap.map(([fileName]) => fileName);
  for (const fileName of rootAssetFiles) {
    const filePath = path.join(HTML_DIR, fileName);
    if (!fs.existsSync(filePath)) continue;
    let html = fs.readFileSync(filePath, "utf8");
    if (previousOrigin) {
      html = html.replaceAll(previousOrigin, SITE_URL);
    }
    html = html
      .replace(/assets\/styles\.css(?:\?v=[^"']*)?/g, `assets/styles.css?v=${STYLES_ASSET_VERSION}`)
      .replace(/assets\/data\.js(?:\?v=[^"']*)?/g, `assets/data.js?v=${DATA_ASSET_VERSION}`)
      .replace(/assets\/app\.js(?:\?v=[^"']*)?/g, `assets/app.js?v=${ASSET_VERSION}`);
    fs.writeFileSync(filePath, html, "utf8");
  }

  for (const [fileName, activePage] of rootHeaderMap) {
    const filePath = path.join(HTML_DIR, fileName);
    if (!fs.existsSync(filePath)) continue;
    let html = fs.readFileSync(filePath, "utf8");
    html = replaceBlock(
      html,
      "<!-- SSR:HEADER:START -->",
      "<!-- SSR:HEADER:END -->",
      renderSsrHeader("", data, activePage)
        .replace("<!-- SSR:HEADER:START -->\n", "")
        .replace("\n  <!-- SSR:HEADER:END -->", "")
    );
    html = replaceBlock(
      html,
      "<!-- SSR:FOOTER:START -->",
      "<!-- SSR:FOOTER:END -->",
      renderSsrFooter("", data)
        .replace("<!-- SSR:FOOTER:START -->\n", "")
        .replace("\n  <!-- SSR:FOOTER:END -->", "")
    );

    if (fileName === "index.html") {
      const catsHtml = data.categories
        .map(
          (c) => `        <a href="/categories/${encodeURIComponent(c.slug)}/" class="cat-card">
          <img src="${escapeHtml(c.image)}" alt="${escapeHtml(c.name)} collection at CartNova Store" width="600" height="600" loading="lazy" decoding="async" />
          <div class="cat-card-body">
            <h3>${escapeHtml(c.name)}</h3>
            <span>Explore →</span>
          </div>
        </a>`
        )
        .join("\n");

      const usedIds = new Set();
      const catCounts = new Map();
      const pickHomeProducts = (list, count = 4) => {
        const picked = [];
        const rowCats = new Set();
        for (const item of list) {
          if (picked.length >= count) break;
          if (usedIds.has(item.id) || rowCats.has(item.category) || (catCounts.get(item.category) || 0) >= 2)
            continue;
          usedIds.add(item.id);
          rowCats.add(item.category);
          catCounts.set(item.category, (catCounts.get(item.category) || 0) + 1);
          picked.push(item);
        }
        if (picked.length < count) {
          for (const item of list) {
            if (picked.length >= count) break;
            if (usedIds.has(item.id)) continue;
            usedIds.add(item.id);
            picked.push(item);
          }
        }
        return picked;
      };

      const trending = pickHomeProducts(data.products.filter((p) => p.trending), 4);
      const offers = pickHomeProducts(
        [...data.products].sort(
          (a, b) =>
            discountPercent(b.price, b.discount_price) -
            discountPercent(a.price, a.discount_price)
        ),
        4
      );
      const bestsellers = pickHomeProducts(data.products.filter((p) => p.bestseller), 4);
      const arrivals = pickHomeProducts([...data.products].reverse(), 4);

      html = replaceBlock(html, "<!-- SSR:HOME_CATEGORIES:START -->", "<!-- SSR:HOME_CATEGORIES:END -->", catsHtml);
      html = replaceBlock(
        html,
        "<!-- SSR:HOME_TRENDING:START -->",
        "<!-- SSR:HOME_TRENDING:END -->",
        trending.map((p) => renderStaticProductCard(p, categoryMap, "")).join("\n")
      );
      html = replaceBlock(
        html,
        "<!-- SSR:HOME_OFFERS:START -->",
        "<!-- SSR:HOME_OFFERS:END -->",
        offers.map((p) => renderStaticProductCard(p, categoryMap, "")).join("\n")
      );
      html = replaceBlock(
        html,
        "<!-- SSR:HOME_BESTSELLERS:START -->",
        "<!-- SSR:HOME_BESTSELLERS:END -->",
        bestsellers.map((p) => renderStaticProductCard(p, categoryMap, "")).join("\n")
      );
      html = replaceBlock(
        html,
        "<!-- SSR:HOME_ARRIVALS:START -->",
        "<!-- SSR:HOME_ARRIVALS:END -->",
        arrivals.map((p) => renderStaticProductCard(p, categoryMap, "")).join("\n")
      );

      const featuredList = [...trending, ...offers, ...bestsellers, ...arrivals];
      const homeItemListSchema = {
        "@context": "https://schema.org",
        "@type": "ItemList",
        name: "Featured Products on CartNova Store",
        numberOfItems: featuredList.length,
        itemListElement: featuredList.map((p, idx) => ({
          "@type": "ListItem",
          position: idx + 1,
          name: p.name,
          url: `${SITE_URL}/products/${encodeURIComponent(p.slug)}/`,
        })),
      };
      html = replaceBlock(
        html,
        "<!-- SSR:HOME_ITEMLIST_START -->",
        "<!-- SSR:HOME_ITEMLIST_END -->",
        `  <script type="application/ld+json">\n${safeJsonLd(homeItemListSchema)}\n  </script>`
      );
    } else if (fileName === "shop.html") {
      const shopCards = data.products
        .map((p) => renderStaticProductCard(p, categoryMap, ""))
        .join("\n");
      html = replaceBlock(html, "<!-- SSR:SHOP_GRID:START -->", "<!-- SSR:SHOP_GRID:END -->", shopCards);
    } else if (fileName === "blog.html") {
      const blogCards = data.blogPosts
        .map(
          (p) => `          <article class="product-card">
            <a href="/blog/${encodeURIComponent(p.slug)}/" style="aspect-ratio:16/9;overflow:hidden;background:#f3f4f6;">
              <img src="${escapeHtml(p.image)}" alt="${escapeHtml(p.title)} — CartNova ${escapeHtml(p.category)} guide" width="800" height="450" loading="lazy" decoding="async" style="width:100%;height:100%;object-fit:cover;" />
            </a>
            <div class="product-body">
              <span class="product-cat" style="color:#0284c7;">${escapeHtml(p.category)} • ${escapeHtml(p.date)}</span>
              <a href="/blog/${encodeURIComponent(p.slug)}/" class="product-title" style="font-size:18px;margin:8px 0;">${escapeHtml(p.title)}</a>
              <p style="font-size:13px;color:#4b5563;margin:0 0 14px;flex:1;">${escapeHtml(p.excerpt)}</p>
              <a href="/blog/${encodeURIComponent(p.slug)}/" style="font-size:13px;font-weight:700;">Read More →</a>
            </div>
          </article>`
        )
        .join("\n");
      html = replaceBlock(html, "<!-- SSR:BLOG_GRID:START -->", "<!-- SSR:BLOG_GRID:END -->", blogCards);
    }

    fs.writeFileSync(filePath, html, "utf8");
  }
}

function buildSitemapXml(data) {
  const urls = [
    { loc: `${SITE_URL}/`, changefreq: "daily", priority: "1.0" },
    { loc: `${SITE_URL}/shop.html`, changefreq: "daily", priority: "0.9" },
    { loc: `${SITE_URL}/blog.html`, changefreq: "weekly", priority: "0.8" },
    { loc: `${SITE_URL}/about.html`, changefreq: "monthly", priority: "0.6" },
    { loc: `${SITE_URL}/contact.html`, changefreq: "monthly", priority: "0.6" },
    { loc: `${SITE_URL}/policies`, changefreq: "monthly", priority: "0.6" },
    ...data.categories.map((c) => ({
      loc: `${SITE_URL}/categories/${encodeURIComponent(c.slug)}/`,
      changefreq: "weekly",
      priority: "0.8",
    })),
    ...data.products.map((p) => ({
      loc: `${SITE_URL}/products/${encodeURIComponent(p.slug)}/`,
      changefreq: "weekly",
      priority: "0.85",
    })),
    ...data.blogPosts.map((b) => ({
      loc: `${SITE_URL}/blog/${encodeURIComponent(b.slug)}/`,
      changefreq: "monthly",
      priority: "0.75",
    })),
  ];

  const entries = urls
    .map(
      (u) => `  <url>
    <loc>${u.loc}</loc>
    <lastmod>${LASTMOD}</lastmod>
    <changefreq>${u.changefreq}</changefreq>
    <priority>${u.priority}</priority>
  </url>`
    )
    .join("\n");

  return {
    count: urls.length,
    xml: `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${entries}
</urlset>
`,
  };
}

function buildLlmsTxt(data, categoryMap) {
  const catLines = data.categories
    .map(
      (c) =>
        `- [${c.name}](${SITE_URL}/categories/${encodeURIComponent(c.slug)}/): ${c.description}`
    )
    .join("\n");

  const productLines = data.products
    .map((p) => {
      const cat = categoryMap.get(p.category)?.name || p.category;
      const price = effectivePrice(p);
      return `- [${p.name}](${SITE_URL}/products/${encodeURIComponent(p.slug)}/) (${cat}, ${formatINR(price)}): ${p.description}`;
    })
    .join("\n");

  const blogLines = data.blogPosts
    .map((b) => `- [${b.title}](${SITE_URL}/blog/${encodeURIComponent(b.slug)}/): ${b.excerpt}`)
    .join("\n");

  return `# CartNova

> CartNova is an Indian curated lifestyle, fashion, electronics, and home goods store based in Rajkot, Gujarat, India. Orders ship nationwide with free express delivery over ₹999 (₹99 flat shipping below ₹999) and support Razorpay UPI/Cards as well as Cash on Delivery (COD).

## Store Policies & Contact
- Storefront URL: ${SITE_URL}/
- Address: ${data.brand.address}
- Phone / WhatsApp: ${data.brand.phone}
- Email: ${data.brand.email}
- Support Hours: ${data.brand.hours}

## Core Pages
- [Homepage](${SITE_URL}/): Featured products, bestsellers, and curated collections
- [Shop Catalog](${SITE_URL}/shop.html): Filterable catalog of all ${data.products.length} products across ${data.categories.length} categories
- [Editorial Blog](${SITE_URL}/blog.html): Style, home decor, skincare, and audio guides
- [About CartNova](${SITE_URL}/about.html): Brand story, mission, and quality commitments
- [Contact Us](${SITE_URL}/contact.html): Customer support details and store location
- [Store Policies](${SITE_URL}/policies): Privacy Policy, Terms of Service, Shipping Policy, and Returns & Refund Policy

## Categories (${data.categories.length})
${catLines}

## Products (${data.products.length})
${productLines}

## Editorial Guides (${data.blogPosts.length})
${blogLines}
`;
}

function writeCleanFile(targetPath, content) {
  fs.mkdirSync(path.dirname(targetPath), { recursive: true });
  fs.writeFileSync(targetPath, content, "utf8");
}

function main() {
  const data = loadCatalogData();
  const categoryMap = new Map(data.categories.map((c) => [c.slug, c]));

  for (const cat of data.categories) {
    const outFile = path.join(HTML_DIR, "categories", cat.slug, "index.html");
    writeCleanFile(outFile, buildCategoryPage(cat, data, categoryMap));
  }

  for (const prod of data.products) {
    const outFile = path.join(HTML_DIR, "products", prod.slug, "index.html");
    writeCleanFile(outFile, buildProductPage(prod, data, categoryMap));
  }

  for (const post of data.blogPosts) {
    const outFile = path.join(HTML_DIR, "blog", post.slug, "index.html");
    writeCleanFile(outFile, buildBlogPage(post, data, categoryMap));
  }

  writeCleanFile(path.join(HTML_DIR, "policies", "index.html"), buildPoliciesPage(data));

  updateRootSsrContent(data, categoryMap);

  const { count, xml } = buildSitemapXml(data);
  writeCleanFile(path.join(HTML_DIR, "sitemap.xml"), xml);
  writeCleanFile(path.join(HTML_DIR, "llms.txt"), buildLlmsTxt(data, categoryMap));

  console.log(
    `Generated ${data.categories.length} category pages, ${data.products.length} product pages, ${data.blogPosts.length} blog pages, policies page, updated SSR markers on root HTML, sitemap.xml (${count} URLs), and llms.txt.`
  );
}

main();
