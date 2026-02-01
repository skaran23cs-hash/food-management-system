const express = require("express");
const bodyParser = require("body-parser");
const cors = require("cors");
const mysql = require("mysql2");
const path = require("path");
require("dotenv").config();

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(bodyParser.json());
app.use(express.static("public"));

// MySQL Database Configuration
// Railway automatically provides these environment variables when you add MySQL
const dbConfig = {
  host: process.env.MYSQLHOST || process.env.DB_HOST || "localhost",
  user: process.env.MYSQLUSER || process.env.DB_USER || "root",
  password: process.env.MYSQLPASSWORD || process.env.DB_PASSWORD || "",
  database:
    process.env.MYSQLDATABASE || process.env.DB_NAME || "food_ordering_db",
  port: process.env.MYSQLPORT || process.env.DB_PORT || 3306,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  decimalNumbers: true,
};

console.log("Connecting to MySQL with config:", {
  host: dbConfig.host,
  user: dbConfig.user,
  database: dbConfig.database,
  port: dbConfig.port,
});

// Create connection pool
const pool = mysql.createPool(dbConfig);
const promisePool = pool.promise();

// Test database connection
async function testConnection() {
  try {
    const connection = await promisePool.getConnection();
    console.log("Successfully connected to MySQL database");
    connection.release();
    return true;
  } catch (error) {
    console.error("Error connecting to MySQL database:", error.message);
    return false;
  }
}

// Initialize database and tables
async function initializeDatabase() {
  try {
    // Test connection first
    const connected = await testConnection();
    if (!connected) {
      console.error(
        "Failed to connect to database. Please check your configuration.",
      );
      return;
    }

    // Create database if it doesn't exist (only for local development)
    if (!process.env.MYSQLHOST) {
      try {
        const connection = mysql.createConnection({
          host: dbConfig.host,
          user: dbConfig.user,
          password: dbConfig.password,
          port: dbConfig.port,
        });

        await connection
          .promise()
          .query(`CREATE DATABASE IF NOT EXISTS ${dbConfig.database}`);
        console.log("Database ensured");
        connection.end();
      } catch (error) {
        console.log(
          "Database already exists or cannot be created:",
          error.message,
        );
      }
    }

    // Create tables
    await createTables();
    await insertSampleData();

    console.log("Database initialized successfully");
  } catch (error) {
    console.error("Error initializing database:", error);
  }
}

// Create tables
async function createTables() {
  // Customers table
  await promisePool.query(`
        CREATE TABLE IF NOT EXISTS customers (
            id INT AUTO_INCREMENT PRIMARY KEY,
            name VARCHAR(255) NOT NULL,
            email VARCHAR(255) UNIQUE NOT NULL,
            phone VARCHAR(20) NOT NULL,
            address TEXT,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            INDEX idx_email (email),
            INDEX idx_created_at (created_at)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

  // Menu Items table
  await promisePool.query(`
        CREATE TABLE IF NOT EXISTS menu_items (
            id INT AUTO_INCREMENT PRIMARY KEY,
            name VARCHAR(255) NOT NULL,
            description TEXT,
            price DECIMAL(10, 2) NOT NULL,
            category VARCHAR(100) NOT NULL,
            image_url TEXT,
            available TINYINT(1) DEFAULT 1,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            INDEX idx_category (category),
            INDEX idx_available (available)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

  // Orders table
  await promisePool.query(`
        CREATE TABLE IF NOT EXISTS orders (
            id INT AUTO_INCREMENT PRIMARY KEY,
            customer_id INT NOT NULL,
            items JSON NOT NULL,
            total_amount DECIMAL(10, 2) NOT NULL,
            status VARCHAR(50) DEFAULT 'pending',
            delivery_address TEXT,
            order_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE CASCADE,
            INDEX idx_customer_id (customer_id),
            INDEX idx_status (status),
            INDEX idx_order_date (order_date)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

  console.log("Tables created successfully");
}

// Insert sample data
async function insertSampleData() {
  // Check if menu_items has data
  const [menuRows] = await promisePool.query(
    "SELECT COUNT(*) as count FROM menu_items",
  );

  if (menuRows[0].count === 0) {
    const menuItems = [
      [
        "Margherita Pizza",
        "Classic pizza with tomato sauce, mozzarella, and basil",
        249,
        "Pizza",
        "https://images.unsplash.com/photo-1574071318508-1cdbab80d002?w=400",
      ],
      [
        "Pepperoni Pizza",
        "Loaded with pepperoni and extra cheese",
        399,
        "Pizza",
        "https://images.unsplash.com/photo-1628840042765-356cda07504e?w=400",
      ],
      [
        "Chicken Burger",
        "Grilled chicken with lettuce, tomato, and special sauce",
        189,
        "Burgers",
        "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=400",
      ],
      [
        "Veggie Burger",
        "Plant-based patty with fresh vegetables",
        149,
        "Burgers",
        "https://images.unsplash.com/photo-1520072959219-c595dc870360?w=400",
      ],
      [
        "Caesar Salad",
        "Romaine lettuce, croutons, parmesan, Caesar dressing",
        199,
        "Salads",
        "https://images.unsplash.com/photo-1546793665-c74683f339c1?w=400",
      ],
      [
        "Greek Salad",
        "Tomatoes, cucumber, olives, feta cheese",
        229,
        "Salads",
        "https://images.unsplash.com/photo-1540189549336-e6e99c3679fe?w=400",
      ],
      [
        "Chocolate Cake",
        "Rich chocolate cake with ganache",
        129,
        "Desserts",
        "https://images.unsplash.com/photo-1578985545062-69928b1d9587?w=400",
      ],
      [
        "Cheesecake",
        "New York style cheesecake with berry compote",
        179,
        "Desserts",
        "https://images.unsplash.com/photo-1533134486753-c833f0ed4866?w=400",
      ],
    ];

    for (const item of menuItems) {
      await promisePool.query(
        "INSERT INTO menu_items (name, description, price, category, image_url) VALUES (?, ?, ?, ?, ?)",
        item,
      );
    }
    console.log("Sample menu items inserted");
  }

  // Check if customers has data
  const [customerRows] = await promisePool.query(
    "SELECT COUNT(*) as count FROM customers",
  );

  if (customerRows[0].count === 0) {
    const customers = [
      ["Karan Sharma", "karan@example.com", "9220967222", "Panvel, City"],
    ];

    for (const customer of customers) {
      await promisePool.query(
        "INSERT INTO customers (name, email, phone, address) VALUES (?, ?, ?, ?)",
        customer,
      );
    }
    console.log("Sample customers inserted");
  }
}

// ============ CUSTOMER ROUTES ============

// Get all customers
app.get("/api/customers", async (req, res) => {
  try {
    const [rows] = await promisePool.query(
      "SELECT * FROM customers ORDER BY created_at DESC",
    );
    res.json(rows);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get customer by ID
app.get("/api/customers/:id", async (req, res) => {
  try {
    const [rows] = await promisePool.query(
      "SELECT * FROM customers WHERE id = ?",
      [req.params.id],
    );
    res.json(rows[0] || null);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Create new customer
app.post("/api/customers", async (req, res) => {
  try {
    const { name, email, phone, address } = req.body;
    const [result] = await promisePool.query(
      "INSERT INTO customers (name, email, phone, address) VALUES (?, ?, ?, ?)",
      [name, email, phone, address],
    );
    res.json({ id: result.insertId, name, email, phone, address });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Update customer
app.put("/api/customers/:id", async (req, res) => {
  try {
    const { name, email, phone, address } = req.body;
    const [result] = await promisePool.query(
      "UPDATE customers SET name = ?, email = ?, phone = ?, address = ? WHERE id = ?",
      [name, email, phone, address, req.params.id],
    );
    res.json({ updated: result.affectedRows });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Delete customer
app.delete("/api/customers/:id", async (req, res) => {
  try {
    const [result] = await promisePool.query(
      "DELETE FROM customers WHERE id = ?",
      [req.params.id],
    );
    res.json({ deleted: result.affectedRows });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ============ MENU ITEMS ROUTES ============

// Get all menu items
app.get("/api/menu", async (req, res) => {
  try {
    const [rows] = await promisePool.query(
      "SELECT * FROM menu_items ORDER BY category, name",
    );
    res.json(rows);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get menu item by ID
app.get("/api/menu/:id", async (req, res) => {
  try {
    const [rows] = await promisePool.query(
      "SELECT * FROM menu_items WHERE id = ?",
      [req.params.id],
    );
    res.json(rows[0] || null);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Create new menu item
app.post("/api/menu", async (req, res) => {
  try {
    const { name, description, price, category, image_url } = req.body;
    const [result] = await promisePool.query(
      "INSERT INTO menu_items (name, description, price, category, image_url) VALUES (?, ?, ?, ?, ?)",
      [name, description, price, category, image_url],
    );
    res.json({
      id: result.insertId,
      name,
      description,
      price,
      category,
      image_url,
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Update menu item
app.put("/api/menu/:id", async (req, res) => {
  try {
    const { name, description, price, category, image_url, available } =
      req.body;
    const [result] = await promisePool.query(
      "UPDATE menu_items SET name = ?, description = ?, price = ?, category = ?, image_url = ?, available = ? WHERE id = ?",
      [name, description, price, category, image_url, available, req.params.id],
    );
    res.json({ updated: result.affectedRows });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Delete menu item
app.delete("/api/menu/:id", async (req, res) => {
  try {
    const [result] = await promisePool.query(
      "DELETE FROM menu_items WHERE id = ?",
      [req.params.id],
    );
    res.json({ deleted: result.affectedRows });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ============ ORDERS ROUTES ============

// Get all orders with customer details
app.get("/api/orders", async (req, res) => {
  try {
    const [rows] = await promisePool.query(`
            SELECT orders.*, customers.name as customer_name, customers.email, customers.phone 
            FROM orders 
            JOIN customers ON orders.customer_id = customers.id 
            ORDER BY orders.order_date DESC
        `);
    res.json(rows);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get order by ID
app.get("/api/orders/:id", async (req, res) => {
  try {
    const [rows] = await promisePool.query(
      `
            SELECT orders.*, customers.name as customer_name, customers.email, customers.phone 
            FROM orders 
            JOIN customers ON orders.customer_id = customers.id 
            WHERE orders.id = ?
        `,
      [req.params.id],
    );
    res.json(rows[0] || null);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Create new order
app.post("/api/orders", async (req, res) => {
  try {
    const { customer_id, items, total_amount, delivery_address } = req.body;
    const [result] = await promisePool.query(
      "INSERT INTO orders (customer_id, items, total_amount, delivery_address) VALUES (?, ?, ?, ?)",
      [customer_id, JSON.stringify(items), total_amount, delivery_address],
    );
    res.json({
      id: result.insertId,
      customer_id,
      items,
      total_amount,
      delivery_address,
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Update order status
app.put("/api/orders/:id", async (req, res) => {
  try {
    const { status } = req.body;
    const [result] = await promisePool.query(
      "UPDATE orders SET status = ? WHERE id = ?",
      [status, req.params.id],
    );
    res.json({ updated: result.affectedRows });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Delete order
app.delete("/api/orders/:id", async (req, res) => {
  try {
    const [result] = await promisePool.query(
      "DELETE FROM orders WHERE id = ?",
      [req.params.id],
    );
    res.json({ deleted: result.affectedRows });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Dashboard statistics
app.get("/api/stats", async (req, res) => {
  try {
    const [customers] = await promisePool.query(
      "SELECT COUNT(*) as count FROM customers",
    );
    const [menuItems] = await promisePool.query(
      "SELECT COUNT(*) as count FROM menu_items",
    );
    const [orders] = await promisePool.query(
      "SELECT COUNT(*) as count, SUM(total_amount) as revenue FROM orders",
    );
    const [pendingOrders] = await promisePool.query(
      'SELECT COUNT(*) as count FROM orders WHERE status = "pending"',
    );

    res.json({
      customers: customers[0].count,
      menuItems: menuItems[0].count,
      orders: orders[0].count,
      revenue: orders[0].revenue || 0,
      pendingOrders: pendingOrders[0].count,
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Health check endpoint for Railway
app.get("/health", (req, res) => {
  res.json({ status: "healthy", timestamp: new Date().toISOString() });
});

// Root endpoint
app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "index.html"));
});

// Initialize database and start server
initializeDatabase()
  .then(() => {
    app.listen(PORT, "0.0.0.0", () => {
      console.log(`Server running on port ${PORT}`);
      console.log(`Environment: ${process.env.NODE_ENV || "development"}`);
      console.log(`Database: ${dbConfig.database}`);
    });
  })
  .catch((error) => {
    console.error("Failed to initialize database:", error);
    process.exit(1);
  });
