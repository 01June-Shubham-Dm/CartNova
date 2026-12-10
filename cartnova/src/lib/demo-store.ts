import crypto from 'node:crypto';
import type {
  BlogCategory,
  BlogPost,
  Category,
  ContactMessage,
  NewsletterSubscriber,
  Order,
  Product,
  ProductImage,
  Profile,
  Review,
} from './types';

export interface DemoStore {
  categories: Category[];
  products: Product[];
  blogCategories: BlogCategory[];
  blogPosts: BlogPost[];
  reviews: Review[];
  orders: Order[];
  contacts: ContactMessage[];
  subscribers: NewsletterSubscriber[];
  customers: Profile[];
}

const CREATED_TS = '2026-11-20T08:00:00.000Z';

const RAW_CATEGORIES: Array<{
  id: string;
  name: string;
  slug: string;
  image_url: string;
  description: string;
  sort_order: number;
}> = [
  {
    id: 'cat-1',
    name: "Men's Fashion",
    slug: 'mens-fashion',
    image_url: 'https://images.unsplash.com/photo-1617137968427-85924c800a22?w=600&h=600&fit=crop',
    description: 'Tailored shirts, structured outerwear, and everyday menswear essentials.',
    sort_order: 1,
  },
  {
    id: 'cat-2',
    name: "Women's Fashion",
    slug: 'womens-fashion',
    image_url: 'https://images.unsplash.com/photo-1483985988355-763728e1935b?w=600&h=600&fit=crop',
    description: 'Refined silhouettes, effortless dresses, and modern wardrobe staples.',
    sort_order: 2,
  },
  {
    id: 'cat-3',
    name: 'Electronics',
    slug: 'electronics',
    image_url: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=600&h=600&fit=crop',
    description: 'Precision audio, smart wearables, and next-gen desktop gear.',
    sort_order: 3,
  },
  {
    id: 'cat-4',
    name: 'Beauty & Personal Care',
    slug: 'beauty-personal-care',
    image_url: 'https://images.unsplash.com/photo-1596462502278-27bfdc403348?w=600&h=600&fit=crop',
    description: 'Clean skincare serums, botanical hair care, and signature fragrances.',
    sort_order: 4,
  },
  {
    id: 'cat-5',
    name: 'Home & Living',
    slug: 'home-living',
    image_url: 'https://images.unsplash.com/photo-1586023492125-27b2c045efd7?w=600&h=600&fit=crop',
    description: 'Architectural lighting, tactile textiles, and minimalist ceramics.',
    sort_order: 5,
  },
  {
    id: 'cat-6',
    name: 'Shoes & Footwear',
    slug: 'shoes-footwear',
    image_url: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=600&h=600&fit=crop',
    description: 'Handcrafted boots, crisp sneakers, and performance runners.',
    sort_order: 6,
  },
  {
    id: 'cat-7',
    name: 'Accessories',
    slug: 'accessories',
    image_url: 'https://images.unsplash.com/photo-1523170335258-f5ed11844a49?w=600&h=600&fit=crop',
    description: 'Minimalist timepieces, leather carryalls, and polarized eyewear.',
    sort_order: 7,
  },
  {
    id: 'cat-8',
    name: 'Kids Collection',
    slug: 'kids-collection',
    image_url: 'https://images.unsplash.com/photo-1519238263530-99bdd11df2ea?w=600&h=600&fit=crop',
    description: 'Play-ready organic apparel, backpacks, and creative building sets.',
    sort_order: 8,
  },
];

const RAW_PRODUCTS: Array<{
  id: string;
  name: string;
  slug: string;
  catSlug: string;
  price: number;
  discount_price: number | null;
  stock: number;
  is_trending: boolean;
  is_bestseller: boolean;
  is_featured: boolean;
  images: string[];
  description: string;
}> = [
  { id: 'p1', name: 'Classic Oxford Shirt', slug: 'classic-oxford-shirt', catSlug: 'mens-fashion', price: 2499, discount_price: 1899, stock: 50, is_trending: true, is_bestseller: true, is_featured: true, images: ['https://images.unsplash.com/photo-1602810318383-e386cc2a3ccf?w=800&h=800&fit=crop', 'https://images.unsplash.com/photo-1596755094514-f87e34085b2c?w=800&h=800&fit=crop'], description: 'Breathable 100% combed cotton Oxford shirt with a crisp button-down collar. Tailored silhouette designed for effortless desk-to-dinner versatility.' },
  { id: 'p2', name: 'Slim Fit Stretch Chinos', slug: 'slim-fit-chinos', catSlug: 'mens-fashion', price: 1999, discount_price: 1499, stock: 35, is_trending: false, is_bestseller: true, is_featured: false, images: ['https://images.unsplash.com/photo-1473966968600-fa801b869a1a?w=800&h=800&fit=crop'], description: 'Tailored stretch cotton twill chinos offering unrestricted mobility and a clean modern taper from knee to ankle.' },
  { id: 'p3', name: 'Full-Grain Leather Bomber', slug: 'leather-bomber-jacket', catSlug: 'mens-fashion', price: 8999, discount_price: 6999, stock: 15, is_trending: true, is_bestseller: false, is_featured: true, images: ['https://images.unsplash.com/photo-1551028719-00167b16eac5?w=800&h=800&fit=crop'], description: 'Supple full-grain leather bomber jacket featuring quilted satin lining, brushed metal zippers, and ribbed cuffs.' },
  { id: 'p4', name: 'Tailored Navy Wool Blazer', slug: 'formal-blazer-navy', catSlug: 'mens-fashion', price: 5999, discount_price: 4499, stock: 20, is_trending: false, is_bestseller: false, is_featured: false, images: ['https://images.unsplash.com/photo-1507679799987-c73779587ccf?w=800&h=800&fit=crop'], description: 'Two-button structured navy blazer cut from fine Australian wool blend with breathable half-canvas construction.' },

  { id: 'p5', name: 'Botanical Floral Maxi Dress', slug: 'floral-maxi-dress', catSlug: 'womens-fashion', price: 3499, discount_price: 2799, stock: 25, is_trending: true, is_bestseller: true, is_featured: true, images: ['https://images.unsplash.com/photo-1572804013309-59a88b7e92f1?w=800&h=800&fit=crop'], description: 'Flowing viscose-georgette maxi dress adorned with a muted botanical print, adjustable waist tie, and subtle side slit.' },
  { id: 'p6', name: 'Pure Cashmere Crew Cardigan', slug: 'cashmere-cardigan', catSlug: 'womens-fashion', price: 4999, discount_price: 3999, stock: 20, is_trending: false, is_bestseller: true, is_featured: false, images: ['https://images.unsplash.com/photo-1434389677669-e08b4cac3105?w=800&h=800&fit=crop'], description: 'Featherlight Mongolian cashmere cardigan with horn buttons and fine rib-knit trim for effortless layering.' },
  { id: 'p7', name: 'High-Waist Crepe Palazzo', slug: 'high-waist-palazzo-pants', catSlug: 'womens-fashion', price: 2299, discount_price: 1799, stock: 30, is_trending: true, is_bestseller: false, is_featured: false, images: ['https://images.unsplash.com/photo-1594633312681-425c7b97ccd1?w=800&h=800&fit=crop'], description: 'Fluid wide-leg trousers tailored from wrinkle-resistant matte crepe with concealed side zip and deep pockets.' },
  { id: 'p8', name: 'Chikankari Embroidered Kurti Set', slug: 'embroidered-kurti-set', catSlug: 'womens-fashion', price: 3999, discount_price: 2999, stock: 18, is_trending: false, is_bestseller: false, is_featured: true, images: ['https://images.unsplash.com/photo-1610030469983-98e550d6193c?w=800&h=800&fit=crop'], description: 'Artisanal hand-embroidered cotton kurti paired with tailored straight trousers and a sheer organza dupatta.' },

  { id: 'p9', name: 'Studio ANC Wireless Headphones', slug: 'wireless-nc-headphones', catSlug: 'electronics', price: 12999, discount_price: 9999, stock: 40, is_trending: true, is_bestseller: true, is_featured: true, images: ['https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=800&h=800&fit=crop', 'https://images.unsplash.com/photo-1546435770-a3e426bf472b?w=800&h=800&fit=crop'], description: 'Flagship over-ear wireless headphones with hybrid active noise cancellation, 36-hour battery life, and memory-foam earcups.' },
  { id: 'p10', name: 'Pulse AMOLED Fitness Watch', slug: 'smart-fitness-watch', catSlug: 'electronics', price: 7999, discount_price: 5999, stock: 55, is_trending: true, is_bestseller: true, is_featured: false, images: ['https://images.unsplash.com/photo-1579586337278-3befd40fd17a?w=800&h=800&fit=crop', 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=800&h=800&fit=crop'], description: 'Ultra-bright 1.43" AMOLED smartwatch featuring dual-band GPS, 24/7 heart rate & SpO2 tracking, and 10-day battery.' },
  { id: 'p11', name: 'Acoustic 360 Bluetooth Speaker', slug: 'portable-bt-speaker', catSlug: 'electronics', price: 4999, discount_price: 3499, stock: 60, is_trending: false, is_bestseller: true, is_featured: false, images: ['https://images.unsplash.com/photo-1608043152269-423dbba4e7e1?w=800&h=800&fit=crop'], description: 'IPX7 waterproof portable speaker delivering rich 360-degree acoustics, deep bass radiator, and 14-hour USB-C playback.' },
  { id: 'p12', name: 'Tactile Pro Mechanical Keyboard', slug: 'mechanical-gaming-keyboard', catSlug: 'electronics', price: 6999, discount_price: 5499, stock: 25, is_trending: true, is_bestseller: false, is_featured: false, images: ['https://images.unsplash.com/photo-1595225476474-87563907a212?w=800&h=800&fit=crop'], description: 'CNC-machined aluminum 75% wireless mechanical keyboard with hot-swappable tactile switches and double-shot PBT keycaps.' },

  { id: 'p13', name: 'Radiance 15% Vitamin C Serum', slug: 'vitamin-c-serum', catSlug: 'beauty-personal-care', price: 1299, discount_price: 999, stock: 80, is_trending: true, is_bestseller: true, is_featured: false, images: ['https://images.unsplash.com/photo-1620916566398-39f1143ab7be?w=800&h=800&fit=crop'], description: 'Stabilized L-ascorbic acid facial serum enriched with ferulic acid and hyaluronic complex for visibly brighter, firmer skin.' },
  { id: 'p14', name: 'Velvet Matte Lip Quartet', slug: 'matte-lipstick-collection', catSlug: 'beauty-personal-care', price: 1999, discount_price: 1499, stock: 45, is_trending: false, is_bestseller: true, is_featured: false, images: ['https://images.unsplash.com/photo-1586495777744-4413f21062fa?w=800&h=800&fit=crop'], description: 'Curated set of four weightless, vitamin-E infused matte lipsticks spanning nude rose to deep crimson.' },
  { id: 'p15', name: 'Botanical Argan Hair Ritual', slug: 'premium-hair-care-kit', catSlug: 'beauty-personal-care', price: 2499, discount_price: 1799, stock: 35, is_trending: false, is_bestseller: false, is_featured: false, images: ['https://images.unsplash.com/photo-1526947425960-945c6e72858f?w=800&h=800&fit=crop'], description: 'Complete four-step sulfate-free hair restoration ritual formulated with cold-pressed Moroccan argan oil and vegan keratin.' },
  { id: 'p16', name: 'Noir Amber Eau de Parfum', slug: 'luxury-perfume-noir', catSlug: 'beauty-personal-care', price: 3999, discount_price: 2999, stock: 20, is_trending: true, is_bestseller: false, is_featured: true, images: ['https://images.unsplash.com/photo-1541643600914-78b084683601?w=800&h=800&fit=crop'], description: 'Small-batch 100ml extrait de parfum opening with bergamot spice over warm smoked oud, ambergris, and Madagascar vanilla.' },

  { id: 'p17', name: 'Architect LED Task Lamp', slug: 'ergonomic-desk-lamp', catSlug: 'home-living', price: 2999, discount_price: 2299, stock: 30, is_trending: false, is_bestseller: false, is_featured: false, images: ['https://images.unsplash.com/photo-1507473885765-e6ed057f782c?w=800&h=800&fit=crop'], description: 'Matte anodized aluminum desk lamp with stepless dimming, 3 color temperatures, and integrated wireless charging base.' },
  { id: 'p18', name: 'Handloom Organic Cotton Throw', slug: 'handwoven-cotton-throw', catSlug: 'home-living', price: 1999, discount_price: 1499, stock: 25, is_trending: false, is_bestseller: true, is_featured: false, images: ['https://images.unsplash.com/photo-1580301762395-21ce84d00bc6?w=800&h=800&fit=crop'], description: 'Breathable textured herringbone throw blanket handwoven from unbleached organic cotton with knotted fringe.' },
  { id: 'p19', name: 'Matte Stoneware Planter Trio', slug: 'ceramic-planter-set', catSlug: 'home-living', price: 1799, discount_price: 1299, stock: 40, is_trending: true, is_bestseller: false, is_featured: false, images: ['https://images.unsplash.com/photo-1485955900006-10f4d324d411?w=800&h=800&fit=crop'], description: 'Set of three kiln-fired ceramic planters in chalk, slate, and terracotta finishes complete with natural bamboo drainage trays.' },
  { id: 'p20', name: 'Botanical Soy Candle Quartet', slug: 'scented-candle-collection', catSlug: 'home-living', price: 1499, discount_price: 1099, stock: 50, is_trending: true, is_bestseller: true, is_featured: false, images: ['https://images.unsplash.com/photo-1602874801007-bd458bb1b8b6?w=800&h=800&fit=crop'], description: 'Hand-poured 100% soy wax apothecary candles scented with French lavender, cedarwood, eucalyptus, and sandalwood.' },

  { id: 'p21', name: 'Court Classic Canvas Sneakers', slug: 'white-canvas-sneakers', catSlug: 'shoes-footwear', price: 2999, discount_price: 2299, stock: 45, is_trending: true, is_bestseller: true, is_featured: false, images: ['https://images.unsplash.com/photo-1549298916-b41d501d3772?w=800&h=800&fit=crop', 'https://images.unsplash.com/photo-1525966222134-fcfa99b8ae77?w=800&h=800&fit=crop'], description: 'Minimalist low-top sneakers in heavyweight organic canvas with vulcanized rubber cupsole and OrthoLite cushioned footbed.' },
  { id: 'p22', name: 'Artisan Suede Chelsea Boots', slug: 'leather-chelsea-boots', catSlug: 'shoes-footwear', price: 6999, discount_price: 5499, stock: 20, is_trending: false, is_bestseller: false, is_featured: false, images: ['https://images.unsplash.com/photo-1638247025967-b4e38f787b76?w=800&h=800&fit=crop'], description: 'Hand-lasted water-repellent suede Chelsea boots built on a stitched Goodyear welt sole for decades of wear.' },
  { id: 'p23', name: 'Velocity Knit Running Shoes', slug: 'running-shoes-pro', catSlug: 'shoes-footwear', price: 4999, discount_price: 3999, stock: 35, is_trending: true, is_bestseller: true, is_featured: false, images: ['https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=800&h=800&fit=crop'], description: 'Engineered breathable Flyknit runners with nitrogen-infused midsole foam and high-abrasion carbon rubber outsole.' },
  { id: 'p24', name: 'Sculpted Suede Block Heels', slug: 'womens-block-heels', catSlug: 'shoes-footwear', price: 3499, discount_price: 2799, stock: 25, is_trending: false, is_bestseller: false, is_featured: false, images: ['https://images.unsplash.com/photo-1543163521-1bf539c55dd2?w=800&h=800&fit=crop'], description: 'Architectural square-toe block heel sandals wrapped in butter-soft goat suede with memory-padded leather insoles.' },

  { id: 'p25', name: 'Chrono Minimalist Silver Watch', slug: 'minimalist-watch-silver', catSlug: 'accessories', price: 5999, discount_price: 4499, stock: 30, is_trending: true, is_bestseller: true, is_featured: true, images: ['https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=800&h=800&fit=crop', 'https://images.unsplash.com/photo-1524592094714-0f0654e20314?w=800&h=800&fit=crop'], description: '38mm surgical-grade stainless steel dress watch powered by Japanese Miyota movement under scratch-proof sapphire crystal.' },
  { id: 'p26', name: 'Structured Pebble Leather Tote', slug: 'leather-tote-bag', catSlug: 'accessories', price: 4499, discount_price: 3499, stock: 20, is_trending: false, is_bestseller: true, is_featured: false, images: ['https://images.unsplash.com/photo-1548036328-c9fa89d128fa?w=800&h=800&fit=crop', 'https://images.unsplash.com/photo-1590874103328-eac38a683ce7?w=800&h=800&fit=crop'], description: 'Everyday structured carryall crafted from full-grain pebbled leather with padded 15-inch laptop sleeve and zip top.' },
  { id: 'p27', name: 'Polarized Titanium Aviators', slug: 'aviator-sunglasses', catSlug: 'accessories', price: 2499, discount_price: 1899, stock: 40, is_trending: true, is_bestseller: false, is_featured: false, images: ['https://images.unsplash.com/photo-1511499767150-a48a237f0083?w=800&h=800&fit=crop'], description: 'Featherweight titanium frame aviators fitted with anti-reflective CR-39 polarized lenses offering 100% UVA/UVB protection.' },
  { id: 'p28', name: 'Hand-Rolled Mulberry Silk Scarf', slug: 'silk-scarf-print', catSlug: 'accessories', price: 1999, discount_price: 1499, stock: 35, is_trending: false, is_bestseller: false, is_featured: false, images: ['https://images.unsplash.com/photo-1601924994987-69e26d50dc26?w=800&h=800&fit=crop'], description: '100% 16-momme mulberry silk square scarf finished with hand-rolled edges and heritage archival motif.' },

  { id: 'p29', name: 'Organic Dino Graphic Tee Pack', slug: 'dino-print-tshirt-set', catSlug: 'kids-collection', price: 1299, discount_price: 999, stock: 60, is_trending: false, is_bestseller: true, is_featured: false, images: ['https://images.unsplash.com/photo-1519238263530-99bdd11df2ea?w=800&h=800&fit=crop'], description: 'Trio of ultra-soft GOTS-certified organic cotton jersey tees with water-based prints. Pre-shrunk for everyday play.' },
  { id: 'p30', name: 'All-Weather Kids Rain Boots', slug: 'kids-rain-boots', catSlug: 'kids-collection', price: 1499, discount_price: 1099, stock: 40, is_trending: false, is_bestseller: false, is_featured: false, images: ['https://images.unsplash.com/photo-1514989940723-e8e51635b782?w=800&h=800&fit=crop'], description: 'Natural vulcanized rubber rain boots with easy-grab pull handles, fleece lining, and high-grip lugged soles.' },
  { id: 'p31', name: 'Creative Architect 500pc Blocks', slug: 'building-blocks-500pc', catSlug: 'kids-collection', price: 2499, discount_price: 1899, stock: 30, is_trending: true, is_bestseller: false, is_featured: false, images: ['https://images.unsplash.com/photo-1587654780291-39c9404d746b?w=800&h=800&fit=crop'], description: '500-piece interlocking STEM building brick kit with idea booklet and snap-lid storage box. Safe BPA-free ABS.' },
  { id: 'p32', name: 'Explorer Kids Daypack', slug: 'kids-backpack-animal', catSlug: 'kids-collection', price: 1799, discount_price: 1299, stock: 35, is_trending: false, is_bestseller: false, is_featured: false, images: ['https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=800&h=800&fit=crop'], description: 'Ergonomic water-resistant kids school backpack with reflective chest strap, insulated lunch pocket, and wipe-clean lining.' },
];

function buildInitialDemoStore(): DemoStore {
  const categories: Category[] = RAW_CATEGORIES.map((c) => ({
    ...c,
    created_at: CREATED_TS,
  }));
  const catBySlug = new Map(categories.map((c) => [c.slug, c]));

  const products: Product[] = RAW_PRODUCTS.map((p, idx) => {
    const category = catBySlug.get(p.catSlug) ?? null;
    const images: ProductImage[] = p.images.map((url, imgIdx) => ({
      id: `${p.id}-img-${imgIdx + 1}`,
      product_id: p.id,
      url,
      sort_order: imgIdx,
      is_primary: imgIdx === 0,
    }));
    return {
      id: p.id,
      category_id: category?.id ?? null,
      name: p.name,
      slug: p.slug,
      description: p.description,
      price: p.price,
      discount_price: p.discount_price,
      stock: p.stock,
      is_featured: p.is_featured,
      is_trending: p.is_trending,
      is_bestseller: p.is_bestseller,
      is_active: true,
      created_at: new Date(Date.parse(CREATED_TS) + idx * 60000).toISOString(),
      category,
      images,
    };
  });

  const blogCategories: BlogCategory[] = [
    { id: 'bcat-1', name: 'Fashion Tips', slug: 'fashion-tips' },
    { id: 'bcat-2', name: 'Home Decor', slug: 'home-decor' },
    { id: 'bcat-3', name: 'Tech Reviews', slug: 'tech-reviews' },
    { id: 'bcat-4', name: 'Beauty', slug: 'beauty' },
  ];

  const blogPosts: BlogPost[] = [
    {
      id: 'post-1',
      category_id: 'bcat-1',
      author_id: null,
      title: '10 Must-Have Wardrobe Essentials for Modern Minimalists',
      slug: '10-wardrobe-essentials-2025',
      excerpt: 'Build a versatile capsule wardrobe with timeless pieces designed for effortless daily styling.',
      content: '<h2>Building Your Capsule Wardrobe</h2><p>A well-curated wardrobe eliminates morning decision fatigue while keeping your look razor-sharp. Instead of chasing fleeting micro-trends, invest in foundational garments built from breathable natural fibers.</p><h3>1. The Crisp Oxford Shirt</h3><p>Nothing bridges smart-casual and tailored workwear like a heavyweight Oxford shirt. Pair it under wool blazers or roll the cuffs with slim chinos.</p><h3>2. Structured Outerwear</h3><p>A clean leather bomber or tailored navy blazer adds immediate depth and structure to even a simple white tee and denim.</p>',
      featured_image: 'https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=1200&h=675&fit=crop',
      author_name: 'Aarav Mehta',
      is_published: true,
      published_at: '2026-11-25T10:00:00.000Z',
      created_at: '2026-11-25T10:00:00.000Z',
      category: blogCategories[0],
    },
    {
      id: 'post-2',
      category_id: 'bcat-2',
      author_id: null,
      title: 'How to Style a Calm, Editorial Home on a Budget',
      slug: 'style-home-on-budget',
      excerpt: 'Transform your apartment into a warm, intentional sanctuary with smart lighting, textures, and greenery.',
      content: '<h2>Intentional Spaces Without Overspending</h2><p>Great interior design relies far more on light, proportion, and tactile contrast than high-ticket furniture.</p><h3>Layer Warm Ambient Lighting</h3><p>Swap stark overhead bulbs for architectural desk lamps and soft warm LEDs. Directed pools of light create immediate architectural depth.</p>',
      featured_image: 'https://images.unsplash.com/photo-1586023492125-27b2c045efd7?w=1200&h=675&fit=crop',
      author_name: 'Diya Kapoor',
      is_published: true,
      published_at: '2026-11-22T10:00:00.000Z',
      created_at: '2026-11-22T10:00:00.000Z',
      category: blogCategories[1],
    },
    {
      id: 'post-3',
      category_id: 'bcat-3',
      author_id: null,
      title: "The Complete Buyer's Guide to Noise-Cancelling Audio",
      slug: 'ultimate-guide-choosing-headphones',
      excerpt: 'Everything you need to know about ANC drivers, battery endurance, and wireless codecs before upgrading.',
      content: '<h2>Choosing Precision Wireless Audio</h2><p>Whether you commute daily, work in open studios, or unwind with lossless albums, modern wireless headphones balance comfort, silence, and sonic detail.</p><h3>Hybrid Active Noise Cancellation</h3><p>Look for dual-feed microphones that neutralize both low cabin rumble and mid-range chatter without creating ear pressure.</p>',
      featured_image: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=1200&h=675&fit=crop',
      author_name: 'Rohan Verma',
      is_published: true,
      published_at: '2026-11-19T10:00:00.000Z',
      created_at: '2026-11-19T10:00:00.000Z',
      category: blogCategories[2],
    },
    {
      id: 'post-4',
      category_id: 'bcat-4',
      author_id: null,
      title: '5 Daily Skincare Habits That Transform Skin Clarity',
      slug: '5-skincare-mistakes',
      excerpt: 'Stop overloading your routine—learn the five dermatologist-backed principles for radiant, resilient skin.',
      content: '<h2>Less Clutter, Better Results</h2><p>Complex 10-step routines often irritate your moisture barrier rather than healing it. Consistency with targeted actives wins every time.</p><h3>1. Morning Vitamin C Protection</h3><p>Apply a stabilized Vitamin C serum each morning beneath sunscreen to neutralize free radicals and brighten uneven tone.</p>',
      featured_image: 'https://images.unsplash.com/photo-1596462502278-27bfdc403348?w=1200&h=675&fit=crop',
      author_name: 'Nisha Nair',
      is_published: true,
      published_at: '2026-11-15T10:00:00.000Z',
      created_at: '2026-11-15T10:00:00.000Z',
      category: blogCategories[3],
    },
  ];

  const reviews: Review[] = [
    {
      id: 'rev-1',
      product_id: 'p1',
      user_id: null,
      author_name: 'Rahul M.',
      rating: 5,
      comment: 'Heavyweight cotton feels genuinely tailored. Holds its collar crisp all day.',
      created_at: '2026-11-20T10:00:00.000Z',
    },
    {
      id: 'rev-2',
      product_id: 'p1',
      user_id: null,
      author_name: 'Priya S.',
      rating: 4,
      comment: 'Bought as a gift—clean stitching and rich weave. True to size.',
      created_at: '2026-11-18T10:00:00.000Z',
    },
    {
      id: 'rev-3',
      product_id: 'p9',
      user_id: null,
      author_name: 'Amit K.',
      rating: 5,
      comment: 'Noise cancellation rivals headphones twice the price. Battery easily lasts a workweek.',
      created_at: '2026-11-21T10:00:00.000Z',
    },
  ];

  const orders: Order[] = [
    {
      id: 'ord-1',
      order_number: 'CN-48219A',
      user_id: 'cust-1',
      status: 'delivered',
      customer_name: 'Ananya Sharma',
      email: 'ananya.sharma@example.com',
      phone: '+91 98201 44510',
      address: '14 Pali Hill, Bandra West',
      city: 'Mumbai',
      postal_code: '400050',
      payment_method: 'razorpay',
      payment_status: 'paid',
      subtotal: 11898,
      shipping: 0,
      discount: 3600,
      total: 11898,
      created_at: '2026-11-24T10:30:00.000Z',
      items: [
        {
          id: 'oi-1',
          order_id: 'ord-1',
          product_id: 'p9',
          product_name: 'Studio ANC Wireless Headphones',
          quantity: 1,
          price: 9999,
        },
        {
          id: 'oi-2',
          order_id: 'ord-1',
          product_id: 'p1',
          product_name: 'Classic Oxford Shirt',
          quantity: 1,
          price: 1899,
        },
      ],
    },
    {
      id: 'ord-2',
      order_number: 'CN-73905B',
      user_id: 'cust-2',
      status: 'processing',
      customer_name: 'Karthik Rao',
      email: 'karthik.rao@example.com',
      phone: '+91 99002 18340',
      address: '88 Indiranagar 100ft Road',
      city: 'Bengaluru',
      postal_code: '560038',
      payment_method: 'cod',
      payment_status: 'pending',
      subtotal: 5499,
      shipping: 0,
      discount: 1500,
      total: 5499,
      created_at: '2026-11-27T14:15:00.000Z',
      items: [
        {
          id: 'oi-3',
          order_id: 'ord-2',
          product_id: 'p12',
          product_name: 'Tactile Pro Mechanical Keyboard',
          quantity: 1,
          price: 5499,
        },
      ],
    },
  ];

  const contacts: ContactMessage[] = [
    {
      id: 'msg-1',
      name: 'Meera Nair',
      email: 'meera.nair@example.com',
      phone: '+91 98112 77820',
      message: 'Hi team, do you offer gift wrapping on the Botanical Soy Candle Quartet?',
      is_read: false,
      created_at: '2026-11-28T06:40:00.000Z',
    },
  ];

  const subscribers: NewsletterSubscriber[] = [
    { id: 'sub-1', email: 'ananya.sharma@example.com', created_at: '2026-11-22T09:10:00.000Z' },
    { id: 'sub-2', email: 'rohan.verma@example.com', created_at: '2026-11-25T16:45:00.000Z' },
  ];

  const customers: Profile[] = [
    {
      id: 'cust-1',
      email: 'ananya.sharma@example.com',
      full_name: 'Ananya Sharma',
      phone: '+91 98201 44510',
      role: 'customer',
      created_at: '2026-11-20T09:00:00.000Z',
    },
    {
      id: 'cust-2',
      email: 'karthik.rao@example.com',
      full_name: 'Karthik Rao',
      phone: '+91 99002 18340',
      role: 'customer',
      created_at: '2026-11-23T11:30:00.000Z',
    },
  ];

  return {
    categories,
    products,
    blogCategories,
    blogPosts,
    reviews,
    orders,
    contacts,
    subscribers,
    customers,
  };
}

export function getDemoStore(): DemoStore {
  const g = globalThis as unknown as { __cartnovaDemoStore?: DemoStore };
  if (!g.__cartnovaDemoStore) {
    g.__cartnovaDemoStore = buildInitialDemoStore();
  }
  return g.__cartnovaDemoStore;
}

export function nextDemoId(prefix: string): string {
  return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
}
