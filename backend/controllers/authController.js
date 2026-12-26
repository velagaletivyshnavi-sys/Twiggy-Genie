
const db = require("../database/db");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const crypto = require("crypto");

function createToken(user) {
  return jwt.sign(
    { id: user.id },
    process.env.JWT_SECRET,
    { expiresIn: "7d" }
  );
}

// SIGNUP
exports.signup = (req, res) => {
  try {
    const {
      name, email, password,
      diet, allergens, city, budget, address
    } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({
        message: "Name, email and password are required"
      });
    }

    const existingUser = db.prepare(
      "SELECT id FROM users WHERE email = ?"
    ).get(email);

    if (existingUser) {
      return res.status(409).json({
        message: "Email already registered"
      });
    }

    const hashedPassword = bcrypt.hashSync(password, 10);

    const result = db.prepare(`
      INSERT INTO users
      (name, email, password, diet, allergens, city, budget, address)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      name,
      email,
      hashedPassword,
      diet || "nonveg",
      JSON.stringify(allergens || []),
      city || "",
      budget || 500,
      address || ""
    );

    const user = { id: result.lastInsertRowid };

    res.status(201).json({
      message: "Signup successful",
      token: createToken(user),
      user
    });

  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// LOGIN
exports.login = (req, res) => {
  try {
    const { email, password } = req.body;

    const user = db.prepare(
      "SELECT * FROM users WHERE email = ?"
    ).get(email);

    if (!user || !bcrypt.compareSync(password, user.password)) {
      return res.status(401).json({
        message: "Invalid email or password"
      });
    }

    res.json({
      message: "Login successful",
      token: createToken(user),
      user: {
        id: user.id,
        name: user.name,
        email: user.email
      }
    });

  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// EVALUATION TOKEN
exports.evalToken = (req, res) => {
  try {
    const {
      diet, allergens, city, budget
    } = req.body;

    const allowedDiets = [
      "veg", "jain", "eggetarian", "nonveg"
    ];

    if (!allowedDiets.includes(diet)) {
      return res.status(400).json({
        message: "Invalid diet preference"
      });
    }

    const email = `eval_${crypto.randomUUID()}@twiggy.local`;
    const password = bcrypt.hashSync(
      crypto.randomUUID(), 10
    );

    const result = db.prepare(`
      INSERT INTO users
      (name, email, password, diet, allergens, city, budget)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(
      "Evaluation User",
      email,
      password,
      diet,
      JSON.stringify(allergens || []),
      city || "",
      budget || 500
    );

    const user = { id: result.lastInsertRowid };

    res.status(201).json({
      token: createToken(user)
    });

  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
