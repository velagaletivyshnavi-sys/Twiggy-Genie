const fs = require("fs");
const path = require("path");
const db = require("./db");

const datasetPath = path.join(__dirname, "../../dataset");

const restaurants = JSON.parse(
  fs.readFileSync(
    path.join(datasetPath, "restaurants.json"),
    "utf8"
  )
);

const dishes = JSON.parse(
  fs.readFileSync(
    path.join(datasetPath, "dishes.json"),
    "utf8"
  )
);

const insertRestaurant = db.prepare(`
  INSERT OR REPLACE INTO restaurants
  (id, name, city, cuisine, description, lat, lng,
   rating, open_hours, is_open, price_band)
  VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
`);

const insertDish = db.prepare(`
  INSERT OR REPLACE INTO dishes
  (id, restaurant_id, name, veg_type, jain_friendly,
   spice_level, allergens, price, prep_minutes, rating)
  VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
`);

const importAll = db.transaction(() => {
  for (const r of restaurants) {
    insertRestaurant.run(
      r.id, r.name, r.city, r.cuisine, r.description,
      r.lat, r.lng, r.rating, r.open_hours,
      r.is_open ? 1 : 0, r.price_band
    );
  }

  for (const d of dishes) {
    insertDish.run(
      d.id, d.restaurant_id, d.name, d.veg_type,
      d.jain_friendly ? 1 : 0, d.spice_level,
      JSON.stringify(d.allergens || []),
      d.price, d.prep_minutes, d.rating
    );
  }
});

importAll();

console.log("Restaurants imported:", restaurants.length);
console.log("Dishes imported:", dishes.length);