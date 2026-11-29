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

// ── INIT ON DOM READY ─────────────────────────
document.addEventListener("DOMContentLoaded", () => {
  const phoneDigits = CONFIG.whatsappNumber.replace(/\D/g, "");
  const phoneText = phoneDigits.startsWith("27") && phoneDigits.length === 11
    ? `+27 ${phoneDigits.slice(2, 4)} ${phoneDigits.slice(4, 7)} ${phoneDigits.slice(7)}`
    : `+${phoneDigits}`;
  document.querySelectorAll("[data-store-phone]").forEach(link => {
    link.href = `tel:+${phoneDigits}`;
    const label = link.querySelector("[data-store-phone-text]");
    if (label) label.textContent = phoneText;
  });
  document.querySelectorAll("[data-store-whatsapp]").forEach(link => {
    link.href = `https://wa.me/${CONFIG.whatsappNumber}`;
  });

  document.querySelectorAll(".nav-menu-toggle").forEach(button => {
    button.addEventListener("click", () => {
      const menu = document.getElementById(button.getAttribute("aria-controls"));
      const isOpen = menu?.classList.toggle("open") || false;
      button.setAttribute("aria-expanded", String(isOpen));
      button.setAttribute("aria-label", isOpen ? "Close navigation menu" : "Open navigation menu");
    });
  });

  const closeNavigationMenus = () => {
    document.querySelectorAll(".nav-menu-toggle").forEach(button => {
      const menu = document.getElementById(button.getAttribute("aria-controls"));
      menu?.classList.remove("open");
      button.setAttribute("aria-expanded", "false");
      button.setAttribute("aria-label", "Open navigation menu");
    });
  };
  document.addEventListener("click", event => {
    if (!event.target.closest("nav")) closeNavigationMenus();
  });
  document.addEventListener("keydown", event => {
    if (event.key === "Escape") closeNavigationMenus();
  });

  initSpecialsPopup();

  // Mark active nav link
  const path = window.location.pathname;
  document.querySelectorAll(".nav-links a").forEach(a => {
    if (a.getAttribute("href") && path.includes(a.getAttribute("href").replace("./", ""))) {
      a.classList.add("active");
    }
  });
});
