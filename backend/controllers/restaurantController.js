
const db = require("../database/db");

const searchRestaurants = (req, res) => {
  try {
    const {
      city,
      cuisine,
      veg,
      maxPrice,
      minRating
    } = req.query;

    let query = `
      SELECT
        r.id,
        r.name,
        r.city,
        r.cuisine,
        r.description,
        r.rating,
        r.is_open,
        r.price_band,
        COUNT(d.id) AS total_dishes,
        MIN(d.price) AS starting_price
      FROM restaurants r
      LEFT JOIN dishes d
        ON r.id = d.restaurant_id
      WHERE 1 = 1
    `;

    const params = [];

    if (city) {
      query += " AND LOWER(r.city) = LOWER(?)";
      params.push(city);
    }

    if (cuisine) {
      query += " AND LOWER(r.cuisine) LIKE LOWER(?)";
      params.push(`%${cuisine}%`);
    }

    if (veg === "true") {
      query += `
        AND EXISTS (
          SELECT 1 FROM dishes d2
          WHERE d2.restaurant_id = r.id
          AND LOWER(d2.veg_type) = 'veg'
        )
      `;
    }

    if (maxPrice) {
      query += `
        AND EXISTS (
          SELECT 1 FROM dishes d3
          WHERE d3.restaurant_id = r.id
          AND d3.price <= ?
        )
      `;
      params.push(Number(maxPrice));
    }

    if (minRating) {
      query += " AND r.rating >= ?";
      params.push(Number(minRating));
    }

    query += `
      GROUP BY r.id
      ORDER BY r.rating DESC
    `;

    const restaurants = db.prepare(query).all(...params);

    res.json({
      success: true,
      count: restaurants.length,
      restaurants
    });

  } catch (error) {
    console.error("Restaurant search error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to search restaurants"
    });
  }
};

module.exports = {
  searchRestaurants
};
