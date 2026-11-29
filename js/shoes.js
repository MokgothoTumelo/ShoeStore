// =============================================
//   Cart logic | Product helpers | WhatsApp order
// =============================================

// ── CONFIG ──────────────────────────────────
const CONFIG = {
  storeName:     "Sole & Soul",
  whatsappNumber: "27673666047",   // ← change to your number (no + or spaces)
  currency:      "R",
};

// ── PRODUCT STORE ───────────────────────────
// Products are stored in localStorage so management page can add/edit them
const SAMPLE_PRODUCTS = [
  {
    id: "p001",
    name: "Terra Drift Runner",
    category: "Running",
    description: "Cushioned sole with earthy suede upper.",
    price: 1290,
    originalPrice: 1599,
    sizes: ["5","6","7","8","9","10"],
    gender: "Unisex",
    image: "https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=600&q=80",
    badge: "Sale",
    active: true,
  },
  {
    id: "p002",
    name: "Canyon Lace-Up",
    category: "Casual",
    description: "Minimal canvas with natural rubber outsole.",
    price: 890,
    originalPrice: null,
    sizes: ["5","6","7","8","9","10"],
    gender: "Unisex",
    image: "https://images.unsplash.com/photo-1549298916-b41d501d3772?w=600&q=80",
    badge: "New",
    active: true,
  },
  {
    id: "p003",
    name: "Sahara High-Top",
    category: "Lifestyle",
    description: "Premium suede high-top with contrast stitching.",
    price: 1650,
    originalPrice: null,
    sizes: ["5","6","7","8","9","10"],
    gender: "Unisex",
    image: "https://images.unsplash.com/photo-1460353581641-37baddab0fa2?w=600&q=80",
    badge: null,
    active: true,
  },
  {
    id: "p004",
    name: "Clay Court Sneaker",
    category: "Sport",
    description: "Durable outsole for court and street.",
    price: 1099,
    originalPrice: 1299,
    sizes: ["5","6","7","8","9","10"],
    gender: "Unisex",
    image: "https://images.unsplash.com/photo-1595950653106-6c9ebd614d3a?w=600&q=80",
    badge: "Sale",
    active: true,
  },
  {
    id: "p005",
    name: "Ember Slip-On",
    category: "Casual",
    description: "Effortless slip-on in warm tones.",
    price: 750,
    originalPrice: null,
    sizes: ["5","6","7","8","9","10"],
    gender: "Unisex",
    image: "https://images.unsplash.com/photo-1600185365483-26d7a4cc7519?w=600&q=80",
    badge: "New",
    active: true,
  },
  {
    id: "p006",
    name: "Ridge Boot",
    category: "Boots",
    description: "Ankle boot with natural leather and lugged sole.",
    price: 2100,
    originalPrice: null,
    sizes: ["5","6","7","8","9","10"],
    gender: "Unisex",
    image: "https://images.unsplash.com/photo-1542394673-84a5a8c6e3cc?w=600&q=80",
    badge: null,
    active: true,
  },
];

// ── STORAGE HELPERS ──────────────────────────
function getProducts() {
  const saved = localStorage.getItem("ss_products");
  if (saved) {
    const products = JSON.parse(saved);
    if (localStorage.getItem("ss_size_display_v2") !== "true") {
      products.forEach(product => {
        // Convert the six original demo shoes from EU-style sizes to the new
        // demo range. Custom products keep the sizes set in management.
        const sample = SAMPLE_PRODUCTS.some(item => item.id === product.id);
        if (sample && product.sizes?.some(size => Number(size) >= 30)) {
          product.sizes = ["5", "6", "7", "8", "9", "10"];
        }
        if (!product.gender) product.gender = "Unisex";
      });
      localStorage.setItem("ss_size_display_v2", "true");
      localStorage.setItem("ss_products", JSON.stringify(products));
    }
    return products;
  }
  localStorage.setItem("ss_size_display_v2", "true");
  localStorage.setItem("ss_products", JSON.stringify(SAMPLE_PRODUCTS));
  return SAMPLE_PRODUCTS;
}

function saveProducts(products) {
  localStorage.setItem("ss_products", JSON.stringify(products));
  localStorage.setItem("ss_size_display_v2", "true");
}

function isSpecial(product) {
  return Boolean(product?.specialActive);
}

function getProductPrice(product) {
  const specialPrice = Number(product?.specialPrice);
  const regularPrice = Number(product?.price || 0);
  if (!isSpecial(product)) return regularPrice;
  if (Number.isFinite(specialPrice) && specialPrice > 0) return specialPrice;
  const discount = Number(product?.specialDiscount);
  return Number.isFinite(discount) && discount > 0 && discount < 100
    ? Math.round(regularPrice * (1 - discount / 100) * 100) / 100
    : regularPrice;
}

function getSpecialProducts() {
  return getProducts().filter(product => product.active && isSpecial(product));
}

function getSpecialHeadline(product) {
  if (product.specialOffer?.trim()) return product.specialOffer.trim();
  if (Number(product.specialDiscount) > 0) return `${Number(product.specialDiscount)}% OFF`;
  const specialPrice = getProductPrice(product);
  const regularPrice = Number(product.price || 0);
  if (specialPrice < regularPrice && regularPrice > 0) {
    const percent = Math.round((1 - specialPrice / regularPrice) * 100);
    return `${percent}% OFF`;
  }
  return "Special offer";
}

function getCart() {
  const saved = localStorage.getItem("ss_cart");
  return saved ? JSON.parse(saved) : [];
}

function saveCart(cart) {
  localStorage.setItem("ss_cart", JSON.stringify(cart));
}

function getOrders() {
  const saved = localStorage.getItem("ss_orders");
  return saved ? JSON.parse(saved) : [];
}

function saveOrders(orders) {
  localStorage.setItem("ss_orders", JSON.stringify(orders));
}

// Escape all values that are rendered into HTML. Product data is editable in
// this demo and must be treated as untrusted even when it comes from storage.
function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[char]);
}

// ── ORDER NUMBER GENERATOR ───────────────────
function generateOrderNumber() {
  const prefix = "SS";
  const timestamp = Date.now().toString(36).toUpperCase().slice(-4);
  const random = Math.random().toString(36).toUpperCase().slice(2, 6);
  return `${prefix}-${timestamp}${random}`;
}

// ── CART LOGIC ───────────────────────────────
function addToCart(productId, size) {
  if (!size) { showToast("Please select a size first!"); return; }
  const cart = getCart();
  const existing = cart.find(i => i.productId === productId && i.size === size);
  if (existing) {
    existing.qty += 1;
  } else {
    cart.push({ productId, size, qty: 1 });
  }
  saveCart(cart);
  updateCartUI();
  showToast("Added to cart ✓");
}

function removeFromCart(productId, size) {
  let cart = getCart();
  cart = cart.filter(i => !(i.productId === productId && i.size === size));
  saveCart(cart);
  updateCartUI();
  renderCartItems();
}

function changeQty(productId, size, delta) {
  const cart = getCart();
  const item = cart.find(i => i.productId === productId && i.size === size);
  if (!item) return;
  item.qty = Math.max(1, item.qty + delta);
  saveCart(cart);
  updateCartUI();
  renderCartItems();
}

function getCartTotal() {
  const cart = getCart();
  const products = getProducts();
  return cart.reduce((sum, item) => {
    const p = products.find(p => p.id === item.productId);
    return p ? sum + getProductPrice(p) * item.qty : sum;
  }, 0);
}

function getCartCount() {
  return getCart().reduce((sum, item) => sum + item.qty, 0);
}

// ── CART UI ──────────────────────────────────
function updateCartUI() {
  const count = getCartCount();
  document.querySelectorAll(".cart-count").forEach(el => {
    el.textContent = count;
    el.style.display = count > 0 ? "flex" : "none";
  });
}

function openCart() {
  const overlay = document.getElementById("cart-overlay");
  const sidebar = document.getElementById("cart-sidebar");
  if (!overlay || !sidebar) return;
  overlay.classList.add("open");
  sidebar.classList.add("open");
  document.body.classList.add("cart-open");
  document.getElementById("cart-btn")?.setAttribute("aria-expanded", "true");
  document.addEventListener("keydown", handleCartEscape);
  setTimeout(() => document.getElementById("cart-close")?.focus(), 0);
  renderCartItems();
}

function closeCart() {
  document.getElementById("cart-overlay")?.classList.remove("open");
  document.getElementById("cart-sidebar")?.classList.remove("open");
  document.body.classList.remove("cart-open");
  document.getElementById("cart-btn")?.setAttribute("aria-expanded", "false");
  document.removeEventListener("keydown", handleCartEscape);
  document.getElementById("cart-btn")?.focus();
}

function handleCartEscape(event) {
  if (event.key === "Escape") closeCart();
}

function renderCartItems() {
  const container = document.getElementById("cart-items");
  if (!container) return;

  const cart = getCart();
  const products = getProducts();

  if (cart.length === 0) {
    container.innerHTML = `
      <div class="cart-empty">
        <div style="font-size:3rem">👟</div>
        <p>Your cart is empty.</p>
      </div>`;
    document.getElementById("cart-subtotal-amount").textContent = `${CONFIG.currency}0`;
    return;
  }

  container.innerHTML = cart.map(item => {
    const p = products.find(p => p.id === item.productId);
    if (!p) return "";
    return `
      <div class="cart-item">
        <img class="cart-item-img" src="${escapeHtml(p.image)}" alt="${escapeHtml(p.name)}">
        <div class="cart-item-info">
          <div class="cart-item-name">${escapeHtml(p.name)}</div>
          <div class="cart-item-size">Size ${escapeHtml(item.size)}</div>
          <div class="cart-item-price">${CONFIG.currency}${(getProductPrice(p) * item.qty).toLocaleString()}</div>
        </div>
        <div class="cart-item-qty">
          <button class="qty-btn" data-cart-action="decrease" data-product-id="${escapeHtml(item.productId)}" data-size="${escapeHtml(item.size)}" aria-label="Decrease quantity">−</button>
          <span>${item.qty}</span>
          <button class="qty-btn" data-cart-action="increase" data-product-id="${escapeHtml(item.productId)}" data-size="${escapeHtml(item.size)}" aria-label="Increase quantity">+</button>
          <button class="qty-btn" data-cart-action="remove" data-product-id="${escapeHtml(item.productId)}" data-size="${escapeHtml(item.size)}" style="color:#C0392B" aria-label="Remove item">✕</button>
        </div>
      </div>`;
  }).join("");

  document.getElementById("cart-subtotal-amount").textContent =
    `${CONFIG.currency}${getCartTotal().toLocaleString()}`;
}

// ── WHATSAPP ORDER ────────────────────────────
function sendWhatsAppOrder() {
  const cart = getCart();
  if (cart.length === 0) { showToast("Your cart is empty!"); return; }

  const products = getProducts();
  const orderNumber = generateOrderNumber();
  const orderDate = new Date().toLocaleDateString("en-ZA", {
    day: "2-digit", month: "short", year: "numeric"
  });

  let lines = cart.map(item => {
    const p = products.find(p => p.id === item.productId);
    if (!p) return "";
    return `  • ${p.name} | Size: ${item.size} | Qty: ${item.qty} | ${CONFIG.currency}${(getProductPrice(p) * item.qty).toLocaleString()}`;
  }).filter(Boolean);

  const message =
    `*New Order from ${CONFIG.storeName}*\n` +
    `Order No: *${orderNumber}*\n` +
    `Date: ${orderDate}\n\n` +
    `*Items Ordered:*\n${lines.join("\n")}\n\n` +
    `*Total: ${CONFIG.currency}${getCartTotal().toLocaleString()}*\n\n` +
    `Please confirm availability and provide payment details. Thank you!`;

  const url = `https://wa.me/${CONFIG.whatsappNumber}?text=${encodeURIComponent(message)}`;
  const orderWindow = window.open(url, "_blank");
  if (!orderWindow) {
    showToast("WhatsApp could not be opened. Allow pop-ups and try again.");
    return;
  }
  orderWindow.opener = null;
  const orders = getOrders();
  orders.unshift({
    id: orderNumber,
    date: orderDate,
    items: cart.map(item => {
      const p = products.find(p => p.id === item.productId);
      return `${p?.name} (sz${item.size} x${item.qty})`;
    }).join(", "),
    total: getCartTotal(),
    status: "open",
  });
  saveOrders(orders);
  showToast("WhatsApp opened. Your cart is saved until you remove its items.");
}

// ── PRODUCT CARD RENDERER ─────────────────────
function renderProductCard(product) {
  const displayPrice = getProductPrice(product);
  const comparePrice = isSpecial(product) && displayPrice < Number(product.price)
    ? Number(product.price)
    : Number(product.originalPrice || 0);
  const originalPrice = comparePrice > displayPrice
    ? `<span>${CONFIG.currency}${comparePrice.toLocaleString()}</span>`
    : "";
  const badge = isSpecial(product) || product.badge
    ? `<div class="product-badge">${isSpecial(product) ? "Special" : escapeHtml(product.badge)}</div>`
    : "";
  const offer = isSpecial(product) && product.specialOffer
    ? `<div class="product-promo">${escapeHtml(product.specialOffer)}</div>`
    : "";
  const sizes = product.sizes.map(s =>
    `<button class="size-btn" data-size="${escapeHtml(s)}" aria-pressed="false">${escapeHtml(s)}</button>`
  ).join("");

  return `
    <div class="product-card" data-id="${escapeHtml(product.id)}">
      <div class="product-img-wrap">
        <img src="${escapeHtml(product.image)}" alt="${escapeHtml(product.name)}" loading="lazy">
        ${badge}
      </div>
      <div class="product-info">
        <div class="product-category">${escapeHtml(product.category)}</div>
        <div class="product-name">${escapeHtml(product.name)}</div>
        <div class="product-desc">${escapeHtml(product.description)}</div>
        ${offer}
        <div class="product-sizes">${sizes}</div>
        <div class="product-footer">
          <div class="product-price">${originalPrice}${CONFIG.currency}${displayPrice.toLocaleString()}</div>
          <button class="add-to-cart-btn">Add to Cart</button>
        </div>
      </div>
    </div>`;
}

function selectSize(btn, productId) {
  const card = btn.closest(".product-card");
  card.querySelectorAll(".size-btn").forEach(b => b.classList.remove("selected"));
  btn.classList.add("selected");
  card.querySelectorAll(".size-btn").forEach(b => b.setAttribute("aria-pressed", String(b === btn)));
}

function addToCartFromCard(productId) {
  const card = document.querySelector(`.product-card[data-id="${productId}"]`);
  const selected = card?.querySelector(".size-btn.selected");
  addToCart(productId, selected?.textContent?.trim() || null);
}

// ── SPECIAL OFFERS ───────────────────────────
function setupSpecialsBanner(container) {
  const products = getSpecialProducts();
  if (!container || products.length === 0) return;

  container.innerHTML = `
    <section class="specials-banner" aria-label="Special offers">
      <img class="specials-banner-image" alt="">
      <div class="specials-banner-shade"></div>
      <button class="specials-banner-arrow previous" type="button" aria-label="Previous offer">‹</button>
      <div class="specials-banner-copy" aria-live="polite">
        <span class="specials-banner-kicker">Special offer</span>
        <h2 class="specials-banner-title"></h2>
        <p class="specials-banner-message"></p>
      </div>
      <button class="specials-banner-arrow next" type="button" aria-label="Next offer">›</button>
      <div class="specials-banner-dots" aria-label="Offer slides"></div>
    </section>`;

  let currentIndex = 0;
  const banner = container.querySelector(".specials-banner");
  const image = banner.querySelector(".specials-banner-image");
  const title = banner.querySelector(".specials-banner-title");
  const message = banner.querySelector(".specials-banner-message");
  const dots = banner.querySelector(".specials-banner-dots");

  function show(index) {
    currentIndex = (index + products.length) % products.length;
    const product = products[currentIndex];
    image.src = product.image;
    image.alt = product.name;
    title.textContent = getSpecialHeadline(product);
    message.textContent = product.specialDescription || product.name;
    dots.querySelectorAll("button").forEach((dot, dotIndex) => {
      dot.classList.toggle("active", dotIndex === currentIndex);
      dot.setAttribute("aria-current", String(dotIndex === currentIndex));
    });
  }

  dots.innerHTML = products.map((product, index) =>
    `<button type="button" aria-label="Show offer ${index + 1}: ${escapeHtml(product.name)}"></button>`
  ).join("");
  banner.querySelector(".previous").addEventListener("click", () => show(currentIndex - 1));
  banner.querySelector(".next").addEventListener("click", () => show(currentIndex + 1));
  dots.addEventListener("click", event => {
    const button = event.target.closest("button");
    if (button) show([...dots.children].indexOf(button));
  });
  show(0);

  let timer = null;
  const stop = () => clearInterval(timer);
  const start = () => {
    stop();
    if (products.length > 1) timer = setInterval(() => show(currentIndex + 1), 5000);
  };
  if (products.length > 1) {
    banner.addEventListener("mouseenter", stop);
    banner.addEventListener("mouseleave", start);
    start();
  } else {
    banner.querySelectorAll(".specials-banner-arrow, .specials-banner-dots").forEach(el => el.remove());
  }
  return stop;
}

function initSpecialsPopup() {
  const path = window.location.pathname.toLowerCase();
  if (!path.endsWith("index.html") && !path.endsWith("menu.html") && path !== "/") return;
  const products = getSpecialProducts();
  if (products.length === 0) return;

  const now = new Date();
  const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
  if (localStorage.getItem("ss_specials_popup_date") === today) return;
  localStorage.setItem("ss_specials_popup_date", today);

  const overlay = document.createElement("div");
  overlay.className = "specials-popup-overlay";
  overlay.innerHTML = `
    <section class="specials-popup" role="dialog" aria-modal="true" aria-labelledby="specials-popup-title">
      <button class="specials-popup-close" type="button" aria-label="Close special offers">×</button>
      <h2 id="specials-popup-title">Don't miss these specials</h2>
      <div id="popup-specials-banner"></div>
      <div class="specials-popup-products">${products.slice(0, 4).map(renderProductCard).join("")}</div>
      <a class="specials-view-all" href="specials.html">View Specials</a>
    </section>`;
  document.body.appendChild(overlay);

  const stopBanner = setupSpecialsBanner(overlay.querySelector("#popup-specials-banner"));
  const escapeToClose = event => {
    if (event.key === "Escape" && document.body.contains(overlay)) close();
  };
  const close = () => {
    document.removeEventListener("keydown", escapeToClose);
    stopBanner?.();
    overlay.remove();
  };
  overlay.querySelector(".specials-popup-close").addEventListener("click", close);
  overlay.addEventListener("click", event => { if (event.target === overlay) close(); });
  document.addEventListener("keydown", escapeToClose);
  setTimeout(() => overlay.querySelector(".specials-popup-close")?.focus(), 0);
}

function renderSpecialsPage() {
  const grid = document.getElementById("specials-grid");
  if (!grid) return;
  const products = getSpecialProducts();
  grid.innerHTML = products.map(renderProductCard).join("");
  document.getElementById("specials-empty").style.display = products.length ? "none" : "block";
  setupSpecialsBanner(document.getElementById("specials-page-banner"));
}

// ── TOAST ────────────────────────────────────
function showToast(msg) {
  let toast = document.getElementById("toast");
  if (!toast) {
    toast = document.createElement("div");
    toast.id = "toast";
    toast.className = "toast";
    document.body.appendChild(toast);
  }
  toast.textContent = msg;
  toast.classList.add("show");
  clearTimeout(toast._timer);
  toast._timer = setTimeout(() => toast.classList.remove("show"), 2800);
}

// ── INIT ON DOM READY ─────────────────────────
document.addEventListener("DOMContentLoaded", () => {
  updateCartUI();

  document.querySelectorAll(".nav-menu-toggle").forEach(button => {
    button.addEventListener("click", () => {
      const menu = document.getElementById(button.getAttribute("aria-controls"));
      const isOpen = menu?.classList.toggle("open") || false;
      button.setAttribute("aria-expanded", String(isOpen));
    });
  });

  // Cart open/close
  document.getElementById("cart-btn")?.addEventListener("click", openCart);
  document.getElementById("cart-overlay")?.addEventListener("click", closeCart);
  document.getElementById("cart-close")?.addEventListener("click", closeCart);
  const cartSidebar = document.getElementById("cart-sidebar");
  let touchStartX = 0;
  let touchStartY = 0;
  cartSidebar?.addEventListener("touchstart", event => {
    touchStartX = event.changedTouches[0].screenX;
    touchStartY = event.changedTouches[0].screenY;
  }, { passive: true });
  cartSidebar?.addEventListener("touchend", event => {
    const deltaX = event.changedTouches[0].screenX - touchStartX;
    const deltaY = event.changedTouches[0].screenY - touchStartY;
    if (deltaX > 90 && Math.abs(deltaX) > Math.abs(deltaY) * 1.3) closeCart();
  }, { passive: true });
  document.getElementById("whatsapp-order-btn")?.addEventListener("click", sendWhatsAppOrder);
  initSpecialsPopup();

  document.addEventListener("click", event => {
    const sizeButton = event.target.closest(".size-btn");
    if (sizeButton) {
      selectSize(sizeButton, sizeButton.closest(".product-card")?.dataset.id);
      return;
    }
    const addButton = event.target.closest(".add-to-cart-btn");
    if (addButton) {
      const card = addButton.closest(".product-card");
      addToCart(card?.dataset.id, card?.querySelector(".size-btn.selected")?.dataset.size || null);
      return;
    }
    const cartButton = event.target.closest("[data-cart-action]");
    if (!cartButton) return;
    const { productId, size, cartAction } = cartButton.dataset;
    if (cartAction === "remove") removeFromCart(productId, size);
    else changeQty(productId, size, cartAction === "increase" ? 1 : -1);
  });

  // Mark active nav link
  const path = window.location.pathname;
  document.querySelectorAll(".nav-links a").forEach(a => {
    if (a.getAttribute("href") && path.includes(a.getAttribute("href").replace("./", ""))) {
      a.classList.add("active");
    }
  });
});
