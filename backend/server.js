
const express = require("express");
const cors = require("cors");
require("dotenv").config();

// Database connection
const db = require("./database/db");

// Import restaurant and dish data
require("./database/importData");

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// Auth routes
const authRoutes = require("./routes/authRoutes");
app.use("/api", authRoutes);

// Restaurant routes
const restaurantRoutes = require("./routes/restaurantRoutes");
app.use("/api/restaurants", restaurantRoutes);

// Menu routes
const menuRoutes = require("./routes/menuRoutes");
app.use("/api/menus", menuRoutes);

// Cart routes
const cartRoutes = require("./routes/cartRoutes");
app.use("/api/cart", cartRoutes);

// Order routes
const orderRoutes = require("./routes/orderRoutes");
app.use("/api/orders", orderRoutes);

// AI agent routes
const agentRoutes = require("./routes/agentRoutes");
app.use("/api/agent", agentRoutes);

// Authentication middleware
const authMiddleware = require("./middleware/authMiddleware");

// Profile API
app.get("/api/profile", authMiddleware, (req, res) => {
  try {
    const user = db.prepare(`
      SELECT id, name, email, diet, allergens, city, budget, address
      FROM users
      WHERE id = ?
    `).get(req.user.id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found"
      });
    }

    return res.status(200).json({
      success: true,
      message: "Authenticated successfully",
      user
    });

  } catch (error) {
    console.error("Profile error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve profile"
    });
  }
});

// Health check
app.get("/api/health", (req, res) => {
  res.status(200).json({
    success: true,
    status: "ok"
  });
});

// Start server
const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`Twiggy Genie server running on port ${PORT}`);
});