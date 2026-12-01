-- ============================================
-- CartNova — Seed Data
-- Run AFTER schema.sql in Supabase SQL Editor
-- ============================================

-- 1. Categories (8 Core Categories)
INSERT INTO categories (name, slug, image_url, description, sort_order) VALUES
('Men''s Fashion',         'mens-fashion',         'https://images.unsplash.com/photo-1617137968427-85924c800a22?w=600&h=600&fit=crop', 'Tailored shirts, structured outerwear, and everyday menswear essentials.', 1),
('Women''s Fashion',       'womens-fashion',       'https://images.unsplash.com/photo-1483985988355-763728e1935b?w=600&h=600&fit=crop', 'Refined silhouettes, effortless dresses, and modern wardrobe staples.', 2),
('Electronics',            'electronics',           'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=600&h=600&fit=crop', 'Precision audio, smart wearables, and next-gen desktop gear.', 3),
('Beauty & Personal Care', 'beauty-personal-care', 'https://images.unsplash.com/photo-1596462502278-27bfdc403348?w=600&h=600&fit=crop', 'Clean skincare serums, botanical hair care, and signature fragrances.', 4),
('Home & Living',          'home-living',           'https://images.unsplash.com/photo-1586023492125-27b2c045efd7?w=600&h=600&fit=crop', 'Architectural lighting, tactile textiles, and minimalist ceramics.', 5),
('Shoes & Footwear',       'shoes-footwear',       'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=600&h=600&fit=crop', 'Handcrafted boots, crisp sneakers, and performance runners.', 6),
('Accessories',            'accessories',           'https://images.unsplash.com/photo-1523170335258-f5ed11844a49?w=600&h=600&fit=crop', 'Minimalist timepieces, leather carryalls, and polarized eyewear.', 7),
('Kids Collection',        'kids-collection',       'https://images.unsplash.com/photo-1519238263530-99bdd11df2ea?w=600&h=600&fit=crop', 'Play-ready organic apparel, backpacks, and creative building sets.', 8)
ON CONFLICT (slug) DO NOTHING;

-- 2. Products (32 Curated Products across 8 Categories)
-- Men's Fashion
INSERT INTO products (name, slug, description, price, discount_price, stock, is_featured, is_trending, is_bestseller, category_id) VALUES
('Classic Oxford Shirt', 'classic-oxford-shirt', 'Breathable 100% combed cotton Oxford shirt with a crisp button-down collar. Tailored silhouette designed for effortless desk-to-dinner versatility.', 2499, 1899, 50, true, true, true, (SELECT id FROM categories WHERE slug = 'mens-fashion')),
('Slim Fit Stretch Chinos', 'slim-fit-chinos', 'Tailored stretch cotton twill chinos offering unrestricted mobility and a clean modern taper from knee to ankle.', 1999, 1499, 35, false, false, true, (SELECT id FROM categories WHERE slug = 'mens-fashion')),
('Full-Grain Leather Bomber', 'leather-bomber-jacket', 'Supple full-grain leather bomber jacket featuring quilted satin lining, brushed metal zippers, and ribbed cuffs.', 8999, 6999, 15, true, true, false, (SELECT id FROM categories WHERE slug = 'mens-fashion')),
('Tailored Navy Wool Blazer', 'formal-blazer-navy', 'Two-button structured navy blazer cut from fine Australian wool blend with breathable half-canvas construction.', 5999, 4499, 20, false, false, false, (SELECT id FROM categories WHERE slug = 'mens-fashion')),

-- Women's Fashion
('Botanical Floral Maxi Dress', 'floral-maxi-dress', 'Flowing viscose-georgette maxi dress adorned with a muted botanical print, adjustable waist tie, and subtle side slit.', 3499, 2799, 25, true, true, true, (SELECT id FROM categories WHERE slug = 'womens-fashion')),
('Pure Cashmere Crew Cardigan', 'cashmere-cardigan', 'Featherlight Mongolian cashmere cardigan with horn buttons and fine rib-knit trim for effortless layering.', 4999, 3999, 20, true, false, true, (SELECT id FROM categories WHERE slug = 'womens-fashion')),
('High-Waist Crepe Palazzo', 'high-waist-palazzo-pants', 'Fluid wide-leg trousers tailored from wrinkle-resistant matte crepe with concealed side zip and deep pockets.', 2299, 1799, 30, false, true, false, (SELECT id FROM categories WHERE slug = 'womens-fashion')),
('Chikankari Embroidered Kurti Set', 'embroidered-kurti-set', 'Artisanal hand-embroidered cotton kurti paired with tailored straight trousers and a sheer organza dupatta.', 3999, 2999, 18, false, false, false, (SELECT id FROM categories WHERE slug = 'womens-fashion')),

-- Electronics
('Studio ANC Wireless Headphones', 'wireless-nc-headphones', 'Flagship over-ear wireless headphones with hybrid active noise cancellation, 36-hour battery life, and memory-foam earcups.', 12999, 9999, 40, true, true, true, (SELECT id FROM categories WHERE slug = 'electronics')),
('Pulse AMOLED Fitness Watch', 'smart-fitness-watch', 'Ultra-bright 1.43" AMOLED smartwatch featuring dual-band GPS, 24/7 heart rate & SpO2 tracking, and 10-day battery.', 7999, 5999, 55, true, true, true, (SELECT id FROM categories WHERE slug = 'electronics')),
('Acoustic 360 Bluetooth Speaker', 'portable-bt-speaker', 'IPX7 waterproof portable speaker delivering rich 360-degree acoustics, deep bass radiator, and 14-hour USB-C playback.', 4999, 3499, 60, false, false, true, (SELECT id FROM categories WHERE slug = 'electronics')),
('Tactile Pro Mechanical Keyboard', 'mechanical-gaming-keyboard', 'CNC-machined aluminum 75% wireless mechanical keyboard with hot-swappable tactile switches and double-shot PBT keycaps.', 6999, 5499, 25, false, true, false, (SELECT id FROM categories WHERE slug = 'electronics')),

-- Beauty & Personal Care
('Radiance 15% Vitamin C Serum', 'vitamin-c-serum', 'Stabilized L-ascorbic acid facial serum enriched with ferulic acid and hyaluronic complex for visibly brighter, firmer skin.', 1299, 999, 80, true, true, true, (SELECT id FROM categories WHERE slug = 'beauty-personal-care')),
('Velvet Matte Lip Quartet', 'matte-lipstick-collection', 'Curated set of four weightless, vitamin-E infused matte lipsticks spanning nude rose to deep crimson.', 1999, 1499, 45, false, false, true, (SELECT id FROM categories WHERE slug = 'beauty-personal-care')),
('Botanical Argan Hair Ritual', 'premium-hair-care-kit', 'Complete four-step sulfate-free hair restoration ritual formulated with cold-pressed Moroccan argan oil and vegan keratin.', 2499, 1799, 35, true, false, false, (SELECT id FROM categories WHERE slug = 'beauty-personal-care')),
('Noir Amber Eau de Parfum', 'luxury-perfume-noir', 'Small-batch 100ml extrait de parfum opening with bergamot spice over warm smoked oud, ambergris, and Madagascar vanilla.', 3999, 2999, 20, false, true, false, (SELECT id FROM categories WHERE slug = 'beauty-personal-care')),

-- Home & Living
('Architect LED Task Lamp', 'ergonomic-desk-lamp', 'Matte anodized aluminum desk lamp with stepless dimming, 3 color temperatures, and integrated wireless charging base.', 2999, 2299, 30, true, false, false, (SELECT id FROM categories WHERE slug = 'home-living')),
('Handloom Organic Cotton Throw', 'handwoven-cotton-throw', 'Breathable textured herringbone throw blanket handwoven from unbleached organic cotton with knotted fringe.', 1999, 1499, 25, false, false, true, (SELECT id FROM categories WHERE slug = 'home-living')),
('Matte Stoneware Planter Trio', 'ceramic-planter-set', 'Set of three kiln-fired ceramic planters in chalk, slate, and terracotta finishes complete with natural bamboo drainage trays.', 1799, 1299, 40, false, true, false, (SELECT id FROM categories WHERE slug = 'home-living')),
('Botanical Soy Candle Quartet', 'scented-candle-collection', 'Hand-poured 100% soy wax apothecary candles scented with French lavender, cedarwood, eucalyptus, and sandalwood.', 1499, 1099, 50, true, true, true, (SELECT id FROM categories WHERE slug = 'home-living')),

-- Shoes & Footwear
('Court Classic Canvas Sneakers', 'white-canvas-sneakers', 'Minimalist low-top sneakers in heavyweight organic canvas with vulcanized rubber cupsole and OrthoLite cushioned footbed.', 2999, 2299, 45, true, true, true, (SELECT id FROM categories WHERE slug = 'shoes-footwear')),
('Artisan Suede Chelsea Boots', 'leather-chelsea-boots', 'Hand-lasted water-repellent suede Chelsea boots built on a stitched Goodyear welt sole for decades of wear.', 6999, 5499, 20, true, false, false, (SELECT id FROM categories WHERE slug = 'shoes-footwear')),
('Velocity Knit Running Shoes', 'running-shoes-pro', 'Engineered breathable Flyknit runners with nitrogen-infused midsole foam and high-abrasion carbon rubber outsole.', 4999, 3999, 35, false, true, true, (SELECT id FROM categories WHERE slug = 'shoes-footwear')),
('Sculpted Suede Block Heels', 'womens-block-heels', 'Architectural square-toe block heel sandals wrapped in butter-soft goat suede with memory-padded leather insoles.', 3499, 2799, 25, false, false, false, (SELECT id FROM categories WHERE slug = 'shoes-footwear')),

-- Accessories
('Chrono Minimalist Silver Watch', 'minimalist-watch-silver', '38mm surgical-grade stainless steel dress watch powered by Japanese Miyota movement under scratch-proof sapphire crystal.', 5999, 4499, 30, true, true, true, (SELECT id FROM categories WHERE slug = 'accessories')),
('Structured Pebble Leather Tote', 'leather-tote-bag', 'Everyday structured carryall crafted from full-grain pebbled leather with padded 15-inch laptop sleeve and zip top.', 4499, 3499, 20, true, false, true, (SELECT id FROM categories WHERE slug = 'accessories')),
('Polarized Titanium Aviators', 'aviator-sunglasses', 'Featherweight titanium frame aviators fitted with anti-reflective CR-39 polarized lenses offering 100% UVA/UVB protection.', 2499, 1899, 40, false, true, false, (SELECT id FROM categories WHERE slug = 'accessories')),
('Hand-Rolled Mulberry Silk Scarf', 'silk-scarf-print', '100% 16-momme mulberry silk square scarf finished with hand-rolled edges and heritage archival motif.', 1999, 1499, 35, false, false, false, (SELECT id FROM categories WHERE slug = 'accessories')),

-- Kids Collection
('Organic Dino Graphic Tee Pack', 'dino-print-tshirt-set', 'Trio of ultra-soft GOTS-certified organic cotton jersey tees with water-based prints. Pre-shrunk for everyday play.', 1299, 999, 60, true, false, true, (SELECT id FROM categories WHERE slug = 'kids-collection')),
('All-Weather Kids Rain Boots', 'kids-rain-boots', 'Natural vulcanized rubber rain boots with easy-grab pull handles, fleece lining, and high-grip lugged soles.', 1499, 1099, 40, false, false, false, (SELECT id FROM categories WHERE slug = 'kids-collection')),
('Creative Architect 500pc Blocks', 'building-blocks-500pc', '500-piece interlocking STEM building brick kit with idea booklet and snap-lid storage box. Safe BPA-free ABS.', 2499, 1899, 30, true, true, false, (SELECT id FROM categories WHERE slug = 'kids-collection')),
('Explorer Kids Daypack', 'kids-backpack-animal', 'Ergonomic water-resistant kids school backpack with reflective chest strap, insulated lunch pocket, and wipe-clean lining.', 1799, 1299, 35, false, false, false, (SELECT id FROM categories WHERE slug = 'kids-collection'))
ON CONFLICT (slug) DO NOTHING;

-- 3. Product Images (Curated photography per product + secondary angle)
INSERT INTO product_images (product_id, url, sort_order, is_primary)
SELECT p.id, img.url, 0, true
FROM products p
JOIN (VALUES
  ('classic-oxford-shirt',       'https://images.unsplash.com/photo-1602810318383-e386cc2a3ccf?w=800&h=800&fit=crop'),
  ('slim-fit-chinos',            'https://images.unsplash.com/photo-1473966968600-fa801b869a1a?w=800&h=800&fit=crop'),
  ('leather-bomber-jacket',      'https://images.unsplash.com/photo-1551028719-00167b16eac5?w=800&h=800&fit=crop'),
  ('formal-blazer-navy',         'https://images.unsplash.com/photo-1507679799987-c73779587ccf?w=800&h=800&fit=crop'),
  ('floral-maxi-dress',          'https://images.unsplash.com/photo-1572804013309-59a88b7e92f1?w=800&h=800&fit=crop'),
  ('cashmere-cardigan',          'https://images.unsplash.com/photo-1434389677669-e08b4cac3105?w=800&h=800&fit=crop'),
  ('high-waist-palazzo-pants',   'https://images.unsplash.com/photo-1594633312681-425c7b97ccd1?w=800&h=800&fit=crop'),
  ('embroidered-kurti-set',      'https://images.unsplash.com/photo-1610030469983-98e550d6193c?w=800&h=800&fit=crop'),
  ('wireless-nc-headphones',     'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=800&h=800&fit=crop'),
  ('smart-fitness-watch',        'https://images.unsplash.com/photo-1579586337278-3befd40fd17a?w=800&h=800&fit=crop'),
  ('portable-bt-speaker',        'https://images.unsplash.com/photo-1608043152269-423dbba4e7e1?w=800&h=800&fit=crop'),
  ('mechanical-gaming-keyboard', 'https://images.unsplash.com/photo-1595225476474-87563907a212?w=800&h=800&fit=crop'),
  ('vitamin-c-serum',            'https://images.unsplash.com/photo-1620916566398-39f1143ab7be?w=800&h=800&fit=crop'),
  ('matte-lipstick-collection',  'https://images.unsplash.com/photo-1586495777744-4413f21062fa?w=800&h=800&fit=crop'),
  ('premium-hair-care-kit',      'https://images.unsplash.com/photo-1526947425960-945c6e72858f?w=800&h=800&fit=crop'),
  ('luxury-perfume-noir',        'https://images.unsplash.com/photo-1541643600914-78b084683601?w=800&h=800&fit=crop'),
  ('ergonomic-desk-lamp',        'https://images.unsplash.com/photo-1507473885765-e6ed057f782c?w=800&h=800&fit=crop'),
  ('handwoven-cotton-throw',     'https://images.unsplash.com/photo-1580301762395-21ce84d00bc6?w=800&h=800&fit=crop'),
  ('ceramic-planter-set',        'https://images.unsplash.com/photo-1485955900006-10f4d324d411?w=800&h=800&fit=crop'),
  ('scented-candle-collection',  'https://images.unsplash.com/photo-1602874801007-bd458bb1b8b6?w=800&h=800&fit=crop'),
  ('white-canvas-sneakers',      'https://images.unsplash.com/photo-1549298916-b41d501d3772?w=800&h=800&fit=crop'),
  ('leather-chelsea-boots',      'https://images.unsplash.com/photo-1638247025967-b4e38f787b76?w=800&h=800&fit=crop'),
  ('running-shoes-pro',          'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=800&h=800&fit=crop'),
  ('womens-block-heels',         'https://images.unsplash.com/photo-1543163521-1bf539c55dd2?w=800&h=800&fit=crop'),
  ('minimalist-watch-silver',    'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=800&h=800&fit=crop'),
  ('leather-tote-bag',           'https://images.unsplash.com/photo-1548036328-c9fa89d128fa?w=800&h=800&fit=crop'),
  ('aviator-sunglasses',         'https://images.unsplash.com/photo-1511499767150-a48a237f0083?w=800&h=800&fit=crop'),
  ('silk-scarf-print',           'https://images.unsplash.com/photo-1601924994987-69e26d50dc26?w=800&h=800&fit=crop'),
  ('dino-print-tshirt-set',      'https://images.unsplash.com/photo-1519238263530-99bdd11df2ea?w=800&h=800&fit=crop'),
  ('kids-rain-boots',            'https://images.unsplash.com/photo-1514989940723-e8e51635b782?w=800&h=800&fit=crop'),
  ('building-blocks-500pc',      'https://images.unsplash.com/photo-1587654780291-39c9404d746b?w=800&h=800&fit=crop'),
  ('kids-backpack-animal',       'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=800&h=800&fit=crop')
) AS img(slug, url) ON p.slug = img.slug
WHERE NOT EXISTS (SELECT 1 FROM product_images pi WHERE pi.product_id = p.id);

-- Secondary detail angle images
INSERT INTO product_images (product_id, url, sort_order, is_primary)
SELECT p.id, img.url, 1, false
FROM products p
JOIN (VALUES
  ('classic-oxford-shirt',       'https://images.unsplash.com/photo-1596755094514-f87e34085b2c?w=800&h=800&fit=crop'),
  ('wireless-nc-headphones',     'https://images.unsplash.com/photo-1546435770-a3e426bf472b?w=800&h=800&fit=crop'),
  ('smart-fitness-watch',        'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=800&h=800&fit=crop'),
  ('white-canvas-sneakers',      'https://images.unsplash.com/photo-1525966222134-fcfa99b8ae77?w=800&h=800&fit=crop'),
  ('minimalist-watch-silver',    'https://images.unsplash.com/photo-1524592094714-0f0654e20314?w=800&h=800&fit=crop'),
  ('leather-tote-bag',           'https://images.unsplash.com/photo-1590874103328-eac38a683ce7?w=800&h=800&fit=crop')
) AS img(slug, url) ON p.slug = img.slug
WHERE (SELECT COUNT(*) FROM product_images pi WHERE pi.product_id = p.id) < 2;

-- 4. Blog Categories
INSERT INTO blog_categories (name, slug) VALUES
('Fashion Tips', 'fashion-tips'),
('Lifestyle', 'lifestyle'),
('Tech Reviews', 'tech-reviews'),
('Home Decor', 'home-decor'),
('Beauty', 'beauty')
ON CONFLICT (slug) DO NOTHING;

-- 5. Blog Posts
INSERT INTO blog_posts (title, slug, excerpt, content, featured_image, author_name, is_published, published_at, category_id) VALUES
('10 Must-Have Wardrobe Essentials for Modern Minimalists',
 '10-wardrobe-essentials-2025',
 'Build a versatile capsule wardrobe with timeless pieces designed for effortless daily styling.',
 '<h2>Building Your Capsule Wardrobe</h2><p>A well-curated wardrobe eliminates morning decision fatigue while keeping your look razor-sharp. Instead of chasing fleeting micro-trends, invest in foundational garments built from breathable natural fibers.</p><h3>1. The Crisp Oxford Shirt</h3><p>Nothing bridges smart-casual and tailored workwear like a heavyweight Oxford shirt. Pair it under wool blazers or roll the cuffs with slim chinos.</p><h3>2. Structured Outerwear</h3><p>A clean leather bomber or tailored navy blazer adds immediate depth and structure to even a simple white tee and denim.</p><h3>3. Monochrome Court Sneakers</h3><p>Minimalist leather or organic canvas sneakers ground tailored trousers as effortlessly as weekend chinos.</p><h3>4. Fine Knitwear Layering</h3><p>Lightweight cashmere or merino cardigans extend your wardrobe across all four seasons with zero bulk.</p><p>Explore our Men''s and Women''s Fashion collections to assemble your signature capsule pieces with enduring quality.</p>',
 'https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=1200&h=675&fit=crop',
 'Aarav Mehta', true, NOW() - INTERVAL '2 days',
 (SELECT id FROM blog_categories WHERE slug = 'fashion-tips')),

('How to Style a Calm, Editorial Home on a Budget',
 'style-home-on-budget',
 'Transform your apartment into a warm, intentional sanctuary with smart lighting, textures, and greenery.',
 '<h2>Intentional Spaces Without Overspending</h2><p>Great interior design relies far more on light, proportion, and tactile contrast than high-ticket furniture.</p><h3>Layer Warm Ambient Lighting</h3><p>Swap stark overhead bulbs for architectural desk lamps and soft warm LEDs. Directed pools of light create immediate architectural depth.</p><h3>Mix Organic Textures</h3><p>Combine handwoven cotton throws, matte stoneware ceramics, and warm bamboo trays to soften sleek modern surfaces.</p><h3>Bring Nature Indoors</h3><p>Architectural planters paired with trailing pothos or rubber plants add vitality and purify indoor air effortlessly.</p><p>Discover our Home & Living essentials to elevate every corner of your space.</p>',
 'https://images.unsplash.com/photo-1586023492125-27b2c045efd7?w=1200&h=675&fit=crop',
 'Diya Kapoor', true, NOW() - INTERVAL '5 days',
 (SELECT id FROM blog_categories WHERE slug = 'home-decor')),

('The Complete Buyer''s Guide to Noise-Cancelling Audio',
 'ultimate-guide-choosing-headphones',
 'Everything you need to know about ANC drivers, battery endurance, and wireless codecs before upgrading.',
 '<h2>Choosing Precision Wireless Audio</h2><p>Whether you commute daily, work in open studios, or unwind with lossless albums, modern wireless headphones balance comfort, silence, and sonic detail.</p><h3>Hybrid Active Noise Cancellation</h3><p>Look for dual-feed microphones that neutralize both low cabin rumble and mid-range chatter without creating ear pressure.</p><h3>Battery Endurance & Quick Charge</h3><p>Aim for 30+ hours of ANC playback with USB-C fast charging so a 10-minute top-up keeps you powered for hours.</p><h3>Ergonomics Matter Most</h3><p>Memory-foam ear cushions wrapped in breathable protein leather prevent heat buildup during long workdays.</p>',
 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=1200&h=675&fit=crop',
 'Rohan Verma', true, NOW() - INTERVAL '8 days',
 (SELECT id FROM blog_categories WHERE slug = 'tech-reviews')),

('5 Daily Skincare Habits That Transform Skin Clarity',
 '5-skincare-mistakes',
 'Stop overloading your routine—learn the five dermatologist-backed principles for radiant, resilient skin.',
 '<h2>Less Clutter, Better Results</h2><p>Complex 10-step routines often irritate your moisture barrier rather than healing it. Consistency with targeted actives wins every time.</p><h3>1. Morning Vitamin C Protection</h3><p>Apply a stabilized Vitamin C serum each morning beneath sunscreen to neutralize free radicals and brighten uneven tone.</p><h3>2. Gentle Twice-Weekly Exfoliation</h3><p>Avoid harsh daily scrubs; let mild chemical exfoliants renew texture without stripping natural lipids.</p><h3>3. Never Skip Broad-Spectrum SPF</h3><p>UV rays penetrate clouds and studio windows alike—daily SPF 30+ remains your strongest anti-aging step.</p>',
 'https://images.unsplash.com/photo-1596462502278-27bfdc403348?w=1200&h=675&fit=crop',
 'Nisha Nair', true, NOW() - INTERVAL '12 days',
 (SELECT id FROM blog_categories WHERE slug = 'beauty'))
ON CONFLICT (slug) DO NOTHING;

-- 6. Sample Product Reviews
INSERT INTO reviews (product_id, author_name, rating, comment)
SELECT p.id, r.author_name, r.rating, r.comment
FROM products p
JOIN (VALUES
  ('classic-oxford-shirt',   'Rahul M.',  5, 'Heavyweight cotton feels genuinely tailored. Holds its collar crisp all day.'),
  ('classic-oxford-shirt',   'Priya S.',  4, 'Bought as a gift—clean stitching and rich weave. True to size.'),
  ('wireless-nc-headphones', 'Amit K.',   5, 'Noise cancellation rivals headphones twice the price. Battery easily lasts a workweek.'),
  ('wireless-nc-headphones', 'Sneha R.',  5, 'Zero clamping fatigue even on 5-hour flights. Crisp vocals and balanced bass.'),
  ('floral-maxi-dress',      'Anjali P.', 5, 'Flowy drape and vibrant colors without feeling sheer. My favorite summer dress.'),
  ('vitamin-c-serum',        'Meera T.',  5, 'Absorbs cleanly without stickiness. Noticed brighter tone within two weeks.'),
  ('white-canvas-sneakers',  'Arjun D.',  4, 'Clean minimalist silhouette that pairs effortlessly with chinos and denim.'),
  ('minimalist-watch-silver','Vikram S.', 5, 'Sapphire crystal and slim 38mm profile make this punch far above its price tag.')
) AS r(slug, author_name, rating, comment) ON p.slug = r.slug
WHERE NOT EXISTS (SELECT 1 FROM reviews rv WHERE rv.product_id = p.id);
