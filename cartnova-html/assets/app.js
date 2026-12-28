// CartNova Static HTML Edition — Shared Cart, Store, Layout & Helper Engine
(function () {
  const STORAGE_KEY = "cartnova-html-cart-v1";
  const STORE_KEY = "cartnova-html-store-v1";
  const DATA = window.CARTNOVA_DATA;
  const SEED_DATA = JSON.parse(
    JSON.stringify({
      categories: DATA.categories || [],
      products: (DATA.products || []).map((p) => ({ active: true, ...p })),
      blogPosts: DATA.blogPosts || [],
      reviews: DATA.reviews || {},
    })
  );

  const FACEBOOK_ICON =
    '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z"/></svg>';
  const INSTAGRAM_ICON =
    '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect width="20" height="20" x="2" y="2" rx="5" ry="5"/><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/><line x1="17.5" x2="17.51" y1="6.5" y2="6.5"/></svg>';
  const WHATSAPP_ICON =
    '<svg viewBox="0 0 24 24" width="15" height="15" fill="currentColor" aria-hidden="true"><path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91C21.95 6.45 17.5 2 12.04 2zm5.78 14.01c-.24.68-1.41 1.3-1.95 1.38-.5.07-1.13.1-1.82-.12-.42-.13-.96-.31-1.65-.61-2.9-1.25-4.79-4.18-4.93-4.38-.14-.19-1.18-1.57-1.18-2.99 0-1.42.74-2.12 1.01-2.41.26-.29.58-.36.77-.36.19 0 .39 0 .56.01.18.01.42-.07.66.5.24.58.83 2.02.9 2.17.07.15.12.32.02.51-.1.19-.15.31-.29.48-.15.17-.31.38-.44.51-.14.15-.3.31-.13.6.17.29.75 1.24 1.61 2.01 1.11.99 2.04 1.29 2.33 1.44.29.14.46.12.63-.07.17-.19.72-.84.91-1.13.19-.29.39-.24.65-.14.26.1 1.68.79 1.97.94.29.14.48.22.55.34.07.12.07.69-.17 1.37z"/></svg>';
  const GOOGLE_BUSINESS_ICON =
    '<svg viewBox="0 0 24 24" width="15" height="15" fill="currentColor" aria-hidden="true"><path d="M21.8 10.23H12v3.94h5.61c-.48 2.48-2.66 3.94-5.61 3.94a6.11 6.11 0 1 1 0-12.22c1.49 0 2.86.54 3.93 1.43l2.9-2.9A10.17 10.17 0 0 0 12 1.83a10.17 10.17 0 1 0 0 20.34c5.87 0 9.75-4.13 9.75-9.95 0-.67-.07-1.33-.15-1.99z"/></svg>';

  function escapeHtml(value) {
    return String(value ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function slugify(text) {
    return String(text || "")
      .toLowerCase()
      .trim()
      .replace(/[^\w\s-]/g, "")
      .replace(/[\s_-]+/g, "-")
      .replace(/^-+|-+$/g, "");
  }

  function defaultOrders() {
    return [
      {
        id: "ord-1",
        order_number: "CN-48219A",
        customer_name: "Ananya Sharma",
        email: "ananya.sharma@example.com",
        phone: "+91 98201 44510",
        address: "14 Pali Hill, Bandra West",
        city: "Mumbai",
        postal_code: "400050",
        payment_method: "razorpay",
        payment_status: "paid",
        status: "delivered",
        subtotal: 11898,
        shipping: 0,
        discount: 3600,
        total: 11898,
        created_at: "2026-11-24T10:30:00.000Z",
        items: [
          { id: "p9", name: "Studio ANC Wireless Headphones", qty: 1, price: 9999 },
          { id: "p1", name: "Classic Oxford Shirt", qty: 1, price: 1899 },
        ],
      },
      {
        id: "ord-2",
        order_number: "CN-73905B",
        customer_name: "Karthik Rao",
        email: "karthik.rao@example.com",
        phone: "+91 99002 18340",
        address: "88 Indiranagar 100ft Road",
        city: "Bengaluru",
        postal_code: "560038",
        payment_method: "cod",
        payment_status: "pending",
        status: "processing",
        subtotal: 5499,
        shipping: 0,
        discount: 1500,
        total: 5499,
        created_at: "2026-11-27T14:15:00.000Z",
        items: [{ id: "p12", name: "Tactile Pro Mechanical Keyboard", qty: 1, price: 5499 }],
      },
    ];
  }

  function defaultContacts() {
    return [
      {
        id: "msg-1",
        name: "Meera Nair",
        email: "meera.nair@example.com",
        phone: "+91 98112 77820",
        message: "Hi team, do you offer gift wrapping on the Botanical Soy Candle Quartet?",
        is_read: false,
        created_at: "2026-11-28T06:40:00.000Z",
      },
    ];
  }

  function defaultSubscribers() {
    return [
      { id: "sub-1", email: "ananya.sharma@example.com", created_at: "2026-11-22T09:10:00.000Z" },
      { id: "sub-2", email: "rohan.verma@example.com", created_at: "2026-11-25T16:45:00.000Z" },
    ];
  }

  function buildInitialStore() {
    return {
      categories: JSON.parse(JSON.stringify(SEED_DATA.categories)),
      products: JSON.parse(JSON.stringify(SEED_DATA.products)),
      blogPosts: JSON.parse(JSON.stringify(SEED_DATA.blogPosts)),
      reviews: JSON.parse(JSON.stringify(SEED_DATA.reviews)),
      orders: defaultOrders(),
      contacts: defaultContacts(),
      subscribers: defaultSubscribers(),
    };
  }

  function loadStore() {
    try {
      const raw = localStorage.getItem(STORE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.products) && Array.isArray(parsed.categories)) {
          return {
            categories: parsed.categories,
            products: parsed.products.map((p) => ({ active: true, ...p })),
            blogPosts: Array.isArray(parsed.blogPosts) ? parsed.blogPosts : SEED_DATA.blogPosts,
            reviews: parsed.reviews && typeof parsed.reviews === "object" ? parsed.reviews : SEED_DATA.reviews,
            orders: Array.isArray(parsed.orders) ? parsed.orders : defaultOrders(),
            contacts: Array.isArray(parsed.contacts) ? parsed.contacts : defaultContacts(),
            subscribers: Array.isArray(parsed.subscribers) ? parsed.subscribers : defaultSubscribers(),
          };
        }
      }
    } catch {}
    const initial = buildInitialStore();
    saveStore(initial);
    return initial;
  }

  function syncDataFromStore(store) {
    DATA.categories = store.categories;
    DATA.products = store.products.filter((p) => p.active !== false);
    DATA.blogPosts = store.blogPosts;
    DATA.reviews = store.reviews;
  }

  function saveStore(store) {
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify(store));
    } catch {}
    syncDataFromStore(store);
  }

  const initialStore = loadStore();
  syncDataFromStore(initialStore);

  const Store = {
    getAll() {
      return loadStore();
    },
    saveAll(store) {
      saveStore(store);
    },
    reset() {
      const fresh = buildInitialStore();
      saveStore(fresh);
      return fresh;
    },
    createOrder(payload) {
      const store = loadStore();
      const summary = getCartSummary();
      if (!summary.detailed.length) return null;

      for (const line of summary.detailed) {
        if (!Number.isFinite(line.qty) || line.qty <= 0) {
          return { error: `Invalid quantity for ${line.product.name}.` };
        }
        const prod = store.products.find((p) => p.id === line.product.id);
        if (!prod || prod.stock < line.qty) {
          return { error: `Insufficient stock for ${line.product.name}.` };
        }
      }

      const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
      let code = "CN-";
      for (let i = 0; i < 6; i++) code += chars.charAt(Math.floor(Math.random() * chars.length));

      const order = {
        id: "ord-" + Date.now(),
        order_number: code,
        customer_name: payload.customer_name,
        email: payload.email,
        phone: payload.phone,
        address: payload.address,
        city: payload.city,
        postal_code: payload.postal_code,
        payment_method: payload.payment_method === "razorpay" ? "razorpay" : "cod",
        payment_status: "pending",
        status: payload.payment_method === "cod" ? "confirmed" : "pending",
        subtotal: summary.subtotal,
        shipping: summary.shipping,
        discount: summary.discount,
        total: summary.total,
        created_at: new Date().toISOString(),
        items: summary.detailed.map((d) => ({
          id: d.product.id,
          name: d.product.name,
          qty: d.qty,
          price: d.unit,
        })),
      };

      for (const line of summary.detailed) {
        const prod = store.products.find((p) => p.id === line.product.id);
        if (prod) prod.stock = Math.max(0, Number(prod.stock) - line.qty);
      }

      store.orders.unshift(order);
      saveStore(store);
      clearCart();
      return { order };
    },
    addContact(payload) {
      const store = loadStore();
      const entry = {
        id: "msg-" + Date.now(),
        name: payload.name,
        email: payload.email,
        phone: payload.phone || "",
        message: payload.message,
        is_read: false,
        created_at: new Date().toISOString(),
      };
      store.contacts.unshift(entry);
      saveStore(store);
      return entry;
    },
    addSubscriber(email) {
      const clean = String(email || "").trim().toLowerCase();
      if (!clean) return null;
      const store = loadStore();
      const exists = store.subscribers.find((s) => s.email.toLowerCase() === clean);
      if (exists) return exists;
      const sub = { id: "sub-" + Date.now(), email: clean, created_at: new Date().toISOString() };
      store.subscribers.unshift(sub);
      saveStore(store);
      return sub;
    },
  };

  function getCart() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  function saveCart(items) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {}
    updateCartBadge();
  }

  function effectivePrice(product) {
    if (product.discount_price && product.discount_price > 0 && product.discount_price < product.price) {
      return product.discount_price;
    }
    return product.price;
  }

  function discountPercent(price, discountPrice) {
    if (!discountPrice || discountPrice <= 0 || discountPrice >= price) return 0;
    return Math.round(((price - discountPrice) / price) * 100);
  }

  function formatINR(amount) {
    return "₹" + Number(amount || 0).toLocaleString("en-IN");
  }

  function showToast(message, type = "success") {
    let container = document.getElementById("toast-container");
    if (!container) {
      container = document.createElement("div");
      container.id = "toast-container";
      container.className = "toast-container";
      document.body.appendChild(container);
    }
    const toast = document.createElement("div");
    toast.className = "toast" + (type === "error" ? " error" : "");
    toast.textContent = message;
    container.appendChild(toast);
    setTimeout(() => toast.remove(), 3000);
  }

  function toGa4Item(product, qty = 1) {
    return {
      item_id: String(product.id || "").toUpperCase(),
      item_name: product.name,
      item_category: categoryName(product.category),
      price: Number(effectivePrice(product)),
      quantity: Math.max(1, Math.floor(Number(qty) || 1)),
    };
  }

  function pushEcommerceEvent(eventName, items, value) {
    if (typeof window === "undefined") return;
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push({ ecommerce: null });
    window.dataLayer.push({
      event: eventName,
      ecommerce: {
        currency: "INR",
        value: Number(value || 0),
        items: items,
      },
    });
  }

  function addToCart(productId, qty = 1) {
    const cleanQty = Math.floor(Number(qty));
    if (!Number.isFinite(cleanQty) || cleanQty <= 0) return;
    const product = DATA.products.find((p) => p.id === productId);
    if (!product) return;
    if (product.stock <= 0) {
      showToast(`${product.name} is currently out of stock.`, "error");
      return;
    }
    const cart = getCart();
    const existing = cart.find((item) => item.id === productId);
    if (existing) {
      existing.qty = Math.min(product.stock, existing.qty + cleanQty);
    } else {
      cart.push({ id: product.id, qty: Math.min(product.stock, cleanQty) });
    }
    saveCart(cart);
    const addedUnit = effectivePrice(product);
    pushEcommerceEvent("add_to_cart", [toGa4Item(product, cleanQty)], addedUnit * cleanQty);
    showToast(`${product.name} added to cart`);
  }

  function updateQty(productId, qty) {
    const cleanQty = Math.floor(Number(qty));
    let cart = getCart();
    if (!Number.isFinite(cleanQty) || cleanQty <= 0) {
      cart = cart.filter((item) => item.id !== productId);
    } else {
      const product = DATA.products.find((p) => p.id === productId);
      const max = product ? product.stock : 99;
      cart = cart.map((item) =>
        item.id === productId ? { ...item, qty: Math.min(max, cleanQty) } : item
      );
    }
    saveCart(cart);
  }

  function removeFromCart(productId) {
    const cart = getCart().filter((item) => item.id !== productId);
    saveCart(cart);
    showToast("Item removed from cart");
  }

  function clearCart() {
    saveCart([]);
  }

  function getCartSummary() {
    const cart = getCart();
    let itemCount = 0;
    let originalSubtotal = 0;
    let subtotal = 0;
    const detailed = [];

    for (const entry of cart) {
      const product = DATA.products.find((p) => p.id === entry.id);
      const cleanQty = Math.floor(Number(entry.qty));
      if (!product || !Number.isFinite(cleanQty) || cleanQty <= 0) continue;
      const unit = effectivePrice(product);
      itemCount += cleanQty;
      originalSubtotal += product.price * cleanQty;
      subtotal += unit * cleanQty;
      detailed.push({ product, qty: cleanQty, unit, lineTotal: unit * cleanQty });
    }

    const discount = Math.max(0, originalSubtotal - subtotal);
    const shipping = subtotal === 0 ? 0 : subtotal >= 999 ? 0 : 99;
    const total = subtotal + shipping;
    return { itemCount, originalSubtotal, subtotal, discount, shipping, total, detailed };
  }

  function updateCartBadge() {
    const { itemCount } = getCartSummary();
    document.querySelectorAll("[data-cart-count]").forEach((el) => {
      el.textContent = String(itemCount);
    });
  }

  const BASE =
    typeof window !== "undefined" && typeof window.CARTNOVA_BASE === "string"
      ? window.CARTNOVA_BASE
      : "";

  const SEEDED_CATEGORY_SLUGS = new Set((SEED_DATA.categories || []).map((c) => c.slug));
  const SEEDED_PRODUCT_SLUGS = new Set((SEED_DATA.products || []).map((p) => p.slug));
  const SEEDED_BLOG_SLUGS = new Set((SEED_DATA.blogPosts || []).map((b) => b.slug));

  function categoryHref(slug) {
    if (SEEDED_CATEGORY_SLUGS.has(slug)) {
      return `/categories/${encodeURIComponent(slug)}/`;
    }
    return `/shop.html?category=${encodeURIComponent(slug)}`;
  }

  function productHref(slug) {
    if (SEEDED_PRODUCT_SLUGS.has(slug)) {
      return `/products/${encodeURIComponent(slug)}/`;
    }
    return `/product.html?slug=${encodeURIComponent(slug)}`;
  }

  function blogHref(slug) {
    if (SEEDED_BLOG_SLUGS.has(slug)) {
      return `/blog/${encodeURIComponent(slug)}/`;
    }
    return `/blog-post.html?slug=${encodeURIComponent(slug)}`;
  }

  function categoryName(slug) {
    const cat = DATA.categories.find((c) => c.slug === slug);
    return cat ? cat.name : slug;
  }

  function renderProductCard(product) {
    const pct = discountPercent(product.price, product.discount_price);
    const price = effectivePrice(product);
    const img = (product.images && product.images[0]) || "";
    const outOfStock = Number(product.stock) <= 0;
    const safeName = escapeHtml(product.name);
    const safeCat = escapeHtml(categoryName(product.category));
    const pUrl = productHref(product.slug);
    const cUrl = categoryHref(product.category);
    const altText = `${safeName} — ${safeCat} at CartNova Store`;
    return `
      <article class="product-card">
        <a href="${pUrl}" class="product-thumb">
          <img src="${escapeHtml(img)}" alt="${altText}" width="400" height="400" loading="lazy" decoding="async" />
          ${pct > 0 ? `<span class="badge-discount">-${pct}%</span>` : ""}
          ${outOfStock ? `<span class="badge-soldout">Sold Out</span>` : ""}
        </a>
        <div class="product-body">
          <a href="${cUrl}" class="product-cat">${safeCat}</a>
          <a href="${pUrl}" class="product-title">${safeName}</a>
          <div class="product-footer">
            <div class="price-row">
              <span class="price-current">${formatINR(price)}</span>
              ${pct > 0 ? `<span class="price-old">${formatINR(product.price)}</span>` : ""}
            </div>
            <button type="button" class="btn btn-primary btn-sm" style="width:100%" ${outOfStock ? "disabled" : `onclick="CartNova.addToCart('${escapeHtml(product.id)}', 1)"`}>
              ${outOfStock ? "Out of Stock" : "Add to Cart"}
            </button>
          </div>
        </div>
      </article>
    `;
  }

  function renderLayout(activePage) {
    const headerHost = document.getElementById("site-header");
    if (headerHost) {
      const catMenu = DATA.categories
        .map((c) => `<a href="${categoryHref(c.slug)}"><span>${escapeHtml(c.name)}</span><span>→</span></a>`)
        .join("");

      headerHost.innerHTML = `
        <a href="#main-content" class="skip-link">Skip to main content</a>
        <div class="demo-banner" role="note">
          <strong>Educational Demo Store:</strong> Orders and payments are not active. You can <a href="mailto:shubhammarketing20@gmail.com" style="text-decoration:underline;font-weight:600;">contact us by email</a>.
        </div>
        <header class="site-header">
          <div class="container nav-row">
            <div class="brand-inline-group">
              <button type="button" class="mobile-toggle" aria-label="Toggle Menu" id="mobile-menu-btn">☰</button>
              <a href="/" class="brand">
                <img src="${BASE}assets/logo-icon.png" alt="CartNova Logo" class="brand-logo" width="44" height="44" decoding="async" />
                <span class="brand-wordmark"><span class="brand-cart">CART</span><span class="brand-nova">NOVA</span></span>
              </a>
            </div>
            <nav class="nav-links" aria-label="Main navigation">
              <a href="/" class="nav-link ${activePage === "home" ? "active" : ""}">Home</a>
              <a href="/shop.html" class="nav-link ${activePage === "shop" ? "active" : ""}">Shop</a>
              <div class="nav-dropdown" id="cat-dropdown">
                <button type="button" class="nav-link nav-dropdown-toggle" id="cat-dropdown-btn" aria-expanded="false" aria-haspopup="true" aria-controls="cat-dropdown-menu">Categories ▾</button>
                <div class="nav-dropdown-menu" id="cat-dropdown-menu" role="menu">${catMenu}</div>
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
      `;

      const menuBtn = document.getElementById("mobile-menu-btn");
      const drawer = document.getElementById("mobile-drawer");
      if (menuBtn && drawer) {
        menuBtn.addEventListener("click", () => drawer.classList.toggle("open"));
      }

      const catDropdown = document.getElementById("cat-dropdown");
      const catBtn = document.getElementById("cat-dropdown-btn");
      const catMenuEl = document.getElementById("cat-dropdown-menu");
      if (catDropdown && catBtn && catMenuEl) {
        let closeTimer = null;
        const setDropdownOpen = (isOpen) => {
          if (closeTimer) {
            clearTimeout(closeTimer);
            closeTimer = null;
          }
          catDropdown.classList.toggle("open", isOpen);
          catBtn.setAttribute("aria-expanded", String(isOpen));
        };
        const scheduleClose = () => {
          if (closeTimer) clearTimeout(closeTimer);
          closeTimer = setTimeout(() => setDropdownOpen(false), 220);
        };

        catDropdown.addEventListener("mouseenter", () => setDropdownOpen(true));
        catDropdown.addEventListener("mouseleave", scheduleClose);

        catBtn.addEventListener("click", (e) => {
          e.preventDefault();
          const willOpen = !catDropdown.classList.contains("open");
          setDropdownOpen(willOpen);
        });

        catBtn.addEventListener("keydown", (e) => {
          if (e.key === "ArrowDown") {
            e.preventDefault();
            setDropdownOpen(true);
            const firstLink = catMenuEl.querySelector("a");
            if (firstLink) firstLink.focus();
          } else if (e.key === "Escape") {
            setDropdownOpen(false);
          }
        });

        catMenuEl.addEventListener("keydown", (e) => {
          const items = Array.from(catMenuEl.querySelectorAll("a"));
          const idx = items.indexOf(document.activeElement);
          if (e.key === "Escape") {
            e.preventDefault();
            setDropdownOpen(false);
            catBtn.focus();
          } else if (e.key === "ArrowDown") {
            e.preventDefault();
            const next = items[(idx + 1) % items.length];
            if (next) next.focus();
          } else if (e.key === "ArrowUp") {
            e.preventDefault();
            const prev = items[(idx - 1 + items.length) % items.length];
            if (prev) prev.focus();
          }
        });

        document.addEventListener("click", (e) => {
          if (!catDropdown.contains(e.target)) {
            setDropdownOpen(false);
          }
        });
      }

      const bindSearch = (formId, inputId) => {
        const f = document.getElementById(formId);
        const inp = document.getElementById(inputId);
        if (f && inp) {
          f.addEventListener("submit", (e) => {
            e.preventDefault();
            const q = inp.value.trim();
            window.location.href = q ? `/shop.html?search=${encodeURIComponent(q)}` : "/shop.html";
          });
        }
      };
      bindSearch("nav-search-form", "nav-search-input");
      bindSearch("mobile-search-form", "mobile-search-input");
    }

    const footerHost = document.getElementById("site-footer");
    if (footerHost) {
      const catLinks = DATA.categories
        .map((c) => `<li><a href="${categoryHref(c.slug)}">${escapeHtml(c.name)}</a></li>`)
        .join("");

      footerHost.innerHTML = `
        <footer class="site-footer">
          <div class="container">
            <div class="footer-grid">
              <div>
                <a href="/" class="brand brand-footer">
                  <img src="${BASE}assets/logo-icon.png" alt="CartNova Logo" class="brand-logo brand-logo-lg" width="52" height="52" decoding="async" />
                  <span class="brand-wordmark"><span class="brand-cart">CART</span><span class="brand-nova">NOVA</span></span>
                </a>
                <p class="footer-tagline">${DATA.brand.tagline}</p>
                <p class="footer-blurb">Curated fashion, technology, home architecture, and lifestyle essentials crafted for modern living.</p>
                <div class="social-row">
                  <a href="${DATA.brand.facebook}" target="_blank" rel="noopener noreferrer" aria-label="Follow CartNova on Facebook" class="social-btn">${FACEBOOK_ICON}<span>Facebook</span></a>
                  <a href="${DATA.brand.instagram}" target="_blank" rel="noopener noreferrer" aria-label="Follow CartNova on Instagram" class="social-btn">${INSTAGRAM_ICON}<span>Instagram</span></a>
                  <a href="${DATA.brand.whatsapp}" target="_blank" rel="noopener noreferrer" aria-label="Chat with CartNova on WhatsApp" class="social-btn whatsapp-hover">${WHATSAPP_ICON}<span>WhatsApp</span></a>
                  <a href="${DATA.brand.googleBusiness}" target="_blank" rel="noopener noreferrer" aria-label="View CartNova Google Business Profile" class="social-btn">${GOOGLE_BUSINESS_ICON}<span>Google Business</span></a>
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
                  <li><address class="footer-address">${DATA.brand.address}, India</address></li>
                  <li><a href="tel:${DATA.brand.phone.replace(/\s+/g, "")}">${DATA.brand.phone}</a></li>
                  <li><a href="mailto:${DATA.brand.email}">${DATA.brand.email}</a></li>
                  <li>${DATA.brand.hours}</li>
                </ul>
              </div>
            </div>
            <div class="footer-bottom">
              <span>© 2026 CartNova. All rights reserved.</span>
              <span>Educational Demo Store • No Real Payments</span>
            </div>
          </div>
        </footer>
      `;
    }

    if (activePage !== "admin" && document.body && !document.getElementById("whatsapp-float")) {
      const waBtn = document.createElement("a");
      waBtn.id = "whatsapp-float";
      waBtn.href = DATA.brand.whatsapp;
      waBtn.target = "_blank";
      waBtn.rel = "noopener noreferrer";
      waBtn.className = "whatsapp-float";
      waBtn.setAttribute("aria-label", `Chat on WhatsApp (${DATA.brand.phone})`);
      waBtn.setAttribute("title", `Chat on WhatsApp (${DATA.brand.phone})`);
      waBtn.innerHTML = WHATSAPP_ICON;
      document.body.appendChild(waBtn);
    }

    updateCartBadge();
  }

  window.CartNova = {
    BASE,
    DATA,
    Store,
    escapeHtml,
    slugify,
    categoryHref,
    productHref,
    blogHref,
    getCart,
    addToCart,
    updateQty,
    removeFromCart,
    clearCart,
    getCartSummary,
    effectivePrice,
    discountPercent,
    formatINR,
    toGa4Item,
    pushEcommerceEvent,
    categoryName,
    renderProductCard,
    renderLayout,
    showToast
  };
})();
