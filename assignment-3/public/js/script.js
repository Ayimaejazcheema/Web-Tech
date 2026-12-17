let products = [];

let cart = JSON.parse(localStorage.getItem("crimsonCupCart")) || [];

// Fetch products
async function loadProducts() {
  try {
    const response = await fetch("/products.json");

    if (!response.ok) {
      throw new Error("Products could not be loaded");
    }

    products = await response.json();

    renderProducts();
    renderCart();
  } catch (error) {
    console.error(error);
  }
}

// Create product card
function productCard(product) {
  return `
    <div class="col-12 col-sm-6 col-lg-3">
      <div class="product-card">

        <a href="/products/${product.id}">
          <img
            src="${product.image}?auto=format&fit=crop&w=600&q=85"
            alt="${product.alt}"
            class="product-image"
          />
        </a>

        <div class="product-info">

          <h3>
            <a href="/products/${product.id}">
              ${product.name}
            </a>
          </h3>

          <p>${product.description}</p>

          <strong>Rs. ${product.price}</strong>

          <button
            type="button"
            class="btn add-button"
            data-id="${product.id}">
            Add to Cart
          </button>

        </div>
      </div>
    </div>
  `;
}

// Render products
function renderProducts() {
  const hotGrid = document.getElementById("hot-products");
  const coldGrid = document.getElementById("cold-products");

  if (!hotGrid || !coldGrid) return;

  hotGrid.innerHTML = products
    .filter((p) => p.category === "hot")
    .map(productCard)
    .join("");

  coldGrid.innerHTML = products
    .filter((p) => p.category === "cold")
    .map(productCard)
    .join("");
}

// Update header count
function updateCartCount() {
  const count = cart.reduce((sum, item) => sum + item.quantity, 0);

  document.getElementById("cart-count").textContent = count;
}

// Save cart
function saveCart() {
  localStorage.setItem("crimsonCupCart", JSON.stringify(cart));

  updateCartCount();
  renderCart();
}

// Add to Cart
function addToCart(id, quantity = 1) {
  const product = products.find((p) => p.id === id);

  if (!product) return;

  if (!Number.isInteger(quantity) || quantity < 1) {
    alert("Please enter a valid quantity.");
    return;
  }

  const existing = cart.find((item) => item.id === id);

  if (existing) {
    existing.quantity += quantity;
  } else {
    cart.push({ id, quantity });
  }

  saveCart();
}

// Render cart page
function renderCart() {
  const container = document.getElementById("cart-items");

  if (!container) return;

  const items = cart.map((item) => {
    const product = products.find((p) => p.id === item.id);

    return {
      ...product,
      quantity: item.quantity,
    };
  });

  container.innerHTML = items
    .map(
      (item) => `
    <tr>

      <td>${item.name}</td>

      <td>Rs. ${item.price}</td>

      <td>
        <input
          type="number"
          class="form-control cart-quantity"
          data-id="${item.id}"
          value="${item.quantity}"
          min="1"
          style="width: 90px;"
        />
      </td>

      <td>Rs. ${item.price * item.quantity}</td>

      <td>
        <button
          type="button"
          class="btn btn-outline-danger remove-button"
          data-id="${item.id}">
          Remove
        </button>
      </td>

    </tr>
  `,
    )
    .join("");

  // Running total
  const total = items.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0,
  );

  document.getElementById("cart-total").textContent = `Rs. ${total}`;

  document.getElementById("empty-cart").textContent =
    items.length === 0 ? "Your cart is empty." : "";
}

// Update quantity
function changeQuantity(id, quantity) {
  if (!Number.isInteger(quantity) || quantity < 1) {
    alert("Please enter a valid quantity.");
    renderCart();
    return;
  }

  cart = cart.map((item) => (item.id === id ? { ...item, quantity } : item));

  saveCart();
}

// Remove product
function removeItem(id) {
  cart = cart.filter((item) => item.id !== id);
  saveCart();
}

// Event handling
document.addEventListener("DOMContentLoaded", () => {
  updateCartCount();
  loadProducts();

  document.addEventListener("click", (event) => {
    const addButton = event.target.closest(".add-button, .add-button-detail");

    if (addButton) {
      const id = Number(addButton.dataset.id);

      const quantityInput = document.getElementById("quantity");

      const quantity = quantityInput ? Number(quantityInput.value) : 1;

      addToCart(id, quantity);
    }

    const removeButton = event.target.closest(".remove-button");

    if (removeButton) {
      removeItem(Number(removeButton.dataset.id));
    }
  });

  document.addEventListener("change", (event) => {
    if (event.target.classList.contains("cart-quantity")) {
      changeQuantity(
        Number(event.target.dataset.id),
        Number(event.target.value),
      );
    }
  });
});
// Checkout form validation
function validateCheckout() {
  const name = document.getElementById("name").value.trim();
  const email = document.getElementById("email").value.trim();
  const phone = document.getElementById("phone").value.trim();
  const address = document.getElementById("address").value.trim();

  // Regular expressions
  const emailRegex = /^[\w.+-]+@[\w-]+\.[a-zA-Z]{2,}$/;
  const phoneRegex = /^03\d{2}-?\d{7}$/;

  let isValid = true;

  // Clear previous errors
  document.getElementById("name-error").textContent = "";
  document.getElementById("email-error").textContent = "";
  document.getElementById("phone-error").textContent = "";
  document.getElementById("address-error").textContent = "";

  // Validate name
  if (name === "") {
    document.getElementById("name-error").textContent =
      "Please enter your name.";

    isValid = false;
  }

  // Validate email
  if (!emailRegex.test(email)) {
    document.getElementById("email-error").textContent =
      "Please enter a valid email address.";

    isValid = false;
  }

  // Validate phone
  if (!phoneRegex.test(phone)) {
    document.getElementById("phone-error").textContent =
      "Enter a valid phone number, e.g. 0300-1234567.";

    isValid = false;
  }

  // Validate address
  if (address === "") {
    document.getElementById("address-error").textContent =
      "Please enter your delivery address.";

    isValid = false;
  }

  return isValid;
}

// Handle checkout submission
document.addEventListener("DOMContentLoaded", () => {
  const form = document.getElementById("checkout-form");

  if (!form) return;

  form.addEventListener("submit", (event) => {
    event.preventDefault();

    const message = document.getElementById("checkout-message");

    if (!validateCheckout()) {
      message.textContent = "Please correct the errors above.";
      message.className = "text-danger mt-3";
      return;
    }

    if (cart.length === 0) {
      message.textContent = "Your cart is empty.";
      message.className = "text-danger mt-3";
      return;
    }

    // Clear cart after successful demo checkout
    cart = [];
    saveCart();

    form.reset();

    message.textContent = "Checkout successful! Demo order completed.";

    message.className = "text-success fw-bold mt-3";
  });
});
