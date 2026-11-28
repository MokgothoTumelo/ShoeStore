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
    return p ? sum + p.price * item.qty : sum;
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
  document.getElementById("cart-overlay")?.classList.add("open");
  document.getElementById("cart-sidebar")?.classList.add("open");
  renderCartItems();
}

function closeCart() {
  document.getElementById("cart-overlay")?.classList.remove("open");
  document.getElementById("cart-sidebar")?.classList.remove("open");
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
          <div class="cart-item-price">${CONFIG.currency}${(p.price * item.qty).toLocaleString()}</div>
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
    return `  • ${p.name} | Size: ${item.size} | Qty: ${item.qty} | ${CONFIG.currency}${(p.price * item.qty).toLocaleString()}`;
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
  const originalPrice = product.originalPrice
    ? `<span>${CONFIG.currency}${product.originalPrice.toLocaleString()}</span>`
    : "";
  const badge = product.badge
    ? `<div class="product-badge">${escapeHtml(product.badge)}</div>`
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
        <div class="product-sizes">${sizes}</div>
        <div class="product-footer">
          <div class="product-price">${originalPrice}${CONFIG.currency}${product.price.toLocaleString()}</div>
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
  document.getElementById("whatsapp-order-btn")?.addEventListener("click", sendWhatsAppOrder);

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
