// CartNova Static HTML Edition — Full Store Admin Panel
(function () {
  const { Store, escapeHtml, slugify, formatINR, effectivePrice, discountPercent, showToast } =
    window.CartNova;

  const TABS = [
    {
      id: "overview",
      label: "Overview",
      title: "Store Overview",
      subtitle: "Monitor revenue, orders, inventory alerts, customers, and inquiries.",
      icon: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="7" height="9" rx="1"/><rect x="14" y="3" width="7" height="5" rx="1"/><rect x="14" y="12" width="7" height="9" rx="1"/><rect x="3" y="16" width="7" height="5" rx="1"/></svg>',
    },
    {
      id: "products",
      label: "Products & Inventory",
      title: "Products & Inventory",
      subtitle: "Add, edit, hide, or delete storefront products and track stock levels.",
      icon: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/><path d="m3.3 7 8.7 5 8.7-5"/><path d="M12 22V12"/></svg>',
    },
    {
      id: "categories",
      label: "Categories",
      title: "Categories",
      subtitle: "Organize lifestyle pillars displayed across navigation and catalog filters.",
      icon: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 3h7v7H3zM14 3h7v7h-7zM14 14h7v7h-7zM3 14h7v7H3z"/></svg>',
    },
    {
      id: "orders",
      label: "Orders",
      title: "Orders Management",
      subtitle: "Review customer shipments, payment statuses, and fulfillment stages.",
      icon: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><circle cx="8" cy="21" r="1"/><circle cx="19" cy="21" r="1"/><path d="M2.05 2.05h2l2.66 12.42a2 2 0 0 0 2 1.58h9.78a2 2 0 0 0 1.95-1.57l1.65-7.43H5.12"/></svg>',
    },
    {
      id: "discounts",
      label: "Discounts & Offers",
      title: "Discounts & Offers",
      subtitle: "Update promotional pricing and toggle Featured, Trending, and Best Seller badges.",
      icon: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><line x1="19" y1="5" x2="5" y2="19"/><circle cx="6.5" cy="6.5" r="2.5"/><circle cx="17.5" cy="17.5" r="2.5"/></svg>',
    },
    {
      id: "blog",
      label: "Blog Posts",
      title: "Journal & Blog",
      subtitle: "Publish, edit, and organize CartNova editorial stories.",
      icon: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>',
    },
    {
      id: "contacts",
      label: "Contact Inquiries",
      title: "Contact Submissions",
      subtitle: "Read and manage customer messages submitted through Contact Us.",
      icon: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><rect width="20" height="16" x="2" y="4" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/></svg>',
    },
    {
      id: "customers",
      label: "Customers",
      title: "Customers & Subscribers",
      subtitle: "View customer order totals and CartNova Club newsletter subscribers.",
      icon: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>',
    },
  ];

  const ORDER_STATUSES = ["pending", "confirmed", "processing", "shipped", "delivered", "cancelled"];
  const PAYMENT_STATUSES = ["pending", "paid", "failed"];

  const hashTab = window.location.hash.replace("#", "");
  let activeTab = TABS.some((t) => t.id === hashTab) ? hashTab : "overview";
  let productQuery = "";
  let productCategoryFilter = "all";
  let orderStatusFilter = "all";

  const sidebar = document.getElementById("admin-sidebar");
  const backdrop = document.getElementById("admin-backdrop");
  const modal = document.getElementById("admin-modal");
  const modalTitle = document.getElementById("admin-modal-title");
  const modalBody = document.getElementById("admin-modal-body");

  function closeSidebar() {
    sidebar.classList.remove("open");
    backdrop.classList.remove("open");
  }

  document.getElementById("admin-menu-btn").addEventListener("click", () => {
    sidebar.classList.add("open");
    backdrop.classList.add("open");
  });
  document.getElementById("admin-sidebar-close").addEventListener("click", closeSidebar);
  backdrop.addEventListener("click", closeSidebar);

  function openModal(title, html) {
    modalTitle.textContent = title;
    modalBody.innerHTML = html;
    modal.hidden = false;
  }

  function closeModal() {
    modal.hidden = true;
    modalBody.innerHTML = "";
  }

  document.getElementById("admin-modal-close").addEventListener("click", closeModal);
  modal.addEventListener("click", (e) => {
    if (e.target === modal) closeModal();
  });

  document.getElementById("admin-export-btn").addEventListener("click", () => {
    const data = JSON.stringify(Store.getAll(), null, 2);
    const blob = new Blob([data], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "cartnova-store-backup.json";
    a.click();
    URL.revokeObjectURL(url);
    showToast("Store backup exported.");
  });

  document.getElementById("admin-reset-btn").addEventListener("click", () => {
    if (!confirm("Reset catalog, orders, blog posts, and inquiries to default demo data?")) return;
    Store.reset();
    showToast("Demo store data restored.");
    render();
  });

  function formatDate(iso) {
    if (!iso) return "—";
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return String(iso);
    return d.toLocaleDateString("en-IN", { year: "numeric", month: "short", day: "numeric" });
  }

  function categoryLabel(store, slug) {
    const cat = store.categories.find((c) => c.slug === slug);
    return cat ? cat.name : slug || "Uncategorized";
  }

  function switchTab(tabId) {
    activeTab = tabId;
    window.location.hash = tabId;
    closeSidebar();
    render();
  }

  function renderNav(store) {
    const unreadCount = store.contacts.filter((c) => !c.is_read).length;
    document.getElementById("admin-nav").innerHTML = TABS.map((t) => {
      const badge =
        t.id === "contacts" && unreadCount > 0
          ? `<span class="admin-nav-badge">${unreadCount}</span>`
          : "";
      return `
        <button type="button" class="admin-nav-item ${activeTab === t.id ? "active" : ""}" data-tab="${t.id}">
          <span class="admin-nav-icon">${t.icon}</span>
          <span style="flex:1;text-align:left;">${t.label}</span>
          ${badge}
        </button>
      `;
    }).join("");

    document.querySelectorAll("#admin-nav button").forEach((btn) => {
      btn.addEventListener("click", () => switchTab(btn.getAttribute("data-tab")));
    });
  }

  function renderOverview(store) {
    const revenue = store.orders
      .filter((o) => o.status !== "cancelled")
      .reduce((sum, o) => sum + Number(o.total || 0), 0);
    const activeProducts = store.products.filter((p) => p.active !== false).length;
    const unread = store.contacts.filter((c) => !c.is_read).length;
    const uniqueCustomers = new Set(store.orders.map((o) => String(o.email || "").toLowerCase()).filter(Boolean)).size;
    const lowStock = [...store.products]
      .filter((p) => Number(p.stock) <= 20)
      .sort((a, b) => Number(a.stock) - Number(b.stock));

    const stats = [
      { label: "Total Revenue", value: formatINR(revenue), tab: "orders" },
      { label: "Total Orders", value: String(store.orders.length), tab: "orders" },
      { label: "Active Products", value: String(activeProducts), tab: "products" },
      { label: "Customers", value: String(uniqueCustomers), tab: "customers" },
      { label: "Unread Inquiries", value: String(unread), tab: "contacts" },
    ];

    const recentOrders = store.orders.slice(0, 5);

    return `
      <div class="admin-stats">
        ${stats
          .map(
            (s) => `
          <button type="button" class="admin-stat-card" data-jump="${s.tab}">
            <span class="admin-stat-label">${s.label}</span>
            <strong class="admin-stat-val">${s.value}</strong>
          </button>`
          )
          .join("")}
      </div>

      <div class="admin-overview-grid">
        <section class="card">
          <div class="admin-panel-head">
            <h2>Recent Orders</h2>
            <button type="button" class="admin-link-btn" data-jump="orders">Manage Orders →</button>
          </div>
          ${
            recentOrders.length === 0
              ? '<p class="admin-empty">No orders placed yet.</p>'
              : `<div class="admin-table-wrap">
                  <table class="admin-table">
                    <thead><tr><th>Order</th><th>Customer</th><th>Status</th><th style="text-align:right;">Total</th></tr></thead>
                    <tbody>
                      ${recentOrders
                        .map(
                          (o) => `
                        <tr>
                          <td>
                            <strong style="font-family:monospace;">${escapeHtml(o.order_number)}</strong>
                            <div class="admin-muted">${formatDate(o.created_at)}</div>
                          </td>
                          <td>${escapeHtml(o.customer_name)}</td>
                          <td><span class="admin-pill status-${escapeHtml(o.status)}">${escapeHtml(o.status)}</span></td>
                          <td style="text-align:right;font-weight:700;">${formatINR(o.total)}</td>
                        </tr>`
                        )
                        .join("")}
                    </tbody>
                  </table>
                </div>`
          }
        </section>

        <section class="card">
          <div class="admin-panel-head">
            <h2>Low Stock Watch</h2>
            <button type="button" class="admin-link-btn" data-jump="products">Inventory →</button>
          </div>
          ${
            lowStock.length === 0
              ? '<p class="admin-empty">All products have healthy stock levels.</p>'
              : `<div class="admin-stock-list">
                  ${lowStock
                    .slice(0, 7)
                    .map(
                      (p) => `
                    <div class="admin-stock-row">
                      <span>${escapeHtml(p.name)}</span>
                      <span class="admin-pill ${Number(p.stock) === 0 ? "danger" : "warn"}">${Number(p.stock)} left</span>
                    </div>`
                    )
                    .join("")}
                </div>`
          }
        </section>
      </div>
    `;
  }

  function renderProducts(store) {
    const q = productQuery.trim().toLowerCase();
    const list = store.products.filter((p) => {
      if (productCategoryFilter !== "all" && p.category !== productCategoryFilter) return false;
      if (q && !p.name.toLowerCase().includes(q) && !p.slug.toLowerCase().includes(q)) return false;
      return true;
    });

    const catOptions = [
      '<option value="all">All Categories</option>',
      ...store.categories.map(
        (c) =>
          `<option value="${escapeHtml(c.slug)}" ${productCategoryFilter === c.slug ? "selected" : ""}>${escapeHtml(c.name)}</option>`
      ),
    ].join("");

    return `
      <div class="admin-filter-row">
        <input type="search" id="adm-prod-search" class="input" placeholder="Search products by name or slug..." value="${escapeHtml(productQuery)}" style="max-width:320px;border-radius:999px;" />
        <select id="adm-prod-cat" class="select" style="width:auto;border-radius:999px;">${catOptions}</select>
        <span class="admin-muted" style="margin-left:auto;">${list.length} product${list.length === 1 ? "" : "s"}</span>
      </div>

      <div class="card" style="padding:0;overflow:hidden;">
        <div class="admin-table-wrap">
          <table class="admin-table">
            <thead>
              <tr>
                <th>Product</th>
                <th>Category</th>
                <th>Price</th>
                <th>Stock</th>
                <th>Status</th>
                <th style="text-align:right;">Actions</th>
              </tr>
            </thead>
            <tbody>
              ${
                list.length === 0
                  ? '<tr><td colspan="6" class="admin-empty" style="padding:36px;">No matching products found.</td></tr>'
                  : list
                      .map((p) => {
                        const eff = effectivePrice(p);
                        const hasDisc = eff < p.price;
                        const img = (p.images && p.images[0]) || "";
                        return `
                        <tr>
                          <td>
                            <div style="display:flex;align-items:center;gap:12px;">
                              <img src="${escapeHtml(img)}" alt="" class="admin-thumb" />
                              <div>
                                <div style="font-weight:700;">${escapeHtml(p.name)}</div>
                                <div class="admin-muted">/${escapeHtml(p.slug)}</div>
                              </div>
                            </div>
                          </td>
                          <td>${escapeHtml(categoryLabel(store, p.category))}</td>
                          <td>
                            <strong>${formatINR(eff)}</strong>
                            ${hasDisc ? `<span class="admin-strike">${formatINR(p.price)}</span>` : ""}
                          </td>
                          <td><span class="admin-pill ${Number(p.stock) <= 5 ? "danger" : ""}">${Number(p.stock)}</span></td>
                          <td>
                            <button type="button" class="admin-pill-btn ${p.active !== false ? "ok" : ""}" data-toggle-active="${escapeHtml(p.id)}">
                              ${p.active !== false ? "Active" : "Hidden"}
                            </button>
                          </td>
                          <td style="text-align:right;white-space:nowrap;">
                            <button type="button" class="btn btn-outline btn-sm" data-edit-prod="${escapeHtml(p.id)}">Edit</button>
                            <button type="button" class="admin-icon-btn danger" data-del-prod="${escapeHtml(p.id)}" aria-label="Delete product">✕</button>
                          </td>
                        </tr>`;
                      })
                      .join("")
              }
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  function openProductModal(productId) {
    const store = Store.getAll();
    const existing = productId ? store.products.find((p) => p.id === productId) : null;
    const p = existing || {
      id: "",
      name: "",
      slug: "",
      category: store.categories[0]?.slug || "",
      price: 1999,
      discount_price: "",
      stock: 25,
      images: ["https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=800&h=800&fit=crop"],
      description: "",
      trending: false,
      bestseller: false,
      featured: false,
      active: true,
    };

    const catOptions = store.categories
      .map(
        (c) =>
          `<option value="${escapeHtml(c.slug)}" ${p.category === c.slug ? "selected" : ""}>${escapeHtml(c.name)}</option>`
      )
      .join("");

    openModal(
      existing ? "Edit Product" : "Add New Product",
      `
      <form id="adm-product-form" class="admin-form">
        <div class="grid-2" style="gap:12px;">
          <div>
            <label class="admin-label">Product Name *</label>
            <input type="text" id="pf-name" required class="input" value="${escapeHtml(p.name)}" />
          </div>
          <div>
            <label class="admin-label">URL Slug *</label>
            <input type="text" id="pf-slug" required class="input" value="${escapeHtml(p.slug)}" />
          </div>
        </div>
        <div class="grid-3" style="gap:12px;">
          <div>
            <label class="admin-label">Category *</label>
            <select id="pf-cat" class="select">${catOptions}</select>
          </div>
          <div>
            <label class="admin-label">Price (₹) *</label>
            <input type="number" id="pf-price" min="0" required class="input" value="${Number(p.price)}" />
          </div>
          <div>
            <label class="admin-label">Discount Price (₹)</label>
            <input type="number" id="pf-discount" min="0" class="input" value="${p.discount_price ? Number(p.discount_price) : ""}" placeholder="Optional" />
          </div>
        </div>
        <div class="grid-2" style="gap:12px;">
          <div>
            <label class="admin-label">Stock Quantity *</label>
            <input type="number" id="pf-stock" min="0" required class="input" value="${Number(p.stock)}" />
          </div>
          <div>
            <label class="admin-label">Image URL(s) (comma-separated)</label>
            <input type="text" id="pf-images" required class="input" value="${escapeHtml((p.images || []).join(", "))}" />
          </div>
        </div>
        <div>
          <label class="admin-label">Description</label>
          <textarea id="pf-desc" rows="3" class="textarea">${escapeHtml(p.description)}</textarea>
        </div>
        <div class="admin-checks">
          <label><input type="checkbox" id="pf-active" ${p.active !== false ? "checked" : ""} /> Active</label>
          <label><input type="checkbox" id="pf-featured" ${p.featured ? "checked" : ""} /> Featured</label>
          <label><input type="checkbox" id="pf-trending" ${p.trending ? "checked" : ""} /> Trending</label>
          <label><input type="checkbox" id="pf-bestseller" ${p.bestseller ? "checked" : ""} /> Best Seller</label>
        </div>
        <div class="admin-modal-actions">
          <button type="button" class="btn btn-outline btn-sm" id="pf-cancel">Cancel</button>
          <button type="submit" class="btn btn-primary btn-sm">${existing ? "Save Changes" : "Create Product"}</button>
        </div>
      </form>
      `
    );

    const nameInp = document.getElementById("pf-name");
    const slugInp = document.getElementById("pf-slug");
    if (!existing) {
      nameInp.addEventListener("input", () => {
        slugInp.value = slugify(nameInp.value);
      });
    }
    document.getElementById("pf-cancel").addEventListener("click", closeModal);
    document.getElementById("adm-product-form").addEventListener("submit", (e) => {
      e.preventDefault();
      const s = Store.getAll();
      const name = nameInp.value.trim();
      const slug = slugify(slugInp.value || name);
      const price = Number(document.getElementById("pf-price").value);
      const discRaw = document.getElementById("pf-discount").value.trim();
      const discount_price = discRaw ? Number(discRaw) : null;
      const stock = Math.max(0, Math.floor(Number(document.getElementById("pf-stock").value)));
      const images = document
        .getElementById("pf-images")
        .value.split(",")
        .map((u) => u.trim())
        .filter(Boolean);

      if (!name || !slug || images.length === 0) {
        showToast("Please complete name, slug, and at least one image URL.", "error");
        return;
      }
      if (discount_price !== null && discount_price >= price) {
        showToast("Discount price must be lower than regular price.", "error");
        return;
      }
      if (s.products.some((item) => item.slug === slug && item.id !== p.id)) {
        showToast("Another product already uses this slug.", "error");
        return;
      }

      const payload = {
        id: existing ? existing.id : "p" + Date.now(),
        name,
        slug,
        category: document.getElementById("pf-cat").value,
        price,
        discount_price,
        stock,
        images,
        description: document.getElementById("pf-desc").value.trim(),
        active: document.getElementById("pf-active").checked,
        featured: document.getElementById("pf-featured").checked,
        trending: document.getElementById("pf-trending").checked,
        bestseller: document.getElementById("pf-bestseller").checked,
      };

      if (existing) {
        s.products = s.products.map((item) => (item.id === existing.id ? payload : item));
        showToast("Product updated.");
      } else {
        s.products.unshift(payload);
        showToast("Product created.");
      }
      Store.saveAll(s);
      closeModal();
      render();
    });
  }

  function renderCategories(store) {
    return `
      <div class="grid-3">
        ${store.categories
          .map((c) => {
            const count = store.products.filter((p) => p.category === c.slug).length;
            return `
            <article class="card" style="padding:18px;display:flex;flex-direction:column;gap:12px;">
              <div style="display:flex;gap:12px;align-items:center;">
                <img src="${escapeHtml(c.image)}" alt="${escapeHtml(c.name)}" style="width:56px;height:56px;border-radius:12px;object-fit:cover;border:1px solid #e5e7eb;" />
                <div style="flex:1;min-width:0;">
                  <h2 style="margin:0;font-size:16px;">${escapeHtml(c.name)}</h2>
                  <p class="admin-muted" style="margin:2px 0 0;">/${escapeHtml(c.slug)} • ${count} products</p>
                </div>
              </div>
              <p style="margin:0;font-size:13px;color:#4b5563;flex:1;">${escapeHtml(c.description)}</p>
              <div style="display:flex;justify-content:flex-end;gap:8px;padding-top:8px;border-top:1px solid #f1f5f9;">
                <button type="button" class="btn btn-outline btn-sm" data-edit-cat="${escapeHtml(c.slug)}">Edit</button>
                <button type="button" class="admin-icon-btn danger" data-del-cat="${escapeHtml(c.slug)}" aria-label="Delete category">✕</button>
              </div>
            </article>`;
          })
          .join("")}
      </div>
    `;
  }

  function openCategoryModal(catSlug) {
    const store = Store.getAll();
    const existing = catSlug ? store.categories.find((c) => c.slug === catSlug) : null;
    const c = existing || {
      name: "",
      slug: "",
      image: "https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=600&h=600&fit=crop",
      description: "",
    };

    openModal(
      existing ? "Edit Category" : "Add New Category",
      `
      <form id="adm-cat-form" class="admin-form">
        <div>
          <label class="admin-label">Category Name *</label>
          <input type="text" id="cf-name" required class="input" value="${escapeHtml(c.name)}" />
        </div>
        <div>
          <label class="admin-label">Slug *</label>
          <input type="text" id="cf-slug" required class="input" value="${escapeHtml(c.slug)}" />
        </div>
        <div>
          <label class="admin-label">Image URL *</label>
          <input type="url" id="cf-image" required class="input" value="${escapeHtml(c.image)}" />
        </div>
        <div>
          <label class="admin-label">Description</label>
          <textarea id="cf-desc" rows="3" class="textarea">${escapeHtml(c.description)}</textarea>
        </div>
        <div class="admin-modal-actions">
          <button type="button" class="btn btn-outline btn-sm" id="cf-cancel">Cancel</button>
          <button type="submit" class="btn btn-primary btn-sm">${existing ? "Save Category" : "Create Category"}</button>
        </div>
      </form>
      `
    );

    const nameInp = document.getElementById("cf-name");
    const slugInp = document.getElementById("cf-slug");
    if (!existing) {
      nameInp.addEventListener("input", () => {
        slugInp.value = slugify(nameInp.value);
      });
    }
    document.getElementById("cf-cancel").addEventListener("click", closeModal);
    document.getElementById("adm-cat-form").addEventListener("submit", (e) => {
      e.preventDefault();
      const s = Store.getAll();
      const name = nameInp.value.trim();
      const slug = slugify(slugInp.value || name);
      if (!name || !slug) return;
      if (s.categories.some((item) => item.slug === slug && item.slug !== c.slug)) {
        showToast("Another category already uses this slug.", "error");
        return;
      }

      const payload = {
        name,
        slug,
        image: document.getElementById("cf-image").value.trim(),
        description: document.getElementById("cf-desc").value.trim(),
      };

      if (existing) {
        s.categories = s.categories.map((item) => (item.slug === existing.slug ? payload : item));
        if (existing.slug !== slug) {
          s.products.forEach((p) => {
            if (p.category === existing.slug) p.category = slug;
          });
        }
        showToast("Category updated.");
      } else {
        s.categories.push(payload);
        showToast("Category added.");
      }
      Store.saveAll(s);
      closeModal();
      render();
    });
  }

  function renderOrders(store) {
    const filtered =
      orderStatusFilter === "all"
        ? store.orders
        : store.orders.filter((o) => o.status === orderStatusFilter);

    return `
      <div class="admin-filter-row" style="margin-bottom:20px;">
        ${["all", ...ORDER_STATUSES]
          .map(
            (st) =>
              `<button type="button" class="pill ${orderStatusFilter === st ? "active" : ""}" data-ord-filter="${st}" style="text-transform:capitalize;">${st}</button>`
          )
          .join("")}
      </div>

      ${
        filtered.length === 0
          ? '<div class="card"><p class="admin-empty" style="padding:36px;">No orders match this status.</p></div>'
          : `<div style="display:flex;flex-direction:column;gap:14px;">
              ${filtered
                .map(
                  (o) => `
                <article class="card" style="padding:20px;">
                  <div class="admin-order-top">
                    <div>
                      <div style="display:flex;align-items:center;gap:10px;">
                        <strong style="font-family:monospace;font-size:15px;">${escapeHtml(o.order_number)}</strong>
                        <span class="admin-muted">${formatDate(o.created_at)}</span>
                      </div>
                      <p style="margin:6px 0 2px;font-size:14px;">
                        <strong>${escapeHtml(o.customer_name)}</strong> • ${escapeHtml(o.email)} • ${escapeHtml(o.phone)}
                      </p>
                      <p class="admin-muted" style="margin:0;">${escapeHtml(o.address)}, ${escapeHtml(o.city)} — ${escapeHtml(o.postal_code)}</p>
                    </div>
                    <div class="admin-order-controls">
                      <div>
                        <label class="admin-mini-label">Order Status</label>
                        <select class="select" style="padding:6px 10px;font-size:12px;" data-ord-status="${escapeHtml(o.id)}">
                          ${ORDER_STATUSES.map((st) => `<option value="${st}" ${o.status === st ? "selected" : ""}>${st}</option>`).join("")}
                        </select>
                      </div>
                      <div>
                        <label class="admin-mini-label">Payment (${escapeHtml(String(o.payment_method).toUpperCase())})</label>
                        <select class="select" style="padding:6px 10px;font-size:12px;" data-ord-pay="${escapeHtml(o.id)}">
                          ${PAYMENT_STATUSES.map((ps) => `<option value="${ps}" ${o.payment_status === ps ? "selected" : ""}>${ps}</option>`).join("")}
                        </select>
                      </div>
                      <div style="text-align:right;">
                        <span class="admin-mini-label">Total</span>
                        <strong style="font-size:16px;">${formatINR(o.total)}</strong>
                      </div>
                    </div>
                  </div>
                  <div class="admin-order-items">
                    ${(o.items || [])
                      .map(
                        (it) =>
                          `<div class="admin-order-item"><span>${escapeHtml(it.name)} × ${Number(it.qty)}</span><strong>${formatINR(Number(it.price) * Number(it.qty))}</strong></div>`
                      )
                      .join("")}
                  </div>
                </article>`
                )
                .join("")}
            </div>`
      }
    `;
  }

  function renderDiscounts(store) {
    return `
      <div class="card" style="padding:0;overflow:hidden;">
        <div class="admin-table-wrap">
          <table class="admin-table">
            <thead>
              <tr>
                <th>Product</th>
                <th>Regular Price</th>
                <th>Discount Price (₹)</th>
                <th>Discount</th>
                <th>Placement Flags</th>
                <th style="text-align:right;">Action</th>
              </tr>
            </thead>
            <tbody>
              ${store.products
                .map((p) => {
                  const pct = discountPercent(p.price, p.discount_price);
                  return `
                  <tr>
                    <td><strong>${escapeHtml(p.name)}</strong></td>
                    <td>${formatINR(p.price)}</td>
                    <td>
                      <input type="number" min="0" class="input" style="width:120px;padding:6px 10px;font-size:13px;" id="disc-inp-${escapeHtml(p.id)}" value="${p.discount_price ? Number(p.discount_price) : ""}" placeholder="None" />
                    </td>
                    <td>${pct > 0 ? `<span class="admin-pill ok">-${pct}%</span>` : '<span class="admin-muted">—</span>'}</td>
                    <td>
                      <div style="display:flex;flex-wrap:wrap;gap:6px;">
                        <button type="button" class="admin-pill-btn ${p.featured ? "ok" : ""}" data-flag-id="${escapeHtml(p.id)}" data-flag-key="featured">Featured</button>
                        <button type="button" class="admin-pill-btn ${p.trending ? "ok" : ""}" data-flag-id="${escapeHtml(p.id)}" data-flag-key="trending">Trending</button>
                        <button type="button" class="admin-pill-btn ${p.bestseller ? "ok" : ""}" data-flag-id="${escapeHtml(p.id)}" data-flag-key="bestseller">Best Seller</button>
                      </div>
                    </td>
                    <td style="text-align:right;">
                      <button type="button" class="btn btn-primary btn-sm" data-save-disc="${escapeHtml(p.id)}">Save</button>
                    </td>
                  </tr>`;
                })
                .join("")}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  function renderBlog(store) {
    return `
      <div class="card" style="padding:0;overflow:hidden;">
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
            <tbody>
              ${store.blogPosts
                .map(
                  (b) => `
                <tr>
                  <td>
                    <div style="display:flex;align-items:center;gap:12px;">
                      <img src="${escapeHtml(b.image)}" alt="" class="admin-thumb" />
                      <div>
                        <strong>${escapeHtml(b.title)}</strong>
                        <div class="admin-muted">/blog-post.html?slug=${escapeHtml(b.slug)}</div>
                      </div>
                    </div>
                  </td>
                  <td><span class="admin-pill">${escapeHtml(b.category)}</span></td>
                  <td>${escapeHtml(b.author)}</td>
                  <td class="admin-muted">${escapeHtml(b.date)}</td>
                  <td style="text-align:right;white-space:nowrap;">
                    <button type="button" class="btn btn-outline btn-sm" data-edit-blog="${escapeHtml(b.slug)}">Edit</button>
                    <button type="button" class="admin-icon-btn danger" data-del-blog="${escapeHtml(b.slug)}" aria-label="Delete article">✕</button>
                  </td>
                </tr>`
                )
                .join("")}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  function openBlogModal(blogSlug) {
    const store = Store.getAll();
    const existing = blogSlug ? store.blogPosts.find((b) => b.slug === blogSlug) : null;
    const b = existing || {
      slug: "",
      title: "",
      category: "Fashion Tips",
      author: "CartNova Editorial",
      date: new Date().toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" }),
      image: "https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=1200&h=675&fit=crop",
      excerpt: "",
      content: "<p>Write your article body here.</p>",
    };

    openModal(
      existing ? "Edit Blog Article" : "Publish New Article",
      `
      <form id="adm-blog-form" class="admin-form">
        <div>
          <label class="admin-label">Title *</label>
          <input type="text" id="bf-title" required class="input" value="${escapeHtml(b.title)}" />
        </div>
        <div class="grid-2" style="gap:12px;">
          <div>
            <label class="admin-label">Slug *</label>
            <input type="text" id="bf-slug" required class="input" value="${escapeHtml(b.slug)}" />
          </div>
          <div>
            <label class="admin-label">Category *</label>
            <input type="text" id="bf-cat" required class="input" value="${escapeHtml(b.category)}" />
          </div>
        </div>
        <div class="grid-2" style="gap:12px;">
          <div>
            <label class="admin-label">Author *</label>
            <input type="text" id="bf-author" required class="input" value="${escapeHtml(b.author)}" />
          </div>
          <div>
            <label class="admin-label">Cover Image URL *</label>
            <input type="url" id="bf-image" required class="input" value="${escapeHtml(b.image)}" />
          </div>
        </div>
        <div>
          <label class="admin-label">Excerpt *</label>
          <textarea id="bf-excerpt" rows="2" required class="textarea">${escapeHtml(b.excerpt)}</textarea>
        </div>
        <div>
          <label class="admin-label">Article Content (HTML) *</label>
          <textarea id="bf-content" rows="5" required class="textarea">${escapeHtml(b.content)}</textarea>
        </div>
        <div class="admin-modal-actions">
          <button type="button" class="btn btn-outline btn-sm" id="bf-cancel">Cancel</button>
          <button type="submit" class="btn btn-primary btn-sm">${existing ? "Save Article" : "Publish Article"}</button>
        </div>
      </form>
      `
    );

    const titleInp = document.getElementById("bf-title");
    const slugInp = document.getElementById("bf-slug");
    if (!existing) {
      titleInp.addEventListener("input", () => {
        slugInp.value = slugify(titleInp.value);
      });
    }
    document.getElementById("bf-cancel").addEventListener("click", closeModal);
    document.getElementById("adm-blog-form").addEventListener("submit", (e) => {
      e.preventDefault();
      const s = Store.getAll();
      const title = titleInp.value.trim();
      const slug = slugify(slugInp.value || title);
      if (!title || !slug) return;
      if (s.blogPosts.some((item) => item.slug === slug && item.slug !== b.slug)) {
        showToast("Another article already uses this slug.", "error");
        return;
      }

      const payload = {
        slug,
        title,
        category: document.getElementById("bf-cat").value.trim() || "Lifestyle",
        author: document.getElementById("bf-author").value.trim() || "CartNova Editorial",
        date: b.date,
        image: document.getElementById("bf-image").value.trim(),
        excerpt: document.getElementById("bf-excerpt").value.trim(),
        content: document.getElementById("bf-content").value.trim(),
      };

      if (existing) {
        s.blogPosts = s.blogPosts.map((item) => (item.slug === existing.slug ? payload : item));
        showToast("Article updated.");
      } else {
        s.blogPosts.unshift(payload);
        showToast("Article published.");
      }
      Store.saveAll(s);
      closeModal();
      render();
    });
  }

  function renderContacts(store) {
    if (store.contacts.length === 0) {
      return '<div class="card"><p class="admin-empty" style="padding:36px;">No contact form submissions yet.</p></div>';
    }
    return `
      <div style="display:flex;flex-direction:column;gap:12px;">
        ${store.contacts
          .map(
            (m) => `
          <article class="card ${m.is_read ? "" : "admin-unread-card"}" style="padding:18px;">
            <div style="display:flex;flex-wrap:wrap;justify-content:space-between;gap:12px;align-items:flex-start;">
              <div>
                <div style="display:flex;align-items:center;gap:8px;">
                  <strong>${escapeHtml(m.name)}</strong>
                  ${m.is_read ? "" : '<span class="admin-pill ok">New</span>'}
                </div>
                <p class="admin-muted" style="margin:4px 0 0;">
                  ${escapeHtml(m.email)}${m.phone ? " • " + escapeHtml(m.phone) : ""} • ${formatDate(m.created_at)}
                </p>
              </div>
              <div style="display:flex;gap:8px;">
                <button type="button" class="btn btn-outline btn-sm" data-toggle-msg="${escapeHtml(m.id)}">
                  ${m.is_read ? "Mark Unread" : "Mark Read"}
                </button>
                <button type="button" class="admin-icon-btn danger" data-del-msg="${escapeHtml(m.id)}" aria-label="Delete message">✕</button>
              </div>
            </div>
            <p style="margin:12px 0 0;font-size:14px;color:#374151;white-space:pre-wrap;">${escapeHtml(m.message)}</p>
          </article>`
          )
          .join("")}
      </div>
    `;
  }

  function renderCustomers(store) {
    const map = new Map();
    for (const o of store.orders) {
      const key = String(o.email || "").toLowerCase();
      if (!key) continue;
      const prev = map.get(key) || {
        name: o.customer_name,
        email: o.email,
        phone: o.phone,
        city: o.city,
        orders: 0,
        spent: 0,
      };
      prev.orders += 1;
      if (o.status !== "cancelled") prev.spent += Number(o.total || 0);
      map.set(key, prev);
    }
    const customers = Array.from(map.values());

    return `
      <div class="admin-overview-grid">
        <section class="card" style="padding:0;overflow:hidden;">
          <div style="padding:18px 20px;border-bottom:1px solid #e5e7eb;">
            <h2 style="margin:0;font-size:17px;">Customer Orders Directory (${customers.length})</h2>
          </div>
          <div class="admin-table-wrap">
            <table class="admin-table">
              <thead><tr><th>Customer</th><th>City</th><th>Orders</th><th style="text-align:right;">Total Spent</th></tr></thead>
              <tbody>
                ${
                  customers.length === 0
                    ? '<tr><td colspan="4" class="admin-empty" style="padding:28px;">No customer orders yet.</td></tr>'
                    : customers
                        .map(
                          (c) => `
                        <tr>
                          <td><strong>${escapeHtml(c.name)}</strong><div class="admin-muted">${escapeHtml(c.email)}</div></td>
                          <td>${escapeHtml(c.city || "—")}</td>
                          <td>${c.orders}</td>
                          <td style="text-align:right;font-weight:700;">${formatINR(c.spent)}</td>
                        </tr>`
                        )
                        .join("")
                }
              </tbody>
            </table>
          </div>
        </section>

        <section class="card" style="padding:0;overflow:hidden;">
          <div style="padding:18px 20px;border-bottom:1px solid #e5e7eb;">
            <h2 style="margin:0;font-size:17px;">Newsletter Subscribers (${store.subscribers.length})</h2>
          </div>
          <div style="padding:12px 20px;">
            ${
              store.subscribers.length === 0
                ? '<p class="admin-empty">No subscribers yet.</p>'
                : store.subscribers
                    .map(
                      (s) => `
                    <div class="admin-stock-row">
                      <div>
                        <strong style="font-size:13px;">${escapeHtml(s.email)}</strong>
                        <div class="admin-muted">${formatDate(s.created_at)}</div>
                      </div>
                      <button type="button" class="admin-icon-btn danger" data-del-sub="${escapeHtml(s.id)}" aria-label="Remove subscriber">✕</button>
                    </div>`
                    )
                    .join("")
            }
          </div>
        </section>
      </div>
    `;
  }

  function bindTabHandlers() {
    document.querySelectorAll("[data-jump]").forEach((el) => {
      el.addEventListener("click", () => switchTab(el.getAttribute("data-jump")));
    });

    const prodSearch = document.getElementById("adm-prod-search");
    if (prodSearch) {
      prodSearch.addEventListener("input", (e) => {
        productQuery = e.target.value;
        renderContentOnly();
        const nextInp = document.getElementById("adm-prod-search");
        if (nextInp) {
          nextInp.focus();
          nextInp.setSelectionRange(productQuery.length, productQuery.length);
        }
      });
    }

    const prodCat = document.getElementById("adm-prod-cat");
    if (prodCat) {
      prodCat.addEventListener("change", (e) => {
        productCategoryFilter = e.target.value;
        renderContentOnly();
      });
    }

    document.querySelectorAll("[data-toggle-active]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-toggle-active");
        const s = Store.getAll();
        s.products = s.products.map((p) => (p.id === id ? { ...p, active: p.active === false } : p));
        Store.saveAll(s);
        showToast("Product visibility updated.");
        render();
      });
    });

    document.querySelectorAll("[data-edit-prod]").forEach((btn) => {
      btn.addEventListener("click", () => openProductModal(btn.getAttribute("data-edit-prod")));
    });

    document.querySelectorAll("[data-del-prod]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-del-prod");
        if (!confirm("Delete this product from catalog?")) return;
        const s = Store.getAll();
        s.products = s.products.filter((p) => p.id !== id);
        Store.saveAll(s);
        showToast("Product deleted.");
        render();
      });
    });

    document.querySelectorAll("[data-edit-cat]").forEach((btn) => {
      btn.addEventListener("click", () => openCategoryModal(btn.getAttribute("data-edit-cat")));
    });

    document.querySelectorAll("[data-del-cat]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const slug = btn.getAttribute("data-del-cat");
        if (!confirm("Delete this category?")) return;
        const s = Store.getAll();
        s.categories = s.categories.filter((c) => c.slug !== slug);
        Store.saveAll(s);
        showToast("Category deleted.");
        render();
      });
    });

    document.querySelectorAll("[data-ord-filter]").forEach((btn) => {
      btn.addEventListener("click", () => {
        orderStatusFilter = btn.getAttribute("data-ord-filter");
        renderContentOnly();
      });
    });

    document.querySelectorAll("[data-ord-status]").forEach((sel) => {
      sel.addEventListener("change", (e) => {
        const id = sel.getAttribute("data-ord-status");
        const s = Store.getAll();
        s.orders = s.orders.map((o) => (o.id === id ? { ...o, status: e.target.value } : o));
        Store.saveAll(s);
        showToast("Order status updated.");
        render();
      });
    });

    document.querySelectorAll("[data-ord-pay]").forEach((sel) => {
      sel.addEventListener("change", (e) => {
        const id = sel.getAttribute("data-ord-pay");
        const s = Store.getAll();
        s.orders = s.orders.map((o) => (o.id === id ? { ...o, payment_status: e.target.value } : o));
        Store.saveAll(s);
        showToast("Payment status updated.");
        render();
      });
    });

    document.querySelectorAll("[data-flag-id]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-flag-id");
        const key = btn.getAttribute("data-flag-key");
        const s = Store.getAll();
        s.products = s.products.map((p) => (p.id === id ? { ...p, [key]: !p[key] } : p));
        Store.saveAll(s);
        renderContentOnly();
      });
    });

    document.querySelectorAll("[data-save-disc]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-save-disc");
        const inp = document.getElementById("disc-inp-" + id);
        const raw = inp ? inp.value.trim() : "";
        const val = raw ? Number(raw) : null;
        const s = Store.getAll();
        const target = s.products.find((p) => p.id === id);
        if (!target) return;
        if (val !== null && (Number.isNaN(val) || val <= 0 || val >= target.price)) {
          showToast("Discount price must be greater than 0 and less than regular price.", "error");
          return;
        }
        target.discount_price = val;
        Store.saveAll(s);
        showToast("Offer updated for " + target.name);
        renderContentOnly();
      });
    });

    document.querySelectorAll("[data-edit-blog]").forEach((btn) => {
      btn.addEventListener("click", () => openBlogModal(btn.getAttribute("data-edit-blog")));
    });

    document.querySelectorAll("[data-del-blog]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const slug = btn.getAttribute("data-del-blog");
        if (!confirm("Delete this blog post?")) return;
        const s = Store.getAll();
        s.blogPosts = s.blogPosts.filter((b) => b.slug !== slug);
        Store.saveAll(s);
        showToast("Article deleted.");
        render();
      });
    });

    document.querySelectorAll("[data-toggle-msg]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-toggle-msg");
        const s = Store.getAll();
        s.contacts = s.contacts.map((m) => (m.id === id ? { ...m, is_read: !m.is_read } : m));
        Store.saveAll(s);
        render();
      });
    });

    document.querySelectorAll("[data-del-msg]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-del-msg");
        if (!confirm("Delete this inquiry?")) return;
        const s = Store.getAll();
        s.contacts = s.contacts.filter((m) => m.id !== id);
        Store.saveAll(s);
        showToast("Message deleted.");
        render();
      });
    });

    document.querySelectorAll("[data-del-sub]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-del-sub");
        const s = Store.getAll();
        s.subscribers = s.subscribers.filter((sub) => sub.id !== id);
        Store.saveAll(s);
        showToast("Subscriber removed.");
        render();
      });
    });
  }

  function renderContentOnly() {
    const store = Store.getAll();
    const contentHost = document.getElementById("admin-content");
    if (activeTab === "overview") contentHost.innerHTML = renderOverview(store);
    else if (activeTab === "products") contentHost.innerHTML = renderProducts(store);
    else if (activeTab === "categories") contentHost.innerHTML = renderCategories(store);
    else if (activeTab === "orders") contentHost.innerHTML = renderOrders(store);
    else if (activeTab === "discounts") contentHost.innerHTML = renderDiscounts(store);
    else if (activeTab === "blog") contentHost.innerHTML = renderBlog(store);
    else if (activeTab === "contacts") contentHost.innerHTML = renderContacts(store);
    else if (activeTab === "customers") contentHost.innerHTML = renderCustomers(store);
    bindTabHandlers();
  }

  function renderTopbarActions() {
    const host = document.getElementById("admin-topbar-actions");
    if (activeTab === "products") {
      host.innerHTML = '<button type="button" id="adm-add-prod" class="btn btn-primary btn-sm">+ Add Product</button>';
      document.getElementById("adm-add-prod").addEventListener("click", () => openProductModal(null));
    } else if (activeTab === "categories") {
      host.innerHTML = '<button type="button" id="adm-add-cat" class="btn btn-primary btn-sm">+ Add Category</button>';
      document.getElementById("adm-add-cat").addEventListener("click", () => openCategoryModal(null));
    } else if (activeTab === "blog") {
      host.innerHTML = '<button type="button" id="adm-add-blog" class="btn btn-primary btn-sm">+ New Article</button>';
      document.getElementById("adm-add-blog").addEventListener("click", () => openBlogModal(null));
    } else {
      host.innerHTML = '<a href="shop.html" class="btn btn-outline btn-sm">View Storefront →</a>';
    }
  }

  function render() {
    const store = Store.getAll();
    const meta = TABS.find((t) => t.id === activeTab) || TABS[0];
    document.getElementById("admin-page-title").textContent = meta.title;
    document.getElementById("admin-page-subtitle").textContent = meta.subtitle;
    renderNav(store);
    renderTopbarActions();
    renderContentOnly();
  }

  render();
})();
