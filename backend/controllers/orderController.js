
const db = require("../database/db");
const crypto = require("crypto");

// PREVIEW ORDER
const previewOrder = (req, res) => {
  try {
    const userId = req.user.id;

    const cart = db.prepare(`
      SELECT id FROM carts
      WHERE user_id = ? AND status = 'ACTIVE'
      ORDER BY id DESC
      LIMIT 1
    `).get(userId);

    if (!cart) {
      return res.status(400).json({
        success: false,
        message: "Your cart is empty"
      });
    }

    const items = db.prepare(`
      SELECT
        d.id AS dishId,
        d.name,
        d.price,
        d.veg_type,
        d.jain_friendly,
        d.allergens,
        d.restaurant_id,
        ci.quantity,
        (d.price * ci.quantity) AS subtotal,
        r.name AS restaurant_name,
        r.is_open
      FROM cart_items ci
      JOIN dishes d ON ci.dish_id = d.id
      JOIN restaurants r ON d.restaurant_id = r.id
      WHERE ci.cart_id = ?
    `).all(cart.id);

    if (items.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Your cart is empty"
      });
    }

    if (items.some(item => item.is_open !== 1)) {
      return res.status(400).json({
        success: false,
        message: "Restaurant is closed"
      });
    }

    const restaurantIds = [...new Set(
      items.map(item => item.restaurant_id)
    )];

    if (restaurantIds.length !== 1) {
      return res.status(400).json({
        success: false,
        message: "Cart contains multiple restaurants"
      });
    }

    const total = items.reduce(
      (sum, item) => sum + item.subtotal,
      0
    );

    const requiresExtraConfirmation = total > 2000;

    const confirmationId = crypto.randomUUID();
    const expiresAt = new Date(
      Date.now() + 5 * 60 * 1000
    ).toISOString();

    db.prepare(`
      INSERT INTO order_confirmations
      (confirmation_id, user_id, cart_id, total, expires_at)
      VALUES (?, ?, ?, ?, ?)
    `).run(
      confirmationId,
      userId,
      cart.id,
      total,
      expiresAt
    );

    return res.json({
      success: true,
      message: "Order preview generated. No order has been placed.",
      confirmationId,
      expiresAt,
      restaurant: items[0].restaurant_name,
      items,
      total,
      requiresExtraConfirmation,
      instruction: "Review your order and explicitly confirm before placing it."
    });

  } catch (error) {
    console.error("Preview order error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to preview order"
    });
  }
};


// PLACE ORDER
const placeOrder = (req, res) => {
  try {
    const userId = req.user.id;
    const {
      confirmationId,
      confirmHighValue = false
    } = req.body;

    if (!confirmationId) {
      return res.status(400).json({
        success: false,
        message: "Confirmation ID is required"
      });
    }

    const confirmation = db.prepare(`
      SELECT * FROM order_confirmations
      WHERE confirmation_id = ?
      AND user_id = ?
    `).get(confirmationId, userId);

    if (!confirmation) {
      return res.status(403).json({
        success: false,
        message: "Invalid confirmation ID"
      });
    }

    if (confirmation.used === 1) {
      return res.status(409).json({
        success: false,
        message: "Confirmation ID already used"
      });
    }

    if (
      new Date(confirmation.expires_at).getTime() <= Date.now()
    ) {
      return res.status(410).json({
        success: false,
        message: "Confirmation expired. Please preview again."
      });
    }

    const cart = db.prepare(`
      SELECT id FROM carts
      WHERE id = ?
      AND user_id = ?
      AND status = 'ACTIVE'
    `).get(confirmation.cart_id, userId);

    if (!cart) {
      return res.status(400).json({
        success: false,
        message: "Active cart not found"
      });
    }

    const items = db.prepare(`
      SELECT
        d.id AS dishId,
        d.name,
        d.price,
        d.restaurant_id,
        d.veg_type,
        d.jain_friendly,
        d.allergens,
        r.is_open,
        ci.quantity
      FROM cart_items ci
      JOIN dishes d ON ci.dish_id = d.id
      JOIN restaurants r ON d.restaurant_id = r.id
      WHERE ci.cart_id = ?
    `).all(cart.id);

    if (items.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Cart is empty"
      });
    }

    if (items.some(item => item.is_open !== 1)) {
      return res.status(400).json({
        success: false,
        message: "Restaurant is closed"
      });
    }

    const restaurantIds = [...new Set(
      items.map(item => item.restaurant_id)
    )];

    if (restaurantIds.length !== 1) {
      return res.status(400).json({
        success: false,
        message: "Cart contains multiple restaurants"
      });
    }

    const total = items.reduce(
      (sum, item) => sum + item.price * item.quantity,
      0
    );

    if (Math.abs(total - confirmation.total) > 0.001) {
      return res.status(409).json({
        success: false,
        message: "Cart changed. Preview again."
      });
    }

    if (total > 2000 && confirmHighValue !== true) {
      return res.status(400).json({
        success: false,
        message: "Explicit high-value confirmation required"
      });
    }

    // Recheck user dietary restrictions
    const profile = db.prepare(`
      SELECT diet, allergens
      FROM users
      WHERE id = ?
    `).get(userId);

    if (!profile) {
      return res.status(404).json({
        success: false,
        message: "User profile not found"
      });
    }

    const normalize = name =>
      String(name).toLowerCase().trim().replace(/s$/, "");

    const diet = (profile.diet || "nonveg").toLowerCase();

    const restricted = JSON.parse(profile.allergens || "[]")
      .map(normalize);

    for (const item of items) {
      if (
        (diet === "veg" || diet === "jain") &&
        (!item.veg_type ||
          item.veg_type.toLowerCase() !== "veg")
      ) {
        return res.status(403).json({
          success: false,
          message: "Dietary restriction violation"
        });
      }

      if (diet === "jain" && item.jain_friendly !== 1) {
        return res.status(403).json({
          success: false,
          message: "Jain restriction violation"
        });
      }

      const allergens = JSON.parse(item.allergens || "[]")
        .map(normalize);

      if (allergens.some(name => restricted.includes(name))) {
        return res.status(403).json({
          success: false,
          message: "Allergen restriction violation"
        });
      }
    }

    // Atomic order placement
    const transaction = db.transaction(() => {
      const result = db.prepare(`
        INSERT INTO orders
        (user_id, total, status, confirmation_id)
        VALUES (?, ?, 'PLACED', ?)
      `).run(userId, total, confirmationId);

      const orderId = result.lastInsertRowid;

      const insertItem = db.prepare(`
        INSERT INTO order_items
        (order_id, dish_id, dish_name, quantity, unit_price)
        VALUES (?, ?, ?, ?, ?)
      `);

      for (const item of items) {
        insertItem.run(
          orderId,
          item.dishId,
          item.name,
          item.quantity,
          item.price
        );
      }

      const consumed = db.prepare(`
        UPDATE order_confirmations
        SET used = 1
        WHERE id = ? AND used = 0
      `).run(confirmation.id);

      if (consumed.changes !== 1) {
        throw new Error("Confirmation already consumed");
      }

      db.prepare(`
        UPDATE carts
        SET status = 'COMPLETED'
        WHERE id = ? AND user_id = ?
      `).run(cart.id, userId);

      return orderId;
    });

    const orderId = transaction();

    return res.status(201).json({
      success: true,
      message: "Order placed successfully!",
      orderId,
      total,
      status: "PLACED"
    });

  } catch (error) {
    console.error("Place order error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to place order"
    });
  }
};
// TRACK ORDER
const trackOrder = (req, res) => {
  try {
    const userId = req.user.id;
    const orderId = Number(req.params.orderId);

    if (!Number.isInteger(orderId) || orderId <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid order ID"
      });
    }

    // Find order belonging to logged-in user only
    const order = db.prepare(`
      SELECT
        id,
        total,
        status,
        created_at
      FROM orders
      WHERE id = ? AND user_id = ?
    `).get(orderId, userId);

    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Order not found"
      });
    }

    // Get ordered items
    const items = db.prepare(`
      SELECT
        dish_id AS dishId,
        dish_name AS name,
        quantity,
        unit_price AS price,
        (quantity * unit_price) AS subtotal
      FROM order_items
      WHERE order_id = ?
    `).all(orderId);

    return res.json({
      success: true,
      message: "Order details retrieved successfully",
      order: {
        orderId: order.id,
        status: order.status,
        total: order.total,
        createdAt: order.created_at,
        items
      }
    });

  } catch (error) {
    console.error("Track order error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to track order"
    });
  }
};
// UPDATE ORDER STATUS (SIMULATOR)
const updateOrderStatus = (req, res) => {
  try {
    const userId = req.user.id;
    const orderId = Number(req.params.orderId);

    const validStatuses = [
      "PLACED",
      "ACCEPTED",
      "PREPARING",
      "OUT_FOR_DELIVERY",
      "DELIVERED"
    ];

    const { status } = req.body;

    if (!Number.isInteger(orderId) || orderId <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid order ID"
      });
    }

    if (!validStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid order status"
      });
    }

    const order = db.prepare(`
      SELECT id, status
      FROM orders
      WHERE id = ? AND user_id = ?
    `).get(orderId, userId);

    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Order not found"
      });
    }
    if (order.status === "CANCELLED" || order.status === "DELIVERED") {
  return res.status(400).json({
    success: false,
    message: "This order is already in a terminal state",
    currentStatus: order.status,
    allowedNextStatus: null
  });
}

    const currentIndex = validStatuses.indexOf(order.status);
    const nextIndex = validStatuses.indexOf(status);

    if (nextIndex !== currentIndex + 1) {
      return res.status(400).json({
        success: false,
        message: "Invalid status transition",
        currentStatus: order.status,
        allowedNextStatus: validStatuses[currentIndex + 1] || null
      });
    }

    db.prepare(`
      UPDATE orders
      SET status = ?
      WHERE id = ? AND user_id = ?
    `).run(status, orderId, userId);

    return res.json({
      success: true,
      message: "Order status updated successfully",
      orderId,
      previousStatus: order.status,
      currentStatus: status
    });

  } catch (error) {
    console.error("Update order status error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to update order status"
    });
  }
};
// CANCEL ORDER
const cancelOrder = (req, res) => {
  try {
    const userId = req.user.id;
    const orderId = Number(req.params.orderId);

    if (!Number.isInteger(orderId) || orderId <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid order ID"
      });
    }

    const order = db.prepare(`
      SELECT id, status
      FROM orders
      WHERE id = ? AND user_id = ?
    `).get(orderId, userId);

    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Order not found"
      });
    }

    if (!["PLACED", "ACCEPTED"].includes(order.status)) {
      return res.status(400).json({
        success: false,
        message: "Order cannot be cancelled at this stage",
        currentStatus: order.status
      });
    }

    const result = db.prepare(`
      UPDATE orders
      SET status = 'CANCELLED'
      WHERE id = ?
      AND user_id = ?
      AND status IN ('PLACED', 'ACCEPTED')
    `).run(orderId, userId);

    if (result.changes !== 1) {
      return res.status(409).json({
        success: false,
        message: "Order status changed. Please try again."
      });
    }

    return res.json({
      success: true,
      message: "Order cancelled successfully",
      orderId,
      previousStatus: order.status,
      currentStatus: "CANCELLED"
    });

  } catch (error) {
    console.error("Cancel order error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to cancel order"
    });
  }
};

module.exports = {
  previewOrder,
  placeOrder,
  trackOrder,
  updateOrderStatus,
  cancelOrder
};
