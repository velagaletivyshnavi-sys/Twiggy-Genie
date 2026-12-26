const express = require("express");
const router = express.Router();

const {
  previewOrder,
  placeOrder,
  trackOrder,
  updateOrderStatus,
  cancelOrder
} = require("../controllers/orderController");

const authMiddleware = require("../middleware/authMiddleware");

router.post("/preview", authMiddleware, previewOrder);
router.post("/place", authMiddleware, placeOrder);
router.get("/track/:orderId", authMiddleware, trackOrder);
router.patch("/status/:orderId", authMiddleware, updateOrderStatus);
router.patch("/cancel/:orderId", authMiddleware, cancelOrder);

module.exports = router;