
const express = require("express");
const router = express.Router();

const { chatWithGenie } = require("../controllers/agentController");
const authMiddleware = require("../middleware/authMiddleware");

router.post("/chat", authMiddleware, chatWithGenie);

module.exports = router;
