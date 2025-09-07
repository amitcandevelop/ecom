let token = localStorage.getItem("token");
let currentUser = localStorage.getItem("username");
let cart = [];

// Initialize app
document.addEventListener("DOMContentLoaded", function () {
  setupEventListeners();
  if (token) {
    showLoggedInState();
    loadProducts();
    loadCart();
  } else {
    loadProducts();
  }
});

function setupEventListeners() {
  // Auth tabs
  document
    .getElementById("login-tab")
    .addEventListener("click", () => showLoginForm());
  document
    .getElementById("signup-tab")
    .addEventListener("click", () => showSignupForm());

  // Auth forms
  document.getElementById("login-form").addEventListener("submit", handleLogin);
  document
    .getElementById("signup-form")
    .addEventListener("submit", handleSignup);

  // Logout
  document.getElementById("logout-btn").addEventListener("click", handleLogout);
}

function showMessage(message, type = "success") {
  const messageEl = document.getElementById("status-message");
  messageEl.textContent = message;
  messageEl.className = `status-message status-${type}`;
  messageEl.classList.remove("hidden");
  setTimeout(() => messageEl.classList.add("hidden"), 3000);
}

function showLoginForm() {
  document.getElementById("login-tab").classList.add("active");
  document.getElementById("signup-tab").classList.remove("active");
  document.getElementById("login-form").classList.remove("hidden");
  document.getElementById("signup-form").classList.add("hidden");
}

function showSignupForm() {
  document.getElementById("signup-tab").classList.add("active");
  document.getElementById("login-tab").classList.remove("active");
  document.getElementById("signup-form").classList.remove("hidden");
  document.getElementById("login-form").classList.add("hidden");
}

async function handleSignup(e) {
  e.preventDefault();
  const username = document.getElementById("signup-username").value;
  const password = document.getElementById("signup-password").value;

  try {
    const response = await fetch("/signup", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, password }),
    });

    if (response.ok) {
      showMessage("Account created successfully! Please login.");
      showLoginForm();
      document.getElementById("signup-form").reset();
    } else {
      showMessage("Signup failed", "error");
    }
  } catch (error) {
    showMessage("Network error", "error");
  }
}

async function handleLogin(e) {
  e.preventDefault();
  const username = document.getElementById("login-username").value;
  const password = document.getElementById("login-password").value;

  try {
    const response = await fetch("/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, password }),
    });

    let data = {};
    try {
      data = await response.json();
    } catch {
      showMessage("Invalid server response", "error");
      return;
    }

    if (response.ok) {
      token = data.token;
      currentUser = username;
      localStorage.setItem("token", token);
      localStorage.setItem("username", username);

      showMessage("Login successful!");
      showLoggedInState();
      loadCart();
    } else {
      showMessage(data.message || "Login failed", "error");
    }
  } catch (error) {
    showMessage("Network error", "error");
  }
}

function handleLogout() {
  token = null;
  currentUser = null;
  cart = [];
  localStorage.removeItem("token");
  localStorage.removeItem("username");

  showLoggedOutState();
  updateCartDisplay();
  showMessage("Logged out successfully");
}

function showLoggedInState() {
  document.getElementById("auth-section").classList.add("hidden");
  document.getElementById("logout-btn").classList.remove("hidden");
}

function showLoggedOutState() {
  document.getElementById("auth-section").classList.remove("hidden");
  document.getElementById("logout-btn").classList.add("hidden");
}

async function loadProducts() {
  try {
    const response = await fetch("/items");
    const products = await response.json();
    displayProducts(products);
  } catch (error) {
    showMessage("Failed to load products", "error");
  }
}

function displayProducts(products) {
  const grid = document.getElementById("products-grid");
  grid.innerHTML = "";

  products.forEach((product) => {
    const productCard = document.createElement("div");
    productCard.className = "product-card";
    productCard.innerHTML = `
                <div class="product-image">📦</div>
                <div class="product-content">
                    <div class="product-name">${product.name}</div>
                    <div class="product-price">₹${product.price}</div>
                    <div class="product-category">${product.category}</div>
                </div>
            `;

    const addBtn = document.createElement("button");
    addBtn.className = "btn";
    addBtn.textContent = "Add to Cart";
    addBtn.addEventListener("click", () => addToCart(product));

    productCard.querySelector(".product-content").appendChild(addBtn);
    grid.appendChild(productCard);
  });
}

async function addToCart(product) {
  if (!token) {
    showMessage("Please login to add items to cart", "error");
    return;
  }

  try {
    const response = await fetch("/cart/add", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ itemId: product.id }),
    });

    if (response.ok) {
      showMessage("Item added to cart!");
      loadCart();
    } else {
      showMessage("Failed to add item to cart", "error");
    }
  } catch (error) {
    showMessage("Network error", "error");
  }
}

async function removeFromCart(itemId) {
  try {
    const response = await fetch(`/cart/remove/${itemId}`, {
      method: "DELETE",
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    if (response.ok) {
      showMessage("Item removed from cart");
      loadCart();
    } else {
      showMessage("Failed to remove item", "error");
    }
  } catch (error) {
    showMessage("Network error", "error");
  }
}

async function loadCart() {
  if (!token) {
    updateCartDisplay();
    return;
  }

  try {
    const response = await fetch("/cart", {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    let data = {};
    try {
      data = await response.json();
    } catch {
      showMessage("Invalid server response", "error");
      return;
    }

    cart = data.cart || [];
    updateCartDisplay();
  } catch (error) {
    showMessage("Failed to load cart", "error");
  }
}

function updateCartDisplay() {
  const cartContent = document.getElementById("cart-content");
  const cartCount = document.getElementById("cart-count");

  cartCount.textContent = cart.length;

  if (cart.length === 0) {
    cartContent.innerHTML = '<div class="empty-state">Your cart is empty</div>';
    return;
  }

  // Group items by id
  const itemCounts = cart.reduce((acc, item) => {
    const id = item.id || item; // support both {id, name, price} or just id
    if (!acc[id]) {
      acc[id] = { ...item, count: 0 };
    }
    acc[id].count++;
    return acc;
  }, {});

  const cartHTML = `
            <ul class="cart-items">
                ${Object.values(itemCounts)
                  .map(
                    (item) => `
                    <li class="cart-item">
                        <span>${item.name || "Item"} - ₹${item.price || ""} (x${
                      item.count
                    })</span>
                        <button class="remove-btn" onclick="removeFromCart(${
                          item.id
                        })">Remove</button>
                    </li>
                `
                  )
                  .join("")}
            </ul>
        `;

  cartContent.innerHTML = cartHTML;
}
