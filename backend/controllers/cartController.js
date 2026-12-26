
const db = require("../database/db");

// Get the user's profile
const getUserProfile = (userId) => {
  return db.prepare(`
    SELECT id, diet, allergens, budget
    FROM users
    WHERE id = ?
  `).get(userId);
};

// Normalize allergen names
const normalizeAllergen = (name) => {
  return String(name).toLowerCase().trim().replace(/s$/, "");
};

// Get or create an active cart
const getActiveCart = (userId) => {
  let cart = db.prepare(`
    SELECT id FROM carts
    WHERE user_id = ? AND status = 'ACTIVE'
    ORDER BY id DESC
    LIMIT 1
  `).get(userId);

  if (!cart) {
    const result = db.prepare(`
      INSERT INTO carts (user_id, status)
      VALUES (?, 'ACTIVE')
    `).run(userId);

    cart = { id: result.lastInsertRowid };
  }

  return cart;
};

// ADD TO CART
const addToCart = (req, res) => {
  try {
    const { dishId, quantity = 1 } = req.body;

    if (!dishId || !Number.isInteger(quantity) ||
        quantity < 1 || quantity > 20) {
      return res.status(400).json({
        success: false,
        message: "Provide a valid dishId and quantity (1-20)"
      });
    }

    const profile = getUserProfile(req.user.id);

    if (!profile) {
      return res.status(404).json({
        success: false,
        message: "User profile not found"
      });
    }

    const dish = db.prepare(`
      SELECT d.*, r.is_open, r.name AS restaurant_name
      FROM dishes d
      JOIN restaurants r ON d.restaurant_id = r.id
      WHERE d.id = ?
    `).get(dishId);

    if (!dish) {
      return res.status(404).json({
        success: false,
        message: "Dish not found"
      });
    }

    if (dish.is_open !== 1) {
      return res.status(400).json({
        success: false,
        message: "This restaurant is closed"
      });
    }

    // Dietary restrictions
    const diet = (profile.diet || "nonveg").toLowerCase();

    if (
      (diet === "veg" || diet === "jain") &&
      dish.veg_type.toLowerCase() !== "veg"
    ) {
      return res.status(403).json({
        success: false,
        message: "This dish does not match your dietary preference"
      });
    }

    if (diet === "jain" && dish.jain_friendly !== 1) {
      return res.status(403).json({
        success: false,
        message: "This dish is not Jain-friendly"
      });
    }

    // Allergen restrictions
    let userAllergens = [];

    try {
      userAllergens = JSON.parse(profile.allergens || "[]");
    } catch {
      userAllergens = [];
    }

    let dishAllergens = [];

    try {
      dishAllergens = JSON.parse(dish.allergens || "[]");
    } catch {
      dishAllergens = [];
    }

    const restricted = userAllergens.map(normalizeAllergen);
    const foundAllergens = dishAllergens
      .map(normalizeAllergen)
      .filter(item => restricted.includes(item));

    if (foundAllergens.length > 0) {
      return res.status(403).json({
        success: false,
        message: "Dish contains an allergen from your profile",
        allergens: foundAllergens
      });
    }

    const cart = getActiveCart(req.user.id);

    // One cart can contain dishes from only one restaurant
    const existingRestaurant = db.prepare(`
      SELECT DISTINCT d.restaurant_id
      FROM cart_items ci
      JOIN dishes d ON ci.dish_id = d.id
      WHERE ci.cart_id = ?
    `).get(cart.id);

    if (
      existingRestaurant &&
      existingRestaurant.restaurant_id !== dish.restaurant_id
    ) {
      return res.status(400).json({
        success: false,
        message: "Your cart already contains dishes from another restaurant"
      });
    }

    const existingItem = db.prepare(`
      SELECT id, quantity FROM cart_items
      WHERE cart_id = ? AND dish_id = ?
    `).get(cart.id, dishId);

    if (existingItem) {
      db.prepare(`
        UPDATE cart_items
        SET quantity = quantity + ?
        WHERE id = ?
      `).run(quantity, existingItem.id);
    } else {
      db.prepare(`
        INSERT INTO cart_items (cart_id, dish_id, quantity)
        VALUES (?, ?, ?)
      `).run(cart.id, dishId, quantity);
    }

    return res.status(200).json({
      success: true,
      message: "Dish added to cart successfully",
      cartId: cart.id,
      dish: dish.name,
      quantityAdded: quantity
    });

  } catch (error) {
    console.error("Add to cart error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to add dish to cart"
    });
  }
};

// VIEW CART
const viewCart = (req, res) => {
  try {
    const cart = db.prepare(`
      SELECT id FROM carts
      WHERE user_id = ? AND status = 'ACTIVE'
      ORDER BY id DESC
      LIMIT 1
    `).get(req.user.id);

    if (!cart) {
      return res.json({
        success: true,
        items: [],
        total: 0,
        message: "Your cart is empty"
      });
    }

    const items = db.prepare(`
      SELECT
        ci.id AS cartItemId,
        d.id AS dishId,
        d.name,
        d.veg_type,
        d.allergens,
        d.price,
        ci.quantity,
        (d.price * ci.quantity) AS subtotal
      FROM cart_items ci
      JOIN dishes d ON ci.dish_id = d.id
      WHERE ci.cart_id = ?
    `).all(cart.id);

    const total = items.reduce(
      (sum, item) => sum + item.subtotal,
      0
    );

    return res.json({
      success: true,
      cartId: cart.id,
      items,
      total
    });

  } catch (error) {
    console.error("View cart error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to view cart"
    });
  }
};

// UPDATE QUANTITY OR REMOVE ITEM
const updateCart = (req, res) => {
  try {
    const { dishId, quantity } = req.body;

    if (!dishId || !Number.isInteger(quantity) ||
        quantity < 0 || quantity > 20) {
      return res.status(400).json({
        success: false,
        message: "Provide a valid dishId and quantity (0-20)"
      });
    }

    const cart = db.prepare(`
      SELECT id FROM carts
      WHERE user_id = ? AND status = 'ACTIVE'
      ORDER BY id DESC
      LIMIT 1
    `).get(req.user.id);

    if (!cart) {
      return res.status(404).json({
        success: false,
        message: "Active cart not found"
      });
    }

    const item = db.prepare(`
      SELECT id FROM cart_items
      WHERE cart_id = ? AND dish_id = ?
    `).get(cart.id, dishId);

    if (!item) {
      return res.status(404).json({
        success: false,
        message: "Dish not found in your cart"
      });
    }

    if (quantity === 0) {
      db.prepare(`
        DELETE FROM cart_items WHERE id = ?
      `).run(item.id);

      return res.json({
        success: true,
        message: "Dish removed from cart"
      });
    }

    db.prepare(`
      UPDATE cart_items
      SET quantity = ?
      WHERE id = ?
    `).run(quantity, item.id);

    return res.json({
      success: true,
      message: "Cart quantity updated",
      quantity
    });

  } catch (error) {
    console.error("Update cart error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to update cart"
    });
  }
};

module.exports = {
  addToCart,
  viewCart,
  updateCart
};
