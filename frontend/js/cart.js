document.addEventListener("DOMContentLoaded", () => {
  const cartContainer = document.getElementById("cartContainer");
  const cartCount = document.getElementById("cartCount");
  const subtotalEl = document.getElementById("subtotal");
  const shippingEl = document.getElementById("shipping");
  const taxEl = document.getElementById("tax");
  const cartTotalEl = document.getElementById("cartTotal");

  let cart = JSON.parse(localStorage.getItem("cart")) || [];

  function updateCartDisplay() {
    if (cartCount) {
      cartCount.textContent = cart.length;
    }

    const subtotal = cart.reduce((sum, item) => sum + (item.price || 0) * (item.quantity || 1), 0);
    const shipping = cart.length > 0 ? 5 : 0;
    const tax = subtotal * 0.1;
    const total = subtotal + shipping + tax;

    if (subtotalEl) subtotalEl.textContent = subtotal.toFixed(2);
    if (shippingEl) shippingEl.textContent = shipping.toFixed(2);
    if (taxEl) taxEl.textContent = tax.toFixed(2);
    if (cartTotalEl) cartTotalEl.textContent = total.toFixed(2);
  }

  function renderCart() {
    if (!cartContainer) return;

    if (cart.length === 0) {
      cartContainer.innerHTML = `
        <div class="text-center py-5">
          <i class="fas fa-inbox" style="font-size: 3rem; color: #d1d5db;"></i>
          <p class="text-muted mt-3">Your cart is empty</p>
          <a href="/" class="btn btn-primary mt-3">Continue Shopping</a>
        </div>
      `;
      updateCartDisplay();
      return;
    }

    cartContainer.innerHTML = `
      <div class="table-responsive">
        <table class="table align-middle">
          <thead>
            <tr>
              <th>Product</th>
              <th>Price</th>
              <th>Quantity</th>
              <th></th>
            </tr>
          </thead>
          <tbody id="cartItems"></tbody>
        </table>
      </div>
    `;

    const cartItems = document.getElementById("cartItems");
    cartItems.innerHTML = "";

    cart.forEach((item, index) => {
      cartItems.innerHTML += `
        <tr>
          <td>
            <div class="d-flex align-items-center gap-3">
              <img src="${item.image || "https://via.placeholder.com/60"}" alt="${item.name}" class="rounded" width="60" height="60">
              <div>
                <strong>${item.name}</strong>
              </div>
            </div>
          </td>
          <td>$${(item.price || 0).toFixed(2)}</td>
          <td>${item.quantity || 1}</td>
          <td>
            <button class="btn btn-danger btn-sm remove-item" data-index="${index}">Remove</button>
          </td>
        </tr>
      `;
    });

    document.querySelectorAll(".remove-item").forEach(btn => {
      btn.addEventListener("click", () => {
        const index = parseInt(btn.dataset.index, 10);
        cart.splice(index, 1);
        localStorage.setItem("cart", JSON.stringify(cart));
        renderCart();
      });
    });

    updateCartDisplay();
  }

  renderCart();
});