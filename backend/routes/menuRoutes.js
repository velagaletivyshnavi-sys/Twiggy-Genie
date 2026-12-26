
const express = require("express");
const router = express.Router();

const {
  getMenu
} = require("../controllers/menuController");

const authMiddleware = require("../middleware/authMiddleware");

router.get(
  "/:restaurantId",
  authMiddleware,
  getMenu
);

module.exports = router;

