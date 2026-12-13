// CartNova Owner Admin Panel — Client-side browser-only demo backed by localStorage & sessionStorage.
// Do NOT place plaintext email addresses, passwords, or server secrets in this file.
(function () {
  "use strict";

  // Owner credential verifier (PBKDF2-SHA256, 32-byte output).
  // Generate these values outside the repository using make-admin-hash.js and paste them here:
  const OWNER_AUTH = {
    salt: "25c98413fed7f262ad52bc96a0a8ec20",
    iterations: 310000,
    hash: "dcbefb02c63fda0d3507bb66b459757b177c09efe978450bbbfbd2e2a3965c89",
  };
  const CREDENTIAL_SEPARATOR = "\u0000";
  const MIN_PBKDF2_ITERATIONS = 310000;

  const STORE_KEY = "cartnova-html-store-v1";
  const SESSION_KEY = "cartnova-owner-admin-session-v1";
  const AUTH_LIMIT_KEY = "cartnova-admin-auth-limit-v1";
  const MAX_FAILED_ATTEMPTS = 5;
  const LOCKOUT_DURATION_MS = 5 * 60 * 1000; // 5 minutes
  const IDLE_TIMEOUT_MS = 15 * 60 * 1000; // 15 minutes

  const ORDER_STATUSES = ["pending", "confirmed", "processing", "shipped", "delivered", "cancelled"];
  const PAYMENT_STATUSES = ["pending", "paid", "failed"];

  const esc = (v) => (window.CartNova ? window.CartNova.escapeHtml(v) : String(v ?? ""));
  const slugify = (v) =>
    window.CartNova
      ? window.CartNova.slugify(v)
      : String(v || "")
        .toLowerCase()
        .trim()
        .replace(/[^\w\s-]/g, "")
        .replace(/[\s_-]+/g, "-")
        .replace(/^-+|-+$/g, "");

  function toast(message, type) {
    if (window.CartNova && typeof window.CartNova.showToast === "function") {
      window.CartNova.showToast(message, type === "error" ? "error" : "success");
    }
  }

  function isValidHttpsUrl(url) {
    const trimmed = String(url || "").trim();
    if (!trimmed) return false;
    try {
      const parsed = new URL(trimmed);
      return parsed.protocol === "https:";
    } catch {
      return false;
    }
  }

  // --- Web Crypto PBKDF2 Verification & Client-Side Attempt Limiting ---
  function hexToBytes(hex) {
    if (typeof hex !== "string" || !/^[0-9a-f]+$/i.test(hex) || hex.length % 2 !== 0) {
      return null;
    }
    const bytes = new Uint8Array(hex.length / 2);
    for (let i = 0; i < bytes.length; i++) {
      bytes[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
    }
    return bytes;
  }

  function constantTimeEqual(aBytes, bBytes) {
    if (!(aBytes instanceof Uint8Array) || !(bBytes instanceof Uint8Array)) {
      return false;
    }
    const maxLen = Math.max(aBytes.length, bBytes.length);
    let diff = aBytes.length ^ bBytes.length;
    for (let i = 0; i < maxLen; i++) {
      const av = i < aBytes.length ? aBytes[i] : 0;
      const bv = i < bBytes.length ? bBytes[i] : 0;
      diff |= av ^ bv;
    }
    return diff === 0;
  }

  function isOwnerAuthConfigured() {
    const saltBytes = hexToBytes(OWNER_AUTH.salt);
    const hashBytes = hexToBytes(OWNER_AUTH.hash);
    const iters = Number(OWNER_AUTH.iterations);
    return (
      Boolean(saltBytes && saltBytes.length === 16) &&
      Boolean(hashBytes && hashBytes.length === 32) &&
      Number.isFinite(iters) &&
      iters >= MIN_PBKDF2_ITERATIONS
    );
  }

  async function verifyOwnerCredentials(email, password) {
    if (!isOwnerAuthConfigured()) return false;
    if (!window.crypto || !window.crypto.subtle) {
      throw new Error("Web Crypto API is unavailable in this browser context.");
    }
    const normalizedEmail = String(email || "").trim().toLowerCase();
    const rawPassword = String(password || "");
    if (!normalizedEmail || !rawPassword) return false;

    const saltBytes = hexToBytes(OWNER_AUTH.salt);
    const expectedHashBytes = hexToBytes(OWNER_AUTH.hash);
    const iterations = Number(OWNER_AUTH.iterations);
    const payloadBytes = new TextEncoder().encode(`${normalizedEmail}${CREDENTIAL_SEPARATOR}${rawPassword}`);

    const keyMaterial = await window.crypto.subtle.importKey(
      "raw",
      payloadBytes,
      "PBKDF2",
      false,
      ["deriveBits"]
    );
    const derivedBits = await window.crypto.subtle.deriveBits(
      {
        name: "PBKDF2",
        salt: saltBytes,
        iterations,
        hash: "SHA-256",
      },
      keyMaterial,
      256
    );
    return constantTimeEqual(new Uint8Array(derivedBits), expectedHashBytes);
  }

  // Client-side rate limit backed by localStorage/sessionStorage.
  // NOTE: Client-side attempt limiting is bypassable (clearing browser storage
  // or invoking Web Crypto directly); it only slows casual guessing in the UI.
  function readAuthLimit() {
    const stores = [];
    try { stores.push(window.localStorage); } catch { }
    try { stores.push(window.sessionStorage); } catch { }
    for (const store of stores) {
      try {
        const raw = store.getItem(AUTH_LIMIT_KEY);
        if (!raw) continue;
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed.count === "number") {
          return {
            count: parsed.count,
            lockedUntil: typeof parsed.lockedUntil === "number" ? parsed.lockedUntil : 0,
          };
        }
      } catch { }
    }
    return { count: 0, lockedUntil: 0 };
  }

  function writeAuthLimit(state) {
    const serialized = JSON.stringify(state);
    try { localStorage.setItem(AUTH_LIMIT_KEY, serialized); } catch { }
    try { sessionStorage.setItem(AUTH_LIMIT_KEY, serialized); } catch { }
  }

  function clearAuthLimit() {
    try { localStorage.removeItem(AUTH_LIMIT_KEY); } catch { }
    try { sessionStorage.removeItem(AUTH_LIMIT_KEY); } catch { }
  }

  function getLockoutRemainingMs() {
    const state = readAuthLimit();
    if (!state.lockedUntil) return 0;
    const remaining = state.lockedUntil - Date.now();
    if (remaining <= 0) {
      clearAuthLimit();
      return 0;
    }
    return remaining;
  }

  function formatDuration(ms) {
    const totalSec = Math.max(1, Math.ceil(ms / 1000));
    const mins = Math.floor(totalSec / 60);
    const secs = totalSec % 60;
    return mins > 0 ? `${mins}m ${secs}s` : `${secs}s`;
  }

  // --- Safe Storage Wrappers ---
  function readSession() {
    try {
      const raw = sessionStorage.getItem(SESSION_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!parsed || parsed.loggedIn !== true || typeof parsed.lastActivity !== "number") {
        return null;
      }
      return parsed;
    } catch {
      return null;
    }
  }

  function writeSession(sessionObj) {
    try {
      sessionStorage.setItem(SESSION_KEY, JSON.stringify(sessionObj));
      return true;
    } catch {
      toast("Unable to save admin session in sessionStorage.", "error");
      return false;
    }
  }

  function clearSession() {
    try {
      sessionStorage.removeItem(SESSION_KEY);
      return true;
    } catch {
      toast("Unable to clear admin session.", "error");
      return false;
    }
  }

  function readStore() {
    try {
      const raw = localStorage.getItem(STORE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.products) && Array.isArray(parsed.categories)) {
          return parsed;
        }
      }
      if (window.CartNova && window.CartNova.Store) {
        return window.CartNova.Store.getAll();
      }
      return null;
    } catch {
      toast("Unable to read CartNova data from localStorage.", "error");
      return null;
    }
  }

  function writeStore(nextStore) {
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify(nextStore));
      if (window.CartNova && window.CartNova.Store && typeof window.CartNova.Store.saveAll === "function") {
        window.CartNova.Store.saveAll(nextStore);
      }
      return true;
    } catch {
      toast("Unable to save changes to localStorage (storage may be full or blocked).", "error");
      return false;
    }
  }

  // --- DOM References ---
  const loginView = document.getElementById("admin-login-view");
  const dashboardView = document.getElementById("admin-dashboard-view");
  const loginForm = document.getElementById("admin-login-form");
  const loginEmailInput = document.getElementById("login-email");
  const loginPasswordInput = document.getElementById("login-password");
  const loginToggleBtn = document.getElementById("login-toggle-pass");
  const loginSubmitBtn = document.getElementById("login-submit-btn");
  const loginAlert = document.getElementById("login-alert");

  const sidebarEl = document.getElementById("admin-sidebar");
  const backdropEl = document.getElementById("admin-backdrop");
  const mobileMenuBtn = document.getElementById("admin-mobile-menu-btn");
  const closeSidebarBtn = document.getElementById("admin-close-sidebar");
  const navButtons = Array.from(document.querySelectorAll(".admin-nav-item[data-section]"));

  const sectionTitleEl = document.getElementById("admin-section-title");
  const sectionSubEl = document.getElementById("admin-section-sub");
  const primaryActionHost = document.getElementById("admin-primary-action");
  const contentEl = document.getElementById("admin-section-content");

  const resetBtn = document.getElementById("admin-reset-btn");
  const logoutBtn = document.getElementById("admin-logout-btn");
  const sidebarLogoutBtn = document.getElementById("admin-sidebar-logout");
  const sidebarResetBtn = document.getElementById("admin-sidebar-reset");

  const contactsBadgeEl = document.getElementById("nav-contacts-badge");
  const ordersBadgeEl = document.getElementById("nav-orders-badge");

  const modalEl = document.getElementById("admin-modal");
  const modalTitleEl = document.getElementById("admin-modal-title");
  const modalBodyEl = document.getElementById("admin-modal-body");
  const modalCloseBtn = document.getElementById("admin-modal-close");

  let activeSection = "products";
  let productSearchQuery = "";
  let productCategoryFilter = "all";
  let idleCheckTimer = null;
  let lastActivityWriteAt = 0;

  const SECTION_META = {
    products: {
      title: "Products & Inventory",
      sub: "Manage products, stock counts, discounts, and storefront visibility.",
      actionLabel: "+ Add Product",
    },
    categories: {
      title: "Categories",
      sub: "Add, edit, or remove storefront product categories.",
      actionLabel: "+ Add Category",
    },
    blog: {
      title: "Editorial Blog",
      sub: "Publish and update buying guides and journal articles.",
      actionLabel: "+ New Article",
    },
    orders: {
      title: "Orders (Demo Sample Data)",
      sub: "Review demo customer orders and update fulfillment status.",
      actionLabel: "",
    },
    contacts: {
      title: "Contacts (Demo Sample Data)",
      sub: "Review sample inquiries and manage read status.",
      actionLabel: "",
    },
  };

  // --- Idle Session Handling ---
  function isSessionValid() {
    const sess = readSession();
    if (!sess) return false;
    if (Date.now() - sess.lastActivity >= IDLE_TIMEOUT_MS) {
      clearSession();
      return false;
    }
    return true;
  }

  function recordActivity() {
    const now = Date.now();
    if (now - lastActivityWriteAt < 1000) return;
    const sess = readSession();
    if (!sess) return;
    if (now - sess.lastActivity >= IDLE_TIMEOUT_MS) {
      handleAutoLogout();
      return;
    }
    lastActivityWriteAt = now;
    sess.lastActivity = now;
    writeSession(sess);
  }

  function handleAutoLogout() {
    stopIdleMonitor();
    clearSession();
    closeModal();
    showLoginScreen("Session expired after 15 minutes of inactivity. Please sign in again.");
    toast("Session expired after 15 minutes of inactivity.", "error");
  }

  function startIdleMonitor() {
    stopIdleMonitor();
    const events = ["mousemove", "keydown", "click", "scroll", "touchstart", "input"];
    events.forEach((ev) => window.addEventListener(ev, recordActivity, { passive: true }));
    idleCheckTimer = window.setInterval(() => {
      const sess = readSession();
      if (!sess || Date.now() - sess.lastActivity >= IDLE_TIMEOUT_MS) {
        handleAutoLogout();
      }
    }, 10000);
    window.__cartnovaIdleEvents = events;
  }

  function stopIdleMonitor() {
    if (idleCheckTimer !== null) {
      clearInterval(idleCheckTimer);
      idleCheckTimer = null;
    }
    if (Array.isArray(window.__cartnovaIdleEvents)) {
      window.__cartnovaIdleEvents.forEach((ev) => window.removeEventListener(ev, recordActivity));
      window.__cartnovaIdleEvents = null;
    }
  }

  // --- View Switching ---
  let lockoutTicker = null;

  function stopLockoutTicker() {
    if (lockoutTicker !== null) {
      clearInterval(lockoutTicker);
      lockoutTicker = null;
    }
  }

  function syncLoginLockState(explicitAlertMsg) {
    const remainingMs = getLockoutRemainingMs();
    const isLocked = remainingMs > 0;

    if (loginEmailInput) loginEmailInput.disabled = isLocked;
    if (loginPasswordInput) loginPasswordInput.disabled = isLocked;
    if (loginToggleBtn) loginToggleBtn.disabled = isLocked;
    if (loginSubmitBtn) {
      loginSubmitBtn.disabled = isLocked;
      loginSubmitBtn.textContent = isLocked ? "Login Temporarily Locked" : "Sign In";
    }

    if (isLocked) {
      loginAlert.textContent = `Too many failed attempts. Form locked for ${formatDuration(remainingMs)}.`;
      loginAlert.hidden = false;
      if (lockoutTicker === null) {
        lockoutTicker = window.setInterval(() => syncLoginLockState(), 1000);
      }
      return true;
    }

    stopLockoutTicker();
    if (explicitAlertMsg) {
      loginAlert.textContent = explicitAlertMsg;
      loginAlert.hidden = false;
    } else if (loginAlert.textContent.startsWith("Too many failed attempts.")) {
      loginAlert.textContent = "";
      loginAlert.hidden = true;
    }
    return false;
  }

  function showLoginScreen(alertMsg) {
    document.body.classList.remove("admin-body");
    loginView.hidden = false;
    dashboardView.hidden = true;
    if (alertMsg) {
      loginAlert.textContent = alertMsg;
      loginAlert.hidden = false;
    } else {
      loginAlert.hidden = true;
      loginAlert.textContent = "";
    }
    const locked = syncLoginLockState(alertMsg);
    if (!locked && loginEmailInput) loginEmailInput.focus();
  }

  function showDashboard() {
    stopLockoutTicker();
    document.body.classList.add("admin-body");
    loginView.hidden = true;
    dashboardView.hidden = false;
    startIdleMonitor();
    renderSection(activeSection);
  }

  function closeSidebar() {
    if (sidebarEl) sidebarEl.classList.remove("open");
    if (backdropEl) backdropEl.classList.remove("open");
  }

  function openSidebar() {
    if (sidebarEl) sidebarEl.classList.add("open");
    if (backdropEl) backdropEl.classList.add("open");
  }

  function closeModal() {
    if (!modalEl) return;
    modalEl.hidden = true;
    modalBodyEl.innerHTML = "";
  }

  function openModal(title, html, onReady) {
    modalTitleEl.textContent = title;
    modalBodyEl.innerHTML = html;
    modalEl.hidden = false;
    if (typeof onReady === "function") onReady(modalBodyEl);
  }

  // --- Counts & Badges ---
  function updateBadges(store) {
    if (!store) return;
    const unread = (store.contacts || []).filter((c) => !c.is_read).length;
    if (contactsBadgeEl) {
      contactsBadgeEl.textContent = String(unread);
      contactsBadgeEl.hidden = unread === 0;
    }
    const orderCount = (store.orders || []).length;
    if (ordersBadgeEl) {
      ordersBadgeEl.textContent = String(orderCount);
      ordersBadgeEl.hidden = orderCount === 0;
    }
  }

  function setActiveNav(section) {
    navButtons.forEach((btn) => {
      const isCurrent = btn.getAttribute("data-section") === section;
      btn.classList.toggle("active", isCurrent);
      btn.setAttribute("aria-current", isCurrent ? "page" : "false");
    });
  }

  function renderSummaryStrip(store) {
    const activeProds = (store.products || []).filter((p) => p.active !== false).length;
    const catCount = (store.categories || []).length;
    const postCount = (store.blogPosts || []).length;
    const orderCount = (store.orders || []).length;
    const unreadCount = (store.contacts || []).filter((c) => !c.is_read).length;
    return `
      <div class="admin-stats" aria-label="Store summary">
        <button type="button" class="admin-stat-card" data-jump="products">
          <span class="admin-stat-label">Active Products</span>
          <span class="admin-stat-val">${activeProds} / ${(store.products || []).length}</span>
        </button>
        <button type="button" class="admin-stat-card" data-jump="categories">
          <span class="admin-stat-label">Categories</span>
          <span class="admin-stat-val">${catCount}</span>
        </button>
        <button type="button" class="admin-stat-card" data-jump="blog">
          <span class="admin-stat-label">Blog Articles</span>
          <span class="admin-stat-val">${postCount}</span>
        </button>
        <button type="button" class="admin-stat-card" data-jump="orders">
          <span class="admin-stat-label">Demo Orders</span>
          <span class="admin-stat-val">${orderCount}</span>
        </button>
        <button type="button" class="admin-stat-card" data-jump="contacts">
          <span class="admin-stat-label">Unread Contacts</span>
          <span class="admin-stat-val">${unreadCount}</span>
        </button>
      </div>
    `;
  }

  function renderSection(section) {
    if (!isSessionValid()) {
      handleAutoLogout();
      return;
    }
    activeSection = SECTION_META[section] ? section : "products";
    const store = readStore();
    if (!store) return;

    setActiveNav(activeSection);
    updateBadges(store);

    const meta = SECTION_META[activeSection];
    sectionTitleEl.textContent = meta.title;
    sectionSubEl.textContent = meta.sub;
    primaryActionHost.innerHTML = meta.actionLabel
      ? `<button type="button" class="btn btn-primary btn-sm" id="admin-add-btn">${esc(meta.actionLabel)}</button>`
      : "";

    if (meta.actionLabel) {
      document.getElementById("admin-add-btn").addEventListener("click", () => {
        if (activeSection === "products") openProductModal(null);
        else if (activeSection === "categories") openCategoryModal(null);
        else if (activeSection === "blog") openBlogModal(null);
      });
    }

    const summaryHtml = renderSummaryStrip(store);
    if (activeSection === "products") renderProducts(store, summaryHtml);
    else if (activeSection === "categories") renderCategories(store, summaryHtml);
    else if (activeSection === "blog") renderBlog(store, summaryHtml);
    else if (activeSection === "orders") renderOrders(store, summaryHtml);
    else if (activeSection === "contacts") renderContacts(store, summaryHtml);

    contentEl.querySelectorAll("[data-jump]").forEach((btn) => {
      btn.addEventListener("click", () => renderSection(btn.getAttribute("data-jump")));
    });
  }

  // --- PRODUCTS ---
  function renderProducts(store, summaryHtml) {
    const categories = store.categories || [];
    const catName = (slug) => {
      const found = categories.find((c) => c.slug === slug);
      return found ? found.name : slug;
    };

    const q = productSearchQuery.trim().toLowerCase();
    const filtered = (store.products || []).filter((p) => {
      if (productCategoryFilter !== "all" && p.category !== productCategoryFilter) return false;
      if (q && !p.name.toLowerCase().includes(q) && !p.slug.toLowerCase().includes(q)) return false;
      return true;
    });

    const rows = filtered.length
      ? filtered
        .map((p) => {
          const eff = window.CartNova ? window.CartNova.effectivePrice(p) : p.price;
          const hasDisc = p.discount_price && p.discount_price > 0 && p.discount_price < p.price;
          const img = (p.images && p.images[0]) || "/assets/logo.png";
          const isActive = p.active !== false;
          return `
              <tr>
                <td>
                  <div style="display:flex;align-items:center;gap:12px;">
                    <img src="${esc(img)}" alt="${esc(p.name)}" class="admin-thumb" loading="lazy" />
                    <div>
                      <strong>${esc(p.name)}</strong>
                      <div class="admin-muted">/${esc(p.slug)}</div>
                    </div>
                  </div>
                </td>
                <td>${esc(catName(p.category))}</td>
                <td>
                  <strong>₹${Number(eff).toLocaleString("en-IN")}</strong>
                  ${hasDisc ? `<span class="admin-strike">₹${Number(p.price).toLocaleString("en-IN")}</span>` : ""}
                </td>
                <td>
                  <span class="admin-pill ${Number(p.stock) <= 5 ? "warn" : ""}">${Number(p.stock)}</span>
                </td>
                <td>
                  <div style="display:flex;gap:6px;flex-wrap:wrap;">
                    <button type="button" class="admin-pill-btn ${p.trending ? "ok" : ""}" data-toggle-prod="${esc(p.id)}" data-field="trending">${p.trending ? "Trending" : "Not Trending"}</button>
                    <button type="button" class="admin-pill-btn ${p.bestseller ? "ok" : ""}" data-toggle-prod="${esc(p.id)}" data-field="bestseller">${p.bestseller ? "Bestseller" : "Standard"}</button>
                    <button type="button" class="admin-pill-btn ${isActive ? "ok" : ""}" data-toggle-prod="${esc(p.id)}" data-field="active">${isActive ? "Active" : "Hidden"}</button>
                  </div>
                </td>
                <td style="text-align:right;white-space:nowrap;">
                  <button type="button" class="admin-icon-btn" title="Edit product" aria-label="Edit ${esc(p.name)}" data-edit-prod="${esc(p.id)}">✎</button>
                  <button type="button" class="admin-icon-btn danger" title="Delete product" aria-label="Delete ${esc(p.name)}" data-del-prod="${esc(p.id)}">✕</button>
                </td>
              </tr>
            `;
        })
        .join("")
      : `<tr><td colspan="6" class="admin-empty" style="padding:36px;">No matching products found.</td></tr>`;

    contentEl.innerHTML = `
      ${summaryHtml}
      <div class="admin-filter-row">
        <label class="visually-hidden" for="prod-search-input">Search products</label>
        <input type="search" id="prod-search-input" class="input" style="max-width:300px;" placeholder="Search products..." value="${esc(productSearchQuery)}" />
        <label class="visually-hidden" for="prod-cat-filter">Filter by category</label>
        <select id="prod-cat-filter" class="select" style="max-width:220px;">
          <option value="all">All Categories</option>
          ${categories
        .map(
          (c) =>
            `<option value="${esc(c.slug)}" ${productCategoryFilter === c.slug ? "selected" : ""}>${esc(c.name)}</option>`
        )
        .join("")}
        </select>
      </div>
      <div class="card" style="padding:0;">
        <div class="admin-table-wrap">
          <table class="admin-table">
            <thead>
              <tr>
                <th>Product</th>
                <th>Category</th>
                <th>Price</th>
                <th>Stock</th>
                <th>Flags</th>
                <th style="text-align:right;">Actions</th>
              </tr>
            </thead>
            <tbody>${rows}</tbody>
          </table>
        </div>
      </div>
    `;

    const searchInp = document.getElementById("prod-search-input");
    searchInp.addEventListener("input", (e) => {
      productSearchQuery = e.target.value;
      renderProducts(readStore(), summaryHtml);
      const nextInp = document.getElementById("prod-search-input");
      if (nextInp) {
        nextInp.focus();
        nextInp.setSelectionRange(nextInp.value.length, nextInp.value.length);
      }
    });

    document.getElementById("prod-cat-filter").addEventListener("change", (e) => {
      productCategoryFilter = e.target.value;
      renderSection("products");
    });

    contentEl.querySelectorAll("[data-toggle-prod]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-toggle-prod");
        const field = btn.getAttribute("data-field");
        const currentStore = readStore();
        if (!currentStore) return;
        const target = currentStore.products.find((p) => p.id === id);
        if (!target) {
          toast("Product not found.", "error");
          return;
        }
        if (field === "active") {
          target.active = target.active === false;
        } else {
          target[field] = !target[field];
        }
        if (writeStore(currentStore)) {
          toast(`Updated "${target.name}".`, "success");
          renderSection("products");
        }
      });
    });

    contentEl.querySelectorAll("[data-edit-prod]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-edit-prod");
        const currentStore = readStore();
        const prod = currentStore ? currentStore.products.find((p) => p.id === id) : null;
        if (!prod) {
          toast("Product not found.", "error");
          return;
        }
        openProductModal(prod);
      });
    });

    contentEl.querySelectorAll("[data-del-prod]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-del-prod");
        const currentStore = readStore();
        if (!currentStore) return;
        const prod = currentStore.products.find((p) => p.id === id);
        if (!prod) {
          toast("Product not found.", "error");
          return;
        }
        if (!window.confirm(`Delete product "${prod.name}"?`)) return;
        currentStore.products = currentStore.products.filter((p) => p.id !== id);
        if (writeStore(currentStore)) {
          toast(`Deleted "${prod.name}".`, "success");
          renderSection("products");
        }
      });
    });
  }

  function openProductModal(product) {
    const store = readStore();
    if (!store) return;
    const categories = store.categories || [];
    const isEdit = Boolean(product);
    const initialImages = product && Array.isArray(product.images) ? product.images.join("\n") : "";

    openModal(
      isEdit ? "Edit Product" : "Add Product",
      `
        <form id="prod-modal-form" class="admin-form" novalidate>
          <div class="admin-two-col">
            <div>
              <label class="admin-label" for="pm-name">Product Name *</label>
              <input id="pm-name" class="input" type="text" required value="${esc(product ? product.name : "")}" />
            </div>
            <div>
              <label class="admin-label" for="pm-slug">Slug *</label>
              <input id="pm-slug" class="input" type="text" required value="${esc(product ? product.slug : "")}" />
            </div>
          </div>
          <div class="admin-two-col">
            <div>
              <label class="admin-label" for="pm-cat">Category *</label>
              <select id="pm-cat" class="select" required>
                ${categories
        .map(
          (c) =>
            `<option value="${esc(c.slug)}" ${product && product.category === c.slug ? "selected" : ""}>${esc(c.name)}</option>`
        )
        .join("")}
              </select>
            </div>
            <div>
              <label class="admin-label" for="pm-stock">Stock Quantity *</label>
              <input id="pm-stock" class="input" type="number" min="0" step="1" required value="${esc(product ? product.stock : 20)}" />
            </div>
          </div>
          <div class="admin-two-col">
            <div>
              <label class="admin-label" for="pm-price">Regular Price (₹) *</label>
              <input id="pm-price" class="input" type="number" min="1" step="1" required value="${esc(product ? product.price : "")}" />
            </div>
            <div>
              <label class="admin-label" for="pm-discount">Discount Price (₹, optional)</label>
              <input id="pm-discount" class="input" type="number" min="0" step="1" value="${esc(product && product.discount_price ? product.discount_price : "")}" placeholder="Leave empty for none" />
            </div>
          </div>
          <div>
            <label class="admin-label" for="pm-images">HTTPS Image URLs (one per line) *</label>
            <textarea id="pm-images" class="textarea" rows="2" required placeholder="https://images.unsplash.com/...">${esc(initialImages)}</textarea>
          </div>
          <div>
            <label class="admin-label" for="pm-desc">Description *</label>
            <textarea id="pm-desc" class="textarea" rows="3" required>${esc(product ? product.description : "")}</textarea>
          </div>
          <div class="admin-checks">
            <label><input type="checkbox" id="pm-trending" ${product && product.trending ? "checked" : ""} /> Trending</label>
            <label><input type="checkbox" id="pm-bestseller" ${product && product.bestseller ? "checked" : ""} /> Best Seller</label>
            <label><input type="checkbox" id="pm-active" ${!product || product.active !== false ? "checked" : ""} /> Active</label>
          </div>
          <p id="pm-error" class="admin-field-error" hidden></p>
          <div class="admin-modal-actions">
            <button type="button" class="btn btn-outline btn-sm" id="pm-cancel">Cancel</button>
            <button type="submit" class="btn btn-primary btn-sm">${isEdit ? "Update Product" : "Create Product"}</button>
          </div>
        </form>
      `,
      (container) => {
        const nameInp = container.querySelector("#pm-name");
        const slugInp = container.querySelector("#pm-slug");
        const catInp = container.querySelector("#pm-cat");
        const stockInp = container.querySelector("#pm-stock");
        const priceInp = container.querySelector("#pm-price");
        const discInp = container.querySelector("#pm-discount");
        const imgInp = container.querySelector("#pm-images");
        const descInp = container.querySelector("#pm-desc");
        const errEl = container.querySelector("#pm-error");

        nameInp.focus();
        if (!isEdit) {
          nameInp.addEventListener("input", () => {
            slugInp.value = slugify(nameInp.value);
          });
        }
        container.querySelector("#pm-cancel").addEventListener("click", closeModal);

        container.querySelector("#prod-modal-form").addEventListener("submit", (e) => {
          e.preventDefault();
          [nameInp, slugInp, catInp, stockInp, priceInp, discInp, imgInp, descInp].forEach((el) =>
            el.classList.remove("is-invalid")
          );
          errEl.hidden = true;

          const name = nameInp.value.trim();
          const slug = slugify(slugInp.value);
          const category = catInp.value.trim();
          const stockRaw = stockInp.value.trim();
          const stock = Number(stockRaw);
          const price = Number(priceInp.value);
          const discRaw = discInp.value.trim();
          const discountPrice = discRaw === "" ? null : Number(discRaw);
          const description = descInp.value.trim();
          const images = imgInp.value
            .split(/\r?\n|,/)
            .map((s) => s.trim())
            .filter(Boolean);

          const fail = (msg, el) => {
            errEl.textContent = msg;
            errEl.hidden = false;
            if (el) {
              el.classList.add("is-invalid");
              el.focus();
            }
            toast(msg, "error");
          };

          if (!name) return fail("Product name is required.", nameInp);
          if (!slug) return fail("A valid URL slug is required.", slugInp);
          if (!category) return fail("Please select a category.", catInp);
          if (!Number.isFinite(price) || price <= 0) return fail("Regular price must be greater than 0.", priceInp);
          if (discountPrice !== null && (!Number.isFinite(discountPrice) || discountPrice <= 0 || discountPrice >= price)) {
            return fail("Discount price must be greater than 0 and lower than regular price.", discInp);
          }
          if (stockRaw === "" || !Number.isInteger(stock) || stock < 0) {
            return fail("Stock must be a whole number (0 or more).", stockInp);
          }
          if (images.length === 0) return fail("At least one HTTPS image URL is required.", imgInp);
          for (const url of images) {
            if (!isValidHttpsUrl(url)) {
              return fail("Only valid https:// image URLs are allowed.", imgInp);
            }
          }
          if (!description) return fail("Product description is required.", descInp);

          const currentStore = readStore();
          if (!currentStore) return;

          const dup = currentStore.products.find(
            (p) => p.slug.toLowerCase() === slug && (!isEdit || p.id !== product.id)
          );
          if (dup) return fail(`Slug "${slug}" already exists on another product.`, slugInp);

          const payload = {
            id: isEdit ? product.id : "p-" + Date.now(),
            name,
            slug,
            category,
            price,
            discount_price: discountPrice,
            stock,
            trending: container.querySelector("#pm-trending").checked,
            bestseller: container.querySelector("#pm-bestseller").checked,
            active: container.querySelector("#pm-active").checked,
            images,
            description,
          };

          if (isEdit) {
            currentStore.products = currentStore.products.map((p) => (p.id === product.id ? payload : p));
          } else {
            currentStore.products.unshift(payload);
          }

          if (writeStore(currentStore)) {
            closeModal();
            toast(isEdit ? `Updated "${name}".` : `Added "${name}".`, "success");
            renderSection("products");
          }
        });
      }
    );
  }

  // --- CATEGORIES ---
  function renderCategories(store, summaryHtml) {
    const categories = store.categories || [];
    const countByCat = new Map();
    (store.products || []).forEach((p) => {
      countByCat.set(p.category, (countByCat.get(p.category) || 0) + 1);
    });

    const cards = categories.length
      ? categories
        .map((cat) => {
          const prodCount = countByCat.get(cat.slug) || 0;
          return `
              <article class="card admin-cat-card">
                <div class="admin-cat-head">
                  <div class="admin-cat-meta">
                    <img src="${esc(cat.image || "/assets/logo.png")}" alt="${esc(cat.name)}" class="admin-thumb" loading="lazy" />
                    <div>
                      <h2 style="margin:0;font-size:16px;">${esc(cat.name)}</h2>
                      <p class="admin-muted" style="margin:2px 0 0;">/${esc(cat.slug)} • ${prodCount} product${prodCount === 1 ? "" : "s"}</p>
                    </div>
                  </div>
                  <div style="white-space:nowrap;">
                    <button type="button" class="admin-icon-btn" title="Edit category" aria-label="Edit ${esc(cat.name)}" data-edit-cat="${esc(cat.slug)}">✎</button>
                    <button type="button" class="admin-icon-btn danger" title="Delete category" aria-label="Delete ${esc(cat.name)}" data-del-cat="${esc(cat.slug)}">✕</button>
                  </div>
                </div>
                <p style="margin:0;font-size:13.5px;color:#4b5563;line-height:1.55;">${esc(cat.description)}</p>
              </article>
            `;
        })
        .join("")
      : `<div class="card admin-empty">No categories yet. Add one above.</div>`;

    contentEl.innerHTML = `${summaryHtml}<div class="admin-cat-grid">${cards}</div>`;

    contentEl.querySelectorAll("[data-edit-cat]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const slug = btn.getAttribute("data-edit-cat");
        const currentStore = readStore();
        const cat = currentStore ? currentStore.categories.find((c) => c.slug === slug) : null;
        if (!cat) return toast("Category not found.", "error");
        openCategoryModal(cat);
      });
    });

    contentEl.querySelectorAll("[data-del-cat]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const slug = btn.getAttribute("data-del-cat");
        const currentStore = readStore();
        if (!currentStore) return;
        const cat = currentStore.categories.find((c) => c.slug === slug);
        if (!cat) return toast("Category not found.", "error");
        const linkedCount = currentStore.products.filter((p) => p.category === slug).length;
        if (linkedCount > 0) {
          toast(`Cannot delete "${cat.name}" while ${linkedCount} product(s) belong to it.`, "error");
          return;
        }
        if (!window.confirm(`Delete category "${cat.name}"?`)) return;
        currentStore.categories = currentStore.categories.filter((c) => c.slug !== slug);
        if (writeStore(currentStore)) {
          toast(`Deleted category "${cat.name}".`, "success");
          renderSection("categories");
        }
      });
    });
  }

  function openCategoryModal(category) {
    const isEdit = Boolean(category);
    openModal(
      isEdit ? "Edit Category" : "Add Category",
      `
        <form id="cat-modal-form" class="admin-form" novalidate>
          <div class="admin-two-col">
            <div>
              <label class="admin-label" for="cm-name">Category Name *</label>
              <input id="cm-name" class="input" type="text" required value="${esc(category ? category.name : "")}" />
            </div>
            <div>
              <label class="admin-label" for="cm-slug">Slug *</label>
              <input id="cm-slug" class="input" type="text" required value="${esc(category ? category.slug : "")}" />
            </div>
          </div>
          <div>
            <label class="admin-label" for="cm-image">HTTPS Image URL *</label>
            <input id="cm-image" class="input" type="url" required placeholder="https://images.unsplash.com/..." value="${esc(category ? category.image : "")}" />
          </div>
          <div>
            <label class="admin-label" for="cm-desc">Description *</label>
            <textarea id="cm-desc" class="textarea" rows="3" required>${esc(category ? category.description : "")}</textarea>
          </div>
          <p id="cm-error" class="admin-field-error" hidden></p>
          <div class="admin-modal-actions">
            <button type="button" class="btn btn-outline btn-sm" id="cm-cancel">Cancel</button>
            <button type="submit" class="btn btn-primary btn-sm">${isEdit ? "Update Category" : "Create Category"}</button>
          </div>
        </form>
      `,
      (container) => {
        const nameInp = container.querySelector("#cm-name");
        const slugInp = container.querySelector("#cm-slug");
        const imgInp = container.querySelector("#cm-image");
        const descInp = container.querySelector("#cm-desc");
        const errEl = container.querySelector("#cm-error");

        nameInp.focus();
        if (!isEdit) {
          nameInp.addEventListener("input", () => {
            slugInp.value = slugify(nameInp.value);
          });
        }
        container.querySelector("#cm-cancel").addEventListener("click", closeModal);

        container.querySelector("#cat-modal-form").addEventListener("submit", (e) => {
          e.preventDefault();
          [nameInp, slugInp, imgInp, descInp].forEach((el) => el.classList.remove("is-invalid"));
          errEl.hidden = true;

          const name = nameInp.value.trim();
          const slug = slugify(slugInp.value);
          const image = imgInp.value.trim();
          const description = descInp.value.trim();

          const fail = (msg, el) => {
            errEl.textContent = msg;
            errEl.hidden = false;
            if (el) {
              el.classList.add("is-invalid");
              el.focus();
            }
            toast(msg, "error");
          };

          if (!name) return fail("Category name is required.", nameInp);
          if (!slug) return fail("A valid URL slug is required.", slugInp);
          if (!isValidHttpsUrl(image)) return fail("A valid https:// image URL is required.", imgInp);
          if (!description) return fail("Category description is required.", descInp);

          const currentStore = readStore();
          if (!currentStore) return;
          const dup = currentStore.categories.find(
            (c) => c.slug.toLowerCase() === slug && (!isEdit || c.slug !== category.slug)
          );
          if (dup) return fail(`Slug "${slug}" already exists on another category.`, slugInp);

          const updated = { name, slug, image, description };
          if (isEdit) {
            const oldSlug = category.slug;
            currentStore.categories = currentStore.categories.map((c) => (c.slug === oldSlug ? updated : c));
            if (oldSlug !== slug) {
              currentStore.products = currentStore.products.map((p) =>
                p.category === oldSlug ? { ...p, category: slug } : p
              );
            }
          } else {
            currentStore.categories.push(updated);
          }

          if (writeStore(currentStore)) {
            closeModal();
            toast(isEdit ? `Updated category "${name}".` : `Added category "${name}".`, "success");
            renderSection("categories");
          }
        });
      }
    );
  }

  // --- BLOG ---
  function renderBlog(store, summaryHtml) {
    const posts = store.blogPosts || [];
    const rows = posts.length
      ? posts
        .map(
          (post) => `
            <tr>
              <td>
                <div style="display:flex;align-items:center;gap:12px;">
                  <img src="${esc(post.image || "/assets/logo.png")}" alt="${esc(post.title)}" class="admin-thumb" loading="lazy" />
                  <div>
                    <strong>${esc(post.title)}</strong>
                    <div class="admin-muted">/blog/${esc(post.slug)}</div>
                  </div>
                </div>
              </td>
              <td>${esc(post.category)}</td>
              <td>${esc(post.author)}</td>
              <td class="admin-muted">${esc(post.date)}</td>
              <td style="text-align:right;white-space:nowrap;">
                <button type="button" class="admin-icon-btn" title="Edit article" aria-label="Edit ${esc(post.title)}" data-edit-blog="${esc(post.slug)}">✎</button>
                <button type="button" class="admin-icon-btn danger" title="Delete article" aria-label="Delete ${esc(post.title)}" data-del-blog="${esc(post.slug)}">✕</button>
              </td>
            </tr>
          `
        )
        .join("")
      : `<tr><td colspan="5" class="admin-empty" style="padding:36px;">No blog articles yet.</td></tr>`;

    contentEl.innerHTML = `
      ${summaryHtml}
      <div class="card" style="padding:0;">
        <div class="admin-table-wrap">
          <table class="admin-table">
            <thead>
              <tr>
                <th>Article</th>
                <th>Category</th>
                <th>Author</th>
                <th>Date</th>
                <th style="text-align:right;">Actions</th>
              </tr>
            </thead>
            <tbody>${rows}</tbody>
          </table>
        </div>
      </div>
    `;

    contentEl.querySelectorAll("[data-edit-blog]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const slug = btn.getAttribute("data-edit-blog");
        const currentStore = readStore();
        const post = currentStore ? currentStore.blogPosts.find((b) => b.slug === slug) : null;
        if (!post) return toast("Blog post not found.", "error");
        openBlogModal(post);
      });
    });

    contentEl.querySelectorAll("[data-del-blog]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const slug = btn.getAttribute("data-del-blog");
        const currentStore = readStore();
        if (!currentStore) return;
        const post = currentStore.blogPosts.find((b) => b.slug === slug);
        if (!post) return toast("Blog post not found.", "error");
        if (!window.confirm(`Delete blog post "${post.title}"?`)) return;
        currentStore.blogPosts = currentStore.blogPosts.filter((b) => b.slug !== slug);
        if (writeStore(currentStore)) {
          toast(`Deleted "${post.title}".`, "success");
          renderSection("blog");
        }
      });
    });
  }

  function openBlogModal(post) {
    const isEdit = Boolean(post);
    const todayFormatted = new Date().toLocaleDateString("en-US", {
      month: "long",
      day: "numeric",
      year: "numeric",
    });

    openModal(
      isEdit ? "Edit Blog Article" : "New Blog Article",
      `
        <form id="blog-modal-form" class="admin-form" novalidate>
          <div class="admin-two-col">
            <div>
              <label class="admin-label" for="bm-title">Title *</label>
              <input id="bm-title" class="input" type="text" required value="${esc(post ? post.title : "")}" />
            </div>
            <div>
              <label class="admin-label" for="bm-slug">Slug *</label>
              <input id="bm-slug" class="input" type="text" required value="${esc(post ? post.slug : "")}" />
            </div>
          </div>
          <div class="admin-two-col">
            <div>
              <label class="admin-label" for="bm-category">Category *</label>
              <input id="bm-category" class="input" type="text" required placeholder="Fashion Tips" value="${esc(post ? post.category : "Fashion Tips")}" />
            </div>
            <div>
              <label class="admin-label" for="bm-author">Author *</label>
              <input id="bm-author" class="input" type="text" required value="${esc(post ? post.author : "CartNova Editorial")}" />
            </div>
          </div>
          <div class="admin-two-col">
            <div>
              <label class="admin-label" for="bm-date">Publish Date *</label>
              <input id="bm-date" class="input" type="text" required value="${esc(post ? post.date : todayFormatted)}" />
            </div>
            <div>
              <label class="admin-label" for="bm-image">HTTPS Featured Image URL *</label>
              <input id="bm-image" class="input" type="url" required placeholder="https://images.unsplash.com/..." value="${esc(post ? post.image : "")}" />
            </div>
          </div>
          <div>
            <label class="admin-label" for="bm-excerpt">Excerpt *</label>
            <textarea id="bm-excerpt" class="textarea" rows="2" required>${esc(post ? post.excerpt : "")}</textarea>
          </div>
          <div>
            <label class="admin-label" for="bm-content">Content (HTML or text) *</label>
            <textarea id="bm-content" class="textarea" rows="5" required>${esc(post ? post.content : "")}</textarea>
          </div>
          <p id="bm-error" class="admin-field-error" hidden></p>
          <div class="admin-modal-actions">
            <button type="button" class="btn btn-outline btn-sm" id="bm-cancel">Cancel</button>
            <button type="submit" class="btn btn-primary btn-sm">${isEdit ? "Update Article" : "Publish Article"}</button>
          </div>
        </form>
      `,
      (container) => {
        const titleInp = container.querySelector("#bm-title");
        const slugInp = container.querySelector("#bm-slug");
        const catInp = container.querySelector("#bm-category");
        const authInp = container.querySelector("#bm-author");
        const dateInp = container.querySelector("#bm-date");
        const imgInp = container.querySelector("#bm-image");
        const excInp = container.querySelector("#bm-excerpt");
        const contInp = container.querySelector("#bm-content");
        const errEl = container.querySelector("#bm-error");

        titleInp.focus();
        if (!isEdit) {
          titleInp.addEventListener("input", () => {
            slugInp.value = slugify(titleInp.value);
          });
        }
        container.querySelector("#bm-cancel").addEventListener("click", closeModal);

        container.querySelector("#blog-modal-form").addEventListener("submit", (e) => {
          e.preventDefault();
          [titleInp, slugInp, catInp, authInp, dateInp, imgInp, excInp, contInp].forEach((el) =>
            el.classList.remove("is-invalid")
          );
          errEl.hidden = true;

          const title = titleInp.value.trim();
          const slug = slugify(slugInp.value);
          const category = catInp.value.trim();
          const author = authInp.value.trim();
          const date = dateInp.value.trim();
          const image = imgInp.value.trim();
          const excerpt = excInp.value.trim();
          const content = contInp.value.trim();

          const fail = (msg, el) => {
            errEl.textContent = msg;
            errEl.hidden = false;
            if (el) {
              el.classList.add("is-invalid");
              el.focus();
            }
            toast(msg, "error");
          };

          if (!title) return fail("Article title is required.", titleInp);
          if (!slug) return fail("A valid URL slug is required.", slugInp);
          if (!category) return fail("Article category is required.", catInp);
          if (!author) return fail("Author name is required.", authInp);
          if (!date) return fail("Publish date is required.", dateInp);
          if (!isValidHttpsUrl(image)) return fail("A valid https:// featured image URL is required.", imgInp);
          if (!excerpt) return fail("Excerpt is required.", excInp);
          if (!content) return fail("Article content is required.", contInp);

          const currentStore = readStore();
          if (!currentStore) return;

          const dup = currentStore.blogPosts.find(
            (b) => b.slug.toLowerCase() === slug && (!isEdit || b.slug !== post.slug)
          );
          if (dup) return fail(`Slug "${slug}" already exists on another article.`, slugInp);

          const updated = { slug, title, category, author, date, image, excerpt, content };
          if (isEdit) {
            currentStore.blogPosts = currentStore.blogPosts.map((b) =>
              b.slug === post.slug ? updated : b
            );
          } else {
            currentStore.blogPosts.unshift(updated);
          }

          if (writeStore(currentStore)) {
            closeModal();
            toast(isEdit ? `Updated "${title}".` : `Published "${title}".`, "success");
            renderSection("blog");
          }
        });
      }
    );
  }

  // --- ORDERS ---
  function renderOrders(store, summaryHtml) {
    const orders = store.orders || [];
    const listHtml = orders.length
      ? orders
        .map((ord) => {
          const itemsHtml = (ord.items || [])
            .map(
              (it) => `
                  <div class="admin-order-item">
                    <span>${esc(it.name)} × ${Number(it.qty)}</span>
                    <strong>₹${(Number(it.price) * Number(it.qty)).toLocaleString("en-IN")}</strong>
                  </div>
                `
            )
            .join("");

          return `
              <article class="card">
                <div class="admin-order-top">
                  <div>
                    <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
                      <strong style="font-family:monospace;font-size:15px;">${esc(ord.order_number)}</strong>
                      <span class="admin-pill status-${esc(ord.status)}">${esc(ord.status)}</span>
                      <span class="admin-muted">${new Date(ord.created_at).toLocaleDateString("en-IN")}</span>
                    </div>
                    <p style="margin:6px 0 2px;font-size:14px;"><strong>${esc(ord.customer_name)}</strong> • ${esc(ord.email)} • ${esc(ord.phone)}</p>
                    <p class="admin-muted" style="margin:0;">${esc(ord.address)}, ${esc(ord.city)} — ${esc(ord.postal_code)}</p>
                  </div>
                  <div class="admin-order-controls">
                    <div>
                      <label class="admin-mini-label" for="os-${esc(ord.id)}">Order Status</label>
                      <select id="os-${esc(ord.id)}" class="select" data-order-status="${esc(ord.id)}" style="width:auto;padding:6px 10px;font-size:12px;">
                        ${ORDER_STATUSES.map((s) => `<option value="${s}" ${ord.status === s ? "selected" : ""}>${s}</option>`).join("")}
                      </select>
                    </div>
                    <div>
                      <label class="admin-mini-label" for="ps-${esc(ord.id)}">Payment (${esc(String(ord.payment_method || "cod").toUpperCase())})</label>
                      <select id="ps-${esc(ord.id)}" class="select" data-pay-status="${esc(ord.id)}" style="width:auto;padding:6px 10px;font-size:12px;">
                        ${PAYMENT_STATUSES.map((ps) => `<option value="${ps}" ${ord.payment_status === ps ? "selected" : ""}>${ps}</option>`).join("")}
                      </select>
                    </div>
                    <div style="text-align:right;">
                      <span class="admin-mini-label">Total</span>
                      <strong style="font-size:16px;">₹${Number(ord.total || 0).toLocaleString("en-IN")}</strong>
                    </div>
                  </div>
                </div>
                <div class="admin-order-items">${itemsHtml}</div>
              </article>
            `;
        })
        .join("")
      : `<div class="card admin-empty">No orders recorded yet.</div>`;

    contentEl.innerHTML = `${summaryHtml}<div class="admin-order-list">${listHtml}</div>`;

    contentEl.querySelectorAll("[data-order-status]").forEach((sel) => {
      sel.addEventListener("change", () => {
        const id = sel.getAttribute("data-order-status");
        const currentStore = readStore();
        if (!currentStore) return;
        const ord = currentStore.orders.find((o) => o.id === id);
        if (!ord) return toast("Order not found.", "error");
        ord.status = sel.value;
        if (writeStore(currentStore)) {
          toast(`Order ${ord.order_number} marked "${ord.status}".`, "success");
          renderSection("orders");
        }
      });
    });

    contentEl.querySelectorAll("[data-pay-status]").forEach((sel) => {
      sel.addEventListener("change", () => {
        const id = sel.getAttribute("data-pay-status");
        const currentStore = readStore();
        if (!currentStore) return;
        const ord = currentStore.orders.find((o) => o.id === id);
        if (!ord) return toast("Order not found.", "error");
        ord.payment_status = sel.value;
        if (writeStore(currentStore)) {
          toast(`Order ${ord.order_number} payment marked "${ord.payment_status}".`, "success");
          renderSection("orders");
        }
      });
    });
  }

  // --- CONTACTS ---
  function renderContacts(store, summaryHtml) {
    const messages = store.contacts || [];
    const cards = messages.length
      ? messages
        .map(
          (msg) => `
            <article class="card ${msg.is_read ? "" : "admin-unread-card"}">
              <div class="admin-contact-head">
                <div>
                  <div style="display:flex;align-items:center;gap:8px;">
                    <strong>${esc(msg.name)}</strong>
                    ${msg.is_read ? "" : '<span class="admin-pill ok">New</span>'}
                  </div>
                  <p class="admin-muted" style="margin:4px 0 0;">${esc(msg.email)}${msg.phone ? ` • ${esc(msg.phone)}` : ""} • ${new Date(msg.created_at).toLocaleDateString("en-IN")}</p>
                </div>
                <div style="display:flex;gap:8px;align-items:center;">
                  <button type="button" class="btn btn-outline btn-sm" data-toggle-msg="${esc(msg.id)}">${msg.is_read ? "Mark Unread" : "Mark Read"}</button>
                  <button type="button" class="admin-icon-btn danger" title="Delete message" aria-label="Delete message from ${esc(msg.name)}" data-del-msg="${esc(msg.id)}">✕</button>
                </div>
              </div>
              <p class="admin-contact-msg">${esc(msg.message)}</p>
            </article>
          `
        )
        .join("")
      : `<div class="card admin-empty">No contact messages yet.</div>`;

    contentEl.innerHTML = `${summaryHtml}<div class="admin-contact-list">${cards}</div>`;

    contentEl.querySelectorAll("[data-toggle-msg]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-toggle-msg");
        const currentStore = readStore();
        if (!currentStore) return;
        const msg = currentStore.contacts.find((c) => c.id === id);
        if (!msg) return toast("Contact message not found.", "error");
        msg.is_read = !msg.is_read;
        if (writeStore(currentStore)) {
          toast(`Marked message as ${msg.is_read ? "read" : "unread"}.`, "success");
          renderSection("contacts");
        }
      });
    });

    contentEl.querySelectorAll("[data-del-msg]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-del-msg");
        const currentStore = readStore();
        if (!currentStore) return;
        const msg = currentStore.contacts.find((c) => c.id === id);
        if (!msg) return toast("Contact message not found.", "error");
        if (!window.confirm(`Delete message from "${msg.name}"?`)) return;
        currentStore.contacts = currentStore.contacts.filter((c) => c.id !== id);
        if (writeStore(currentStore)) {
          toast("Contact message deleted.", "success");
          renderSection("contacts");
        }
      });
    });
  }

  // --- Shared Actions ---
  function handleResetDefaults() {
    if (!window.confirm("Reset all demo products, categories, blog posts, orders, and contacts back to defaults?")) {
      return;
    }
    try {
      if (window.CartNova && window.CartNova.Store && typeof window.CartNova.Store.reset === "function") {
        const fresh = window.CartNova.Store.reset();
        if (!writeStore(fresh)) return;
      }
      productSearchQuery = "";
      productCategoryFilter = "all";
      toast("Demo store reset to defaults.", "success");
      renderSection(activeSection);
    } catch {
      toast("Failed to reset demo store.", "error");
    }
  }

  function handleLogout() {
    stopIdleMonitor();
    clearSession();
    closeModal();
    closeSidebar();
    if (loginForm) loginForm.reset();
    showLoginScreen();
    toast("Signed out cleanly.", "success");
  }

  // --- Event Listeners ---
  if (loginToggleBtn && loginPasswordInput) {
    loginToggleBtn.addEventListener("click", () => {
      const showing = loginPasswordInput.type === "text";
      loginPasswordInput.type = showing ? "password" : "text";
      loginToggleBtn.textContent = showing ? "Show" : "Hide";
      loginToggleBtn.setAttribute("aria-label", showing ? "Show password" : "Hide password");
    });
  }

  if (loginForm) {
    loginForm.addEventListener("submit", async (e) => {
      e.preventDefault();

      if (syncLoginLockState()) {
        toast(loginAlert.textContent, "error");
        return;
      }

      if (!isOwnerAuthConfigured()) {
        const msg = "Owner credentials are not configured. Run make-admin-hash.js and update assets/admin.js.";
        loginAlert.textContent = msg;
        loginAlert.hidden = false;
        toast(msg, "error");
        return;
      }

      const email = loginEmailInput.value || "";
      const password = loginPasswordInput.value || "";

      if (loginSubmitBtn) {
        loginSubmitBtn.disabled = true;
        loginSubmitBtn.textContent = "Verifying...";
      }

      let ok = false;
      try {
        ok = await verifyOwnerCredentials(email, password);
      } catch (err) {
        const msg = err && err.message ? err.message : "Unable to verify credentials in this browser.";
        loginAlert.textContent = msg;
        loginAlert.hidden = false;
        toast(msg, "error");
        syncLoginLockState(msg);
        return;
      }

      if (!ok) {
        const current = readAuthLimit();
        const nextCount = (current.count || 0) + 1;
        if (nextCount >= MAX_FAILED_ATTEMPTS) {
          writeAuthLimit({ count: nextCount, lockedUntil: Date.now() + LOCKOUT_DURATION_MS });
          syncLoginLockState();
          toast(loginAlert.textContent, "error");
          return;
        }
        writeAuthLimit({ count: nextCount, lockedUntil: 0 });
        syncLoginLockState();
        const msg = "Invalid email or password";
        loginAlert.textContent = msg;
        loginAlert.hidden = false;
        toast(msg, "error");
        loginPasswordInput.value = "";
        loginPasswordInput.focus();
        return;
      }

      clearAuthLimit();
      const now = Date.now();
      if (!writeSession({ loggedIn: true, role: "owner", loginAt: now, lastActivity: now })) {
        syncLoginLockState();
        return;
      }
      loginPasswordInput.value = "";
      toast("Signed in to CartNova Admin.", "success");
      showDashboard();
    });
  }

  navButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      closeSidebar();
      renderSection(btn.getAttribute("data-section"));
    });
  });

  if (mobileMenuBtn) mobileMenuBtn.addEventListener("click", openSidebar);
  if (closeSidebarBtn) closeSidebarBtn.addEventListener("click", closeSidebar);
  if (backdropEl) backdropEl.addEventListener("click", closeSidebar);

  if (resetBtn) resetBtn.addEventListener("click", handleResetDefaults);
  if (sidebarResetBtn) sidebarResetBtn.addEventListener("click", handleResetDefaults);
  if (logoutBtn) logoutBtn.addEventListener("click", handleLogout);
  if (sidebarLogoutBtn) sidebarLogoutBtn.addEventListener("click", handleLogout);

  if (modalCloseBtn) modalCloseBtn.addEventListener("click", closeModal);
  if (modalEl) {
    modalEl.addEventListener("click", (e) => {
      if (e.target === modalEl) closeModal();
    });
  }
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && modalEl && !modalEl.hidden) {
      closeModal();
    }
  });

  // --- Boot ---
  readStore(); // Ensure localStorage is seeded on first load
  if (isSessionValid()) {
    showDashboard();
  } else {
    showLoginScreen();
  }
})();
