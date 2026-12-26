
const Database = require("better-sqlite3");
const path = require("path");
const fs = require("fs");

const db = new Database(
  path.join(__dirname, "twiggy.db")
);

db.pragma("foreign_keys = ON");

const schema = fs.readFileSync(
  path.join(__dirname, "schema.sql"),
  "utf8"
);

db.exec(schema);

// Add address column if it does not already exist
const userColumns = db
  .prepare("PRAGMA table_info(users)")
  .all()
  .map(column => column.name);

if (!userColumns.includes("address")) {
  db.exec("ALTER TABLE users ADD COLUMN address TEXT");
}

// Order confirmation expiry
const orderColumns = db
  .prepare("PRAGMA table_info(orders)")
  .all()
  .map(column => column.name);

if (!orderColumns.includes("confirmation_expires_at")) {
  db.exec(
    "ALTER TABLE orders ADD COLUMN confirmation_expires_at TEXT"
  );
}

// Order item snapshots
db.exec(`
  CREATE TABLE IF NOT EXISTS order_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    order_id INTEGER NOT NULL,
    dish_id TEXT NOT NULL,
    dish_name TEXT NOT NULL,
    quantity INTEGER NOT NULL,
    unit_price REAL NOT NULL,
    FOREIGN KEY (order_id) REFERENCES orders(id)
  )
`);


console.log("Twiggy Genie database connected!");

module.exports = db;
// Order confirmation records
db.exec(`
  CREATE TABLE IF NOT EXISTS order_confirmations (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    confirmation_id TEXT UNIQUE NOT NULL,
    user_id INTEGER NOT NULL,
    cart_id INTEGER NOT NULL,
    total REAL NOT NULL,
    expires_at TEXT NOT NULL,
    used INTEGER DEFAULT 0,
    FOREIGN KEY (user_id) REFERENCES users(id),
    FOREIGN KEY (cart_id) REFERENCES carts(id)
  );

  CREATE TABLE IF NOT EXISTS order_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    order_id INTEGER NOT NULL,
    dish_id TEXT NOT NULL,
    dish_name TEXT NOT NULL,
    quantity INTEGER NOT NULL,
    unit_price REAL NOT NULL,
    FOREIGN KEY (order_id) REFERENCES orders(id)
  );
`);
