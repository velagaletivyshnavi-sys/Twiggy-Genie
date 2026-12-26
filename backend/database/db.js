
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

console.log("Twiggy Genie database connected!");

module.exports = db;
