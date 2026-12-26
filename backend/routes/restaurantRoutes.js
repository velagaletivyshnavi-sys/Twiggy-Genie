
const express = require("express");
const router = express.Router();

const {
  searchRestaurants
} = require("../controllers/restaurantController");

const authMiddleware = require("../middleware/authMiddleware");

router.get(
  "/search",
  authMiddleware,
  searchRestaurants
);

module.exports = router;
