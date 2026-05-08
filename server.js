require("dotenv").config();
const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const path = require("path");

// Import Routes
const productRoutes = require("./routes/productRoutes");
const orderRoutes = require("./routes/orderRoutes");
const { router: authRoutes } = require("./routes/authRoutes");
const userRoutes = require("./routes/userRoutes");

const app = express();
const PORT = process.env.PORT || 5000;
const REQUIRED_ENV_VARS = ["MONGO_URI", "JWT_SECRET"];

// Middlewares
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve static files
app.use(express.static(path.join(__dirname, "frontend")));
app.use(express.static(path.join(__dirname, "public")));
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

// API Routes
app.use("/api/products", productRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);

// Stripe publishable key endpoint
app.get("/api/stripe-key", (req, res) => {
  const key = process.env.STRIPE_PUBLISHABLE_KEY;
  if (!key) {
    return res.status(500).json({ success: false, message: "Stripe publishable key is not configured" });
  }
  res.json({ success: true, publishableKey: key });
});

// Health check
app.get("/api/health", (req, res) => {
  const isDbConnected = mongoose.connection.readyState === 1;

  res.status(isDbConnected ? 200 : 503).json({
    status: "OK", 
    db: isDbConnected ? "connected" : "disconnected",
    dbState: mongoose.connection.readyState // 0 = disconnected, 1 = connected, 2 = connecting, 3 = disconnecting
  });
});

// ==================== PAGES ====================

// Track page
app.get("/track", (req, res) => {
  res.sendFile(path.join(__dirname, "frontend", "track.html"));
});

// Checkout page
app.get("/checkout", (req, res) => {
  res.sendFile(path.join(__dirname, "frontend", "checkout.html"));
});

// Admin
app.get("/admin", (req, res) => {
  res.sendFile(path.join(__dirname, "frontend", "admin.html"));
});

// User pages
app.get("/login", (req, res) => {
  res.sendFile(path.join(__dirname, "frontend", "user-login.html"));
});

app.get("/signup", (req, res) => {
  res.sendFile(path.join(__dirname, "frontend", "user-signup.html"));
});

app.get("/dashboard", (req, res) => {
  res.sendFile(path.join(__dirname, "frontend", "user-dashboard.html"));
});

// Home
app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "frontend", "index.html"));
});

// Products
app.get("/products", (req, res) => {
  res.sendFile(path.join(__dirname, "frontend", "product.html"));
});

// ==============================================

function validateEnv() {
  const missingVars = REQUIRED_ENV_VARS.filter((name) => !process.env[name]);

  if (missingVars.length) {
    throw new Error(`Missing required environment variables: ${missingVars.join(", ")}`);
  }
}

async function connectDatabase() {
  if (!process.env.MONGO_URI) {
    console.warn("MongoDB not connected: MONGO_URI is missing");
    return;
  }

  try {
    await mongoose.connect(process.env.MONGO_URI, {
      serverSelectionTimeoutMS: 5000
    });
    console.log("MongoDB Connected");
  } catch (error) {
    console.error("MongoDB connection failed:", error.message);
  }
}

function startServer() {
  try {
    validateEnv();
  } catch (error) {
    console.warn(error.message);
  }

  app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
  });

  connectDatabase();
}

startServer();
