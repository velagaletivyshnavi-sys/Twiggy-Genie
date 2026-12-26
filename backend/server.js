
const express = require("express");
const cors = require("cors");
require("dotenv").config();

require("./database/db");

const app = express();

app.use(cors());
app.use(express.json());

const authRoutes = require("./routes/authRoutes");
app.use("/api", authRoutes);

const restaurantRoutes = require("./routes/restaurantRoutes");

app.use("/api/restaurants", restaurantRoutes); 

const menuRoutes = require("./routes/menuRoutes");

app.use("/api/menus", menuRoutes);

const cartRoutes = require("./routes/cartRoutes");

app.use("/api/cart", cartRoutes);


const orderRoutes = require("./routes/orderRoutes");
app.use("/api/orders", orderRoutes);

const authMiddleware = require("./middleware/authMiddleware");

app.get("/api/profile", authMiddleware, (req, res) => {
  const db = require("./database/db");

  const user = db.prepare(
    "SELECT id, name, email, diet, allergens, city, budget, address FROM users WHERE id = ?"
  ).get(req.user.id);

  if (!user) {
    return res.status(404).json({
      message: "User not found"
    });
  }

  res.json({
    message: "Authenticated successfully",
    user
  });
});

// Health check API
app.get("/api/health", (req, res) => {
  res.status(200).json({
    status: "ok"
  });
});

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`Twiggy Genie server running on port ${PORT}`);
});
