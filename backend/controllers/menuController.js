
const db = require("../database/db");

const getMenu = (req, res) => {
  try {
    const { restaurantId } = req.params;

    if (!restaurantId) {
      return res.status(400).json({
        success: false,
        message: "Restaurant ID is required"
      });
    }

    const restaurant = db.prepare(`
      SELECT id, name, city, cuisine, rating, is_open
      FROM restaurants
      WHERE id = ?
    `).get(restaurantId);

    if (!restaurant) {
      return res.status(404).json({
        success: false,
        message: "Restaurant not found"
      });
    }

    const dishes = db.prepare(`
      SELECT
        id,
        name,
        veg_type,
        jain_friendly,
        spice_level,
        allergens,
        price,
        prep_minutes,
        rating
      FROM dishes
      WHERE restaurant_id = ?
      ORDER BY name
    `).all(restaurantId);

    res.json({
      success: true,
      restaurant,
      count: dishes.length,
      dishes
    });

  } catch (error) {
    console.error("Menu error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to retrieve menu"
    });
  }
};

module.exports = {
  getMenu
};
