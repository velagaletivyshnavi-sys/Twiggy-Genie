
const express = require("express");
const router = express.Router();

const {
  addToCart,
  viewCart,
  updateCart
} = require("../controllers/cartController");

const authMiddleware = require("../middleware/authMiddleware");

router.post("/add", authMiddleware, addToCart);

router.get("/", authMiddleware, viewCart);

router.put("/update", authMiddleware, updateCart);

module.exports = router;
