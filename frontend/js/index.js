document.addEventListener("DOMContentLoaded", async () => {
  const productsContainer = document.getElementById("productsContainer");
  const featuredProducts = document.getElementById("featuredProducts");
  const cartCount = document.getElementById("cartCount");
  const searchInput = document.getElementById("searchInput");
  const categoriesContainer = document.getElementById("categoriesContainer");
  const newsletterForm = document.getElementById("newsletterForm");

  const fallbackProducts = [
    {
      _id: "fallback-1",
      name: "Everyday Leather Tote",
      description: "A structured carry-all with premium finish and all-day utility.",
      price: 89,
      category: "Accessories",
      image: "https://images.unsplash.com/photo-1590874103328-eac38a683ce7?auto=format&fit=crop&w=900&q=80"
    },
    {
      _id: "fallback-2",
      name: "Studio Wireless Headphones",
      description: "Clean audio, soft cushions, and long battery life for daily listening.",
      price: 129,
      category: "Electronics",
      image: "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=900&q=80"
    },
    {
      _id: "fallback-3",
      name: "Minimal Desk Lamp",
      description: "Warm dimmable light in a compact metal body for modern workspaces.",
      price: 64,
      category: "Home",
      image: "https://images.unsplash.com/photo-1507473885765-e6ed057f782c?auto=format&fit=crop&w=900&q=80"
    },
    {
      _id: "fallback-4",
      name: "Classic Street Sneakers",
      description: "Comfortable everyday sneakers with a clean profile and durable sole.",
      price: 99,
      category: "Fashion",
      image: "https://images.unsplash.com/photo-1549298916-b41d501d3772?auto=format&fit=crop&w=900&q=80"
    },
    {
      _id: "fallback-5",
      name: "Smart Travel Bottle",
      description: "Double-wall insulation and a slim shape that fits every routine.",
      price: 39,
      category: "Lifestyle",
      image: "https://images.unsplash.com/photo-1602143407151-7111542de6e8?auto=format&fit=crop&w=900&q=80"
    },
    {
      _id: "fallback-6",
      name: "Premium Watch",
      description: "A refined daily watch with a polished case and versatile strap.",
      price: 149,
      category: "Accessories",
      image: "https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=900&q=80"
    }
  ];

  let productsData = [];
  let currentCategory = "all";

  const money = new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD"
  });

  function escapeHtml(value = "") {
    return String(value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");
  }

  function updateCartCount() {
    const cart = JSON.parse(localStorage.getItem("cart")) || [];
    const count = cart.reduce((total, item) => total + (item.quantity || 1), 0);

    if (cartCount) {
      cartCount.textContent = count;
    }
  }

  function showToast(message) {
    const toastElement = document.getElementById("siteToast");
    const toastMessage = document.getElementById("siteToastMessage");

    if (!toastElement || !toastMessage || !window.bootstrap) {
      return;
    }

    toastMessage.textContent = message;
    window.bootstrap.Toast.getOrCreateInstance(toastElement, { delay: 2200 }).show();
  }

  function productCard(product, featured = false) {
    const id = escapeHtml(product._id);
    const name = escapeHtml(product.name);
    const category = escapeHtml(product.category || "Featured");
    const description = escapeHtml(product.description || "Premium product selected for the ShopHub catalog.");
    const fallbackImage = "https://images.unsplash.com/photo-1556228720-195a672e8a03?auto=format&fit=crop&w=900&q=80";
    const image = escapeHtml(product.image || product.imageUrl || fallbackImage);
    const price = Number(product.price) || 0;
    const columnClass = featured ? "" : "col-xl-3 col-lg-4 col-md-6";

    return `
      <div class="${columnClass} product-item">
        <article class="card product-card h-100">
          <a href="product.html?id=${id}" class="product-image-link" aria-label="View ${name}">
            <img src="${image}" class="card-img-top product-img" alt="${name}" loading="lazy" onerror="this.onerror=null;this.src='${fallbackImage}';">
          </a>
          <div class="card-body">
            <div class="product-meta">
              <span>${category}</span>
              <span>${money.format(price)}</span>
            </div>
            <a href="product.html?id=${id}" class="product-title-link">
              <h3 class="card-title product-name">${name}</h3>
            </a>
            <p class="card-text">${description}</p>
            <button
              class="btn btn-warning add-to-cart w-100"
              data-id="${id}"
              data-name="${name}"
              data-price="${price}"
              data-image="${image}">
              <i class="fas fa-cart-plus"></i> Add to Cart
            </button>
          </div>
        </article>
      </div>
    `;
  }

  function renderFeatured(products) {
    if (!featuredProducts) return;

    const selected = products.slice(0, 3);
    featuredProducts.innerHTML = selected.map((product) => productCard(product, true)).join("");
    attachCartEvents(featuredProducts);
  }

  function renderProducts(products) {
    if (!productsContainer) return;

    if (!products.length) {
      productsContainer.innerHTML = `
        <div class="col-12">
          <div class="empty-state">
            <i class="fas fa-search"></i>
            <h3>No products found</h3>
            <p>Try another search term or category.</p>
          </div>
        </div>
      `;
      return;
    }

    productsContainer.innerHTML = products.map((product) => productCard(product)).join("");
    attachCartEvents(productsContainer);
  }

  function renderCategories(products) {
    if (!categoriesContainer) return;

    const categories = [...new Set(products.map((product) => product.category || "General"))].sort();
    const buttons = ["all", ...categories].map((category) => {
      const label = category === "all" ? "All Products" : category;
      const active = category === currentCategory ? "active" : "";
      return `<button class="category-btn ${active}" type="button" data-category="${escapeHtml(category)}">${escapeHtml(label)}</button>`;
    });

    categoriesContainer.innerHTML = buttons.join("");

    categoriesContainer.querySelectorAll(".category-btn").forEach((button) => {
      button.addEventListener("click", () => {
        currentCategory = button.dataset.category;
        categoriesContainer.querySelectorAll(".category-btn").forEach((item) => item.classList.remove("active"));
        button.classList.add("active");
        applyFilters();
      });
    });
  }

  function applyFilters() {
    const query = (searchInput?.value || "").trim().toLowerCase();
    let filtered = productsData;

    if (currentCategory !== "all") {
      filtered = filtered.filter((product) => (product.category || "General") === currentCategory);
    }

    if (query) {
      filtered = filtered.filter((product) => {
        const searchable = `${product.name || ""} ${product.description || ""} ${product.category || ""}`.toLowerCase();
        return searchable.includes(query);
      });
    }

    renderProducts(filtered);
  }

  function attachCartEvents(scope = document) {
    scope.querySelectorAll(".add-to-cart").forEach((button) => {
      button.addEventListener("click", () => {
        const id = button.dataset.id;
        const name = button.dataset.name;
        const price = parseFloat(button.dataset.price) || 0;
        const image = button.dataset.image;
        const cart = JSON.parse(localStorage.getItem("cart")) || [];
        const existing = cart.find((item) => item.id === id || item.name === name);

        if (existing) {
          existing.quantity = (existing.quantity || 1) + 1;
        } else {
          cart.push({ id, name, price, image, quantity: 1 });
        }

        localStorage.setItem("cart", JSON.stringify(cart));
        updateCartCount();
        showToast(`${name} added to cart`);
      });
    });
  }

  async function loadProducts() {
    try {
      const response = await fetch("/api/products");

      if (!response.ok) {
        throw new Error("Products request failed");
      }

      const products = await response.json();
      return Array.isArray(products) && products.length ? products : fallbackProducts;
    } catch (error) {
      console.warn("Using fallback products:", error.message);
      return fallbackProducts;
    }
  }

  updateCartCount();
  productsData = await loadProducts();
  renderCategories(productsData);
  renderFeatured(productsData);
  renderProducts(productsData);

  if (searchInput) {
    searchInput.addEventListener("input", applyFilters);
  }

  if (newsletterForm) {
    newsletterForm.addEventListener("submit", (event) => {
      event.preventDefault();
      newsletterForm.reset();
      showToast("Thanks for subscribing");
    });
  }

  if (window.AOS) {
    window.AOS.init({ duration: 700, once: true, offset: 80 });
  }

  window.addEventListener("storage", updateCartCount);
});
