
const express = require("express");
const router = express.Router();

const {
  signup,
  login,
  evalToken
} = require("../controllers/authController");

router.post("/signup", signup);
router.post("/login", login);
router.post("/eval/token", evalToken);

module.exports = router;
