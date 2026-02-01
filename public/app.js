const API_URL = "/api";

// Current state
let currentSection = "dashboard";
let menuItems = [];
let customers = [];
let orders = [];
let selectedItems = [];

// Initialize app
document.addEventListener("DOMContentLoaded", () => {
  setupNavigation();
  loadDashboard();
  loadMenu();
  loadCustomers();
  loadOrders();
  setupForms();
});

// Navigation
function setupNavigation() {
  const navLinks = document.querySelectorAll(".nav-link");
  navLinks.forEach((link) => {
    link.addEventListener("click", () => {
      const section = link.dataset.section;
      switchSection(section);
    });
  });
}

function switchSection(section) {
  // Update nav links
  document.querySelectorAll(".nav-link").forEach((link) => {
    link.classList.remove("active");
  });
  document.querySelector(`[data-section="${section}"]`).classList.add("active");

  // Update sections
  document.querySelectorAll(".section").forEach((sec) => {
    sec.classList.remove("active");
  });
  document.getElementById(section).classList.add("active");

  currentSection = section;

  // Reload data if needed
  if (section === "dashboard") loadDashboard();
}

// Dashboard
async function loadDashboard() {
  try {
    const response = await fetch(`${API_URL}/stats`);
    const stats = await response.json();

    document.getElementById("stat-orders").textContent = stats.orders || 0;
    document.getElementById("stat-revenue").textContent =
      `₹${Number(stats.revenue || 0).toFixed(2)}`;
    document.getElementById("stat-menu").textContent = stats.menuItems || 0;
    document.getElementById("stat-customers").textContent =
      stats.customers || 0;

    // Load recent orders
    const ordersResponse = await fetch(`${API_URL}/orders`);
    const allOrders = await ordersResponse.json();
    displayRecentOrders(allOrders.slice(0, 5));
  } catch (error) {
    console.error("Error loading dashboard:", error);
  }
}

function displayRecentOrders(orders) {
  const container = document.getElementById("recent-orders-list");
  if (orders.length === 0) {
    container.innerHTML = '<p style="color: #666;">No orders yet</p>';
    return;
  }

  container.innerHTML = orders
    .map((order) => {
      const items =
        typeof order.items === "string" ? JSON.parse(order.items) : order.items;
      const itemList = Array.isArray(items) ? items : [];
      return `
            <div class="order-card">
                <div class="order-header">
                    <div>
                        <div class="order-id">Order #${order.id}</div>
                        <p style="color: #666; margin-top: 0.5rem;">${new Date(order.order_date).toLocaleString()}</p>
                    </div>
                    <span class="order-status status-${order.status}">${order.status}</span>
                </div>
                <div class="order-info">
                    <div class="info-item">
                        <span class="info-label">Customer</span>
                        <span class="info-value">${order.customer_name}</span>
                    </div>
                    <div class="info-item">
                        <span class="info-label">Items</span>
                        <span class="info-value">${itemList.length} item(s)</span>
                    </div>
                    <div class="info-item">
                        <span class="info-label">Total</span>
                        <span class="order-total">₹${Number(order.total_amount).toFixed(2)}</span>
                    </div>
                </div>
            </div>
        `;
    })
    .join("");
}

// Menu Management
async function loadMenu() {
  try {
    const response = await fetch(`${API_URL}/menu`);
    menuItems = await response.json();
    displayMenu();
  } catch (error) {
    console.error("Error loading menu:", error);
  }
}

function displayMenu() {
  const grid = document.getElementById("menu-grid");
  grid.innerHTML = menuItems
    .map(
      (item) => `
        <div class="menu-card">
            <img src="${item.image_url || "https://via.placeholder.com/400x300?text=No+Image"}" 
                 alt="${item.name}" class="menu-image">
            <div class="menu-content">
                <span class="menu-category">${item.category}</span>
                <h3 class="menu-name">${item.name}</h3>
                <p class="menu-description">${item.description || "No description"}</p>
                <div class="menu-footer">
                    <span class="menu-price">₹${Number(item.price).toFixed(2)}</span>
                    <div class="menu-actions">
                        <button class="btn btn-sm btn-success" onclick="openOrderModal(${item.id})">Order</button>
                        <button class="btn btn-sm btn-primary" onclick="editMenuItem(${item.id})">Edit</button>
                        <button class="btn btn-sm btn-danger" onclick="deleteMenuItem(${item.id})">Delete</button>
                    </div>
                </div>
            </div>
        </div>
    `,
    )
    .join("");
}

function openMenuModal(id = null) {
  const modal = document.getElementById("menuModal");
  const form = document.getElementById("menuForm");

  if (id) {
    const item = menuItems.find((m) => m.id === id);
    document.getElementById("menu-id").value = item.id;
    document.getElementById("menu-name").value = item.name;
    document.getElementById("menu-description").value = item.description || "";
    document.getElementById("menu-price").value = item.price;
    document.getElementById("menu-category").value = item.category;
    document.getElementById("menu-image").value = item.image_url || "";
  } else {
    form.reset();
    document.getElementById("menu-id").value = "";
  }

  modal.classList.add("active");
}

function closeMenuModal() {
  document.getElementById("menuModal").classList.remove("active");
}

function editMenuItem(id) {
  openMenuModal(id);
}

async function deleteMenuItem(id) {
  if (!confirm("Are you sure you want to delete this item?")) return;

  try {
    await fetch(`${API_URL}/menu/${id}`, { method: "DELETE" });
    loadMenu();
  } catch (error) {
    console.error("Error deleting menu item:", error);
  }
}

// Customer Management
async function loadCustomers() {
  try {
    const response = await fetch(`${API_URL}/customers`);
    customers = await response.json();
    displayCustomers();
  } catch (error) {
    console.error("Error loading customers:", error);
  }
}

function displayCustomers() {
  const tbody = document.getElementById("customers-table");
  tbody.innerHTML = customers
    .map(
      (customer) => `
        <tr>
            <td>${customer.id}</td>
            <td>${customer.name}</td>
            <td>${customer.email}</td>
            <td>${customer.phone}</td>
            <td>${customer.address || "N/A"}</td>
            <td>
                <button class="btn btn-sm btn-primary" onclick="editCustomer(${customer.id})">Edit</button>
                <button class="btn btn-sm btn-danger" onclick="deleteCustomer(${customer.id})">Delete</button>
            </td>
        </tr>
    `,
    )
    .join("");
}

function openCustomerModal(id = null) {
  const modal = document.getElementById("customerModal");
  const form = document.getElementById("customerForm");

  if (id) {
    const customer = customers.find((c) => c.id === id);
    document.getElementById("customer-id").value = customer.id;
    document.getElementById("customer-name").value = customer.name;
    document.getElementById("customer-email").value = customer.email;
    document.getElementById("customer-phone").value = customer.phone;
    document.getElementById("customer-address").value = customer.address || "";
  } else {
    form.reset();
    document.getElementById("customer-id").value = "";
  }

  modal.classList.add("active");
}

function closeCustomerModal() {
  document.getElementById("customerModal").classList.remove("active");
}

function editCustomer(id) {
  openCustomerModal(id);
}

async function deleteCustomer(id) {
  if (!confirm("Are you sure you want to delete this customer?")) return;

  try {
    await fetch(`${API_URL}/customers/${id}`, { method: "DELETE" });
    loadCustomers();
  } catch (error) {
    console.error("Error deleting customer:", error);
  }
}

// Order Management
async function loadOrders() {
  try {
    const response = await fetch(`${API_URL}/orders`);
    orders = await response.json();
    displayOrders();
  } catch (error) {
    console.error("Error loading orders:", error);
  }
}

function displayOrders() {
  const container = document.getElementById("orders-list");
  if (orders.length === 0) {
    container.innerHTML =
      '<p style="color: #666; text-align: center; padding: 3rem;">No orders yet</p>';
    return;
  }

  container.innerHTML = orders
    .map((order) => {
      const items =
        typeof order.items === "string" ? JSON.parse(order.items) : order.items;
      const itemList = Array.isArray(items) ? items : [];
      return `
            <div class="order-card">
                <div class="order-header">
                    <div>
                        <div class="order-id">Order #${order.id}</div>
                        <p style="color: #666; margin-top: 0.5rem;">${new Date(order.order_date).toLocaleString()}</p>
                    </div>
                    <span class="order-status status-${order.status}">${order.status}</span>
                </div>
                <div class="order-info">
                    <div class="info-item">
                        <span class="info-label">Customer</span>
                        <span class="info-value">${order.customer_name}</span>
                    </div>
                    <div class="info-item">
                        <span class="info-label">Email</span>
                        <span class="info-value">${order.email}</span>
                    </div>
                    <div class="info-item">
                        <span class="info-label">Phone</span>
                        <span class="info-value">${order.phone}</span>
                    </div>
                    <div class="info-item">
                        <span class="info-label">Delivery Address</span>
                        <span class="info-value">${order.delivery_address}</span>
                    </div>
                </div>
                <div style="margin: 1rem 0;">
                    <strong>Items:</strong>
                    <ul style="margin-top: 0.5rem; padding-left: 1.5rem;">
                        ${itemList.map((item) => `<li>${item.name} - ₹${Number(item.price).toFixed(2)}</li>`).join("")}
                    </ul>
                </div>
                <div class="order-info">
                    <div class="info-item">
                        <span class="info-label">Total Amount</span>
                        <span class="order-total">₹${Number(order.total_amount).toFixed(2)}</span>
                    </div>
                </div>
                <div class="order-actions">
                    <button class="btn btn-sm btn-success" onclick="updateOrderStatus(${order.id}, 'preparing')" 
                        ${order.status !== "pending" ? "disabled" : ""}>Prepare</button>
                    <button class="btn btn-sm btn-primary" onclick="updateOrderStatus(${order.id}, 'completed')"
                        ${order.status === "completed" || order.status === "cancelled" ? "disabled" : ""}>Complete</button>
                    <button class="btn btn-sm btn-danger" onclick="updateOrderStatus(${order.id}, 'cancelled')"
                        ${order.status === "completed" || order.status === "cancelled" ? "disabled" : ""}>Cancel</button>
                    <button class="btn btn-sm btn-danger" onclick="deleteOrder(${order.id})">Delete</button>
                </div>
            </div>
        `;
    })
    .join("");
}

async function openOrderModal(preselectedId = null) {
  const modal = document.getElementById("orderModal");

  // Load customers for dropdown
  const customerSelect = document.getElementById("order-customer");
  customerSelect.innerHTML = customers
    .map((c) => `<option value="${c.id}">${c.name} (${c.email})</option>`)
    .join("");

  // Load menu items for selection
  const itemsContainer = document.getElementById("order-items-selection");
  itemsContainer.innerHTML = menuItems
    .filter((item) => item.available)
    .map(
      (item) => `
        <label class="item-option ${preselectedId && item.id === preselectedId ? "selected" : ""}">
            <input type="checkbox" value="${item.id}" 
                ${preselectedId && item.id === preselectedId ? "checked" : ""} 
                onchange="updateOrderTotal()">
            <div class="item-info">
                <h4>${item.name}</h4>
                <p>₹${Number(item.price).toFixed(2)}</p>
            </div>
        </label>
    `,
    )
    .join("");

  // Set default address
  if (customers.length > 0) {
    document.getElementById("order-address").value = customers[0].address || "";
  }

  // Reset/Set selected items based on checkbox state
  updateOrderTotal();

  modal.classList.add("active");
}

function closeOrderModal() {
  document.getElementById("orderModal").classList.remove("active");
}

function updateOrderTotal() {
  const checkboxes = document.querySelectorAll(
    '#order-items-selection input[type="checkbox"]:checked',
  );
  let total = 0;
  selectedItems = [];

  checkboxes.forEach((checkbox) => {
    const itemId = parseInt(checkbox.value);
    const item = menuItems.find((m) => m.id === itemId);
    if (item) {
      selectedItems.push(item);
      total += item.price;
      checkbox.closest(".item-option").classList.add("selected");
    }
  });

  // Remove selected class from unchecked items
  document
    .querySelectorAll(
      '#order-items-selection input[type="checkbox"]:not(:checked)',
    )
    .forEach((checkbox) => {
      checkbox.closest(".item-option").classList.remove("selected");
    });

  document.getElementById("order-total").textContent = `₹${total.toFixed(2)}`;
}

async function updateOrderStatus(orderId, status) {
  try {
    await fetch(`${API_URL}/orders/${orderId}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    loadOrders();
    if (currentSection === "dashboard") loadDashboard();
  } catch (error) {
    console.error("Error updating order status:", error);
  }
}

async function deleteOrder(id) {
  if (!confirm("Are you sure you want to delete this order?")) return;

  try {
    await fetch(`${API_URL}/orders/${id}`, { method: "DELETE" });
    loadOrders();
    if (currentSection === "dashboard") loadDashboard();
  } catch (error) {
    console.error("Error deleting order:", error);
  }
}

// Form Handlers
function setupForms() {
  // Menu Form
  document.getElementById("menuForm").addEventListener("submit", async (e) => {
    e.preventDefault();

    const id = document.getElementById("menu-id").value;
    const data = {
      name: document.getElementById("menu-name").value,
      description: document.getElementById("menu-description").value,
      price: parseFloat(document.getElementById("menu-price").value),
      category: document.getElementById("menu-category").value,
      image_url: document.getElementById("menu-image").value,
      available: 1,
    };

    try {
      if (id) {
        await fetch(`${API_URL}/menu/${id}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(data),
        });
      } else {
        await fetch(`${API_URL}/menu`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(data),
        });
      }
      closeMenuModal();
      loadMenu();
    } catch (error) {
      console.error("Error saving menu item:", error);
    }
  });

  // Customer Form
  document
    .getElementById("customerForm")
    .addEventListener("submit", async (e) => {
      e.preventDefault();

      const id = document.getElementById("customer-id").value;
      const data = {
        name: document.getElementById("customer-name").value,
        email: document.getElementById("customer-email").value,
        phone: document.getElementById("customer-phone").value,
        address: document.getElementById("customer-address").value,
      };

      try {
        if (id) {
          await fetch(`${API_URL}/customers/${id}`, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(data),
          });
        } else {
          await fetch(`${API_URL}/customers`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(data),
          });
        }
        closeCustomerModal();
        loadCustomers();
      } catch (error) {
        console.error("Error saving customer:", error);
      }
    });

  // Order Form
  document.getElementById("orderForm").addEventListener("submit", async (e) => {
    e.preventDefault();

    if (selectedItems.length === 0) {
      alert("Please select at least one item");
      return;
    }

    const data = {
      customer_id: parseInt(document.getElementById("order-customer").value),
      items: selectedItems,
      total_amount: selectedItems.reduce((sum, item) => sum + item.price, 0),
      delivery_address: document.getElementById("order-address").value,
    };

    try {
      await fetch(`${API_URL}/orders`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      closeOrderModal();
      loadOrders();
      if (currentSection === "dashboard") loadDashboard();
    } catch (error) {
      console.error("Error creating order:", error);
    }
  });

  // Customer change updates address
  document.getElementById("order-customer").addEventListener("change", (e) => {
    const customerId = parseInt(e.target.value);
    const customer = customers.find((c) => c.id === customerId);
    if (customer) {
      document.getElementById("order-address").value = customer.address || "";
    }
  });
}

// Close modals when clicking outside
window.addEventListener("click", (e) => {
  if (e.target.classList.contains("modal")) {
    e.target.classList.remove("active");
  }
});
