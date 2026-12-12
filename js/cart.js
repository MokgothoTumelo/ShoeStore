// Sole & Soul cart: storage, drawer UI, quantity controls and WhatsApp order.

function getCart() {
  const saved = localStorage.getItem("ss_cart");
  if (!saved) return [];
  try {
    return JSON.parse(saved).filter(item => item && item.productId && item.size && Number(item.qty) > 0);
  } catch {
    return [];
  }
}

function saveCart(cart) {
  localStorage.setItem("ss_cart", JSON.stringify(cart));
}

function generateOrderNumber() {
  const timestamp = Date.now().toString(36).toUpperCase().slice(-4);
  const random = Math.random().toString(36).toUpperCase().slice(2, 6);
  return `SS-${timestamp}${random}`;
}

function cartMoney(value) {
  return `${CONFIG.currency}${Number(value || 0).toLocaleString("en-ZA", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function getCartCount() {
  return getCart().reduce((total, item) => total + Number(item.qty), 0);
}

function getCartTotal() {
  const products = getProducts();
  return getCart().reduce((total, item) => {
    const product = products.find(candidate => candidate.id === item.productId);
    return product ? total + getProductPrice(product) * Number(item.qty) : total;
  }, 0);
}

function updateCartUI() {
  const count = getCartCount();
  document.querySelectorAll(".cart-count").forEach(badge => {
    badge.textContent = count;
    badge.style.display = count > 0 ? "inline-flex" : "none";
  });
  const countLabel = document.getElementById("cart-items-count");
  if (countLabel) countLabel.textContent = `${count} ${count === 1 ? "item" : "items"}`;
}

function addToCart(productId, size) {
  if (!size) {
    showCartToast("Choose a size before adding this shoe.");
    return;
  }
  const cart = getCart();
  const existing = cart.find(item => item.productId === productId && item.size === size);
  if (existing) existing.qty += 1;
  else cart.push({ productId, size, qty: 1 });
  saveCart(cart);
  updateCartUI();
  renderCartItems();
  openCart();
}

function removeFromCart(productId, size) {
  saveCart(getCart().filter(item => !(item.productId === productId && item.size === size)));
  updateCartUI();
  renderCartItems();
}

function changeCartQuantity(productId, size, change) {
  const cart = getCart();
  const item = cart.find(entry => entry.productId === productId && entry.size === size);
  if (!item) return;
  item.qty = Number(item.qty) + change;
  if (item.qty <= 0) {
    removeFromCart(productId, size);
    return;
  }
  saveCart(cart);
  updateCartUI();
  renderCartItems();
}

function renderCartItems() {
  const container = document.getElementById("cart-items");
  if (!container) return;

  const products = getProducts();
  const cart = getCart().filter(item => products.some(product => product.id === item.productId));
  const empty = cart.length === 0;
  const orderButton = document.getElementById("whatsapp-order-btn");
  const emptyState = document.getElementById("cart-empty");
  const itemList = document.getElementById("cart-item-list");

  emptyState.hidden = !empty;
  itemList.hidden = empty;
  orderButton.disabled = empty;
  if (empty) itemList.innerHTML = "";
  else {
    itemList.innerHTML = cart.map(item => {
      const product = products.find(candidate => candidate.id === item.productId);
      const price = getProductPrice(product);
      return `
        <article class="cart-item">
          <img class="cart-item-image" src="${escapeHtml(product.image)}" alt="${escapeHtml(product.name)}" onerror="this.classList.add('image-unavailable')">
          <div class="cart-item-content">
            <div class="cart-item-heading">
              <div>
                <h3 class="cart-item-name">${escapeHtml(product.name)}</h3>
                <p class="cart-item-size">Size ${escapeHtml(item.size)}</p>
              </div>
              <button class="cart-remove" type="button" data-cart-action="remove" data-product-id="${escapeHtml(item.productId)}" data-size="${escapeHtml(item.size)}" aria-label="Remove ${escapeHtml(product.name)} from cart">Remove</button>
            </div>
            <div class="cart-item-bottom">
              <div class="cart-quantity" aria-label="Quantity controls">
                <button type="button" data-cart-action="decrease" data-product-id="${escapeHtml(item.productId)}" data-size="${escapeHtml(item.size)}" aria-label="Decrease ${escapeHtml(product.name)} quantity">−</button>
                <output aria-live="polite">${Number(item.qty)}</output>
                <button type="button" data-cart-action="increase" data-product-id="${escapeHtml(item.productId)}" data-size="${escapeHtml(item.size)}" aria-label="Increase ${escapeHtml(product.name)} quantity">+</button>
              </div>
              <div class="cart-line-total">${cartMoney(price * Number(item.qty))}</div>
            </div>
            <p class="cart-unit-price">${cartMoney(price)} each</p>
          </div>
        </article>`;
    }).join("");
  }

  document.getElementById("cart-subtotal-amount").textContent = cartMoney(getCartTotal());
  updateCartUI();
}

let cartCloseTimer = null;

function openCart() {
  const overlay = document.getElementById("cart-overlay");
  const drawer = document.getElementById("cart-sidebar");
  if (!overlay || !drawer || drawer.classList.contains("open")) return;
  window.clearTimeout(cartCloseTimer);
  overlay.hidden = false;
  drawer.setAttribute("aria-hidden", "false");
  requestAnimationFrame(() => {
    overlay.classList.add("open");
    drawer.classList.add("open");
  });
  document.body.classList.add("cart-open");
  document.getElementById("cart-btn")?.setAttribute("aria-expanded", "true");
  renderCartItems();
  document.addEventListener("keydown", handleCartKeydown);
  window.setTimeout(() => document.getElementById("cart-close")?.focus(), 50);
}

function closeCart() {
  const overlay = document.getElementById("cart-overlay");
  const drawer = document.getElementById("cart-sidebar");
  if (!drawer?.classList.contains("open")) return;
  overlay.classList.remove("open");
  drawer.classList.remove("open");
  drawer.setAttribute("aria-hidden", "true");
  document.body.classList.remove("cart-open");
  document.getElementById("cart-btn")?.setAttribute("aria-expanded", "false");
  document.removeEventListener("keydown", handleCartKeydown);
  window.clearTimeout(cartCloseTimer);
  cartCloseTimer = window.setTimeout(() => { overlay.hidden = true; }, 320);
  document.getElementById("cart-btn")?.focus();
}

function handleCartKeydown(event) {
  if (event.key === "Escape") {
    closeCart();
    return;
  }
  if (event.key !== "Tab") return;
  const drawer = document.getElementById("cart-sidebar");
  const focusable = [...drawer.querySelectorAll('button:not([disabled]), a[href], [tabindex="0"]')];
  if (!focusable.length) return;
  const first = focusable[0];
  const last = focusable[focusable.length - 1];
  if (event.shiftKey && document.activeElement === first) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault();
    first.focus();
  }
}

function showCartToast(message) {
  let toast = document.getElementById("cart-toast");
  if (!toast) {
    toast = document.createElement("div");
    toast.id = "cart-toast";
    toast.className = "cart-toast";
    toast.setAttribute("role", "status");
    document.body.appendChild(toast);
  }
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(toast._timer);
  toast._timer = window.setTimeout(() => toast.classList.remove("show"), 2400);
}

function sendWhatsAppOrder() {
  const cart = getCart();
  if (!cart.length) return;
  const products = getProducts();
  const orderNumber = generateOrderNumber();
  const orderDate = new Date().toLocaleDateString("en-ZA", {
    day: "2-digit", month: "short", year: "numeric",
  });
  const lines = cart.map(item => {
    const product = products.find(candidate => candidate.id === item.productId);
    if (!product) return "";
    return `- ${product.name} | Size ${item.size} | Qty ${item.qty} | ${cartMoney(getProductPrice(product) * item.qty)}`;
  }).filter(Boolean);
  const message =
    `*New Order from ${CONFIG.storeName}*\n` +
    `Order No: *${orderNumber}*\nDate: ${orderDate}\n\n` +
    `*Items Ordered:*\n${lines.join("\n")}\n\n` +
    `*Subtotal: ${cartMoney(getCartTotal())}*\n\n` +
    `Please confirm availability and provide payment details. Thank you!`;

  const orderWindow = window.open(`https://wa.me/${CONFIG.whatsappNumber}?text=${encodeURIComponent(message)}`, "_blank");
  if (!orderWindow) {
    showCartToast("WhatsApp could not be opened. Allow pop-ups and try again.");
    return;
  }
  orderWindow.opener = null;
  const orders = getOrders();
  orders.unshift({
    id: orderNumber,
    date: orderDate,
    items: cart.map(item => {
      const product = products.find(candidate => candidate.id === item.productId);
      return `${product?.name} (size ${item.size} x${item.qty})`;
    }).join(", "),
    total: getCartTotal(),
    ts: Date.now(),
    lines: cart.filter(item => products.some(p => p.id === item.productId)).map(item => ({
      productId: item.productId,
      size: item.size,
      qty: Number(item.qty),
      price: getProductPrice(products.find(p => p.id === item.productId)),
    })),
    status: "open",
  });
  saveOrders(orders);
  showCartToast("WhatsApp opened. Your cart is saved until you remove its items.");
}

function selectSize(button) {
  const card = button.closest(".product-card");
  card.querySelectorAll(".size-btn").forEach(sizeButton => {
    const selected = sizeButton === button;
    sizeButton.classList.toggle("selected", selected);
    sizeButton.setAttribute("aria-pressed", String(selected));
  });
}

document.addEventListener("DOMContentLoaded", () => {
  updateCartUI();
  const cartButton = document.getElementById("cart-btn");
  cartButton?.addEventListener("click", openCart);
  document.getElementById("cart-close")?.addEventListener("click", closeCart);
  document.getElementById("cart-overlay")?.addEventListener("click", closeCart);
  document.getElementById("whatsapp-order-btn")?.addEventListener("click", sendWhatsAppOrder);

  const drawer = document.getElementById("cart-sidebar");
  let startX = 0;
  let startY = 0;
  drawer?.addEventListener("touchstart", event => {
    startX = event.changedTouches[0].screenX;
    startY = event.changedTouches[0].screenY;
  }, { passive: true });
  drawer?.addEventListener("touchend", event => {
    const deltaX = event.changedTouches[0].screenX - startX;
    const deltaY = event.changedTouches[0].screenY - startY;
    if (deltaX > 80 && Math.abs(deltaX) > Math.abs(deltaY) * 1.25) closeCart();
  }, { passive: true });

  document.addEventListener("click", event => {
    const sizeButton = event.target.closest(".size-btn");
    if (sizeButton) {
      selectSize(sizeButton);
      return;
    }
    const addButton = event.target.closest(".add-to-cart-btn");
    if (addButton) {
      const card = addButton.closest(".product-card");
      addToCart(card?.dataset.id, card?.querySelector(".size-btn.selected")?.dataset.size || null);
      return;
    }
    const actionButton = event.target.closest("[data-cart-action]");
    if (!actionButton) return;
    const { cartAction, productId, size } = actionButton.dataset;
    if (cartAction === "remove") removeFromCart(productId, size);
    else changeCartQuantity(productId, size, cartAction === "increase" ? 1 : -1);
  });
});