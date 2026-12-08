// db.js - creates the SQLite database, tables and seed data
const { DatabaseSync } = require('node:sqlite');   // SQLite is built into Node.js
const path = require('path');

const db = new DatabaseSync(path.join(__dirname, 'paws.db'));
db.exec('PRAGMA journal_mode = WAL');

db.exec(`
CREATE TABLE IF NOT EXISTS pets (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  type TEXT NOT NULL,           -- Dog / Cat / Other
  breed TEXT NOT NULL,
  emoji TEXT,
  age TEXT NOT NULL,
  description TEXT,
  image TEXT,
  status TEXT NOT NULL DEFAULT 'Available'   -- Available / Adopted
);

CREATE TABLE IF NOT EXISTS adoptions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  pet_id INTEGER NOT NULL REFERENCES pets(id),
  fullname TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT NOT NULL,
  age INTEGER NOT NULL,
  occupation TEXT,
  address TEXT NOT NULL,
  city TEXT NOT NULL,
  state TEXT NOT NULL,
  pincode TEXT NOT NULL,
  home_type TEXT NOT NULL,
  ownership TEXT NOT NULL,
  owned_before TEXT NOT NULL,
  has_pets TEXT NOT NULL,
  reason TEXT NOT NULL,
  care TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'Pending',    -- Pending / Approved / Rejected
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS volunteers (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT NOT NULL,
  age INTEGER NOT NULL,
  interest TEXT NOT NULL,
  availability TEXT NOT NULL,
  message TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS donations (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  amount INTEGER NOT NULL,
  purpose TEXT NOT NULL,
  message TEXT,
  anonymous INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS messages (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT,
  subject TEXT NOT NULL,
  message TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
`);

// ---- Seed the pets table only the first time ----
const count = db.prepare('SELECT COUNT(*) AS c FROM pets').get().c;
if (count === 0) {
  const U = (id) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=300&q=80`;
  const pets = [
    // name, type, breed, emoji, age, description, image
    ['Buddy', 'Dog', 'Labrador', '🐶', '2 years', 'Friendly, playful and loves children.', U('1552053831-71594a27632d')],
    ['Max', 'Dog', 'Golden Retriever', '🐶', '3 years', 'Gentle, loyal and very energetic.', U('1583511655857-d19b40a7a54e')],
    ['Rocky', 'Dog', 'German Shepherd', '🐶', '4 years', 'Smart, protective and loving.', U('1589941013453-ec89f33b5e95')],
    ['Coco', 'Dog', 'Beagle', '🐶', '1 year', 'Cheerful, curious and playful.', U('1518717758536-85ae29035b6d')],
    ['Bruno', 'Dog', 'Indie Dog', '🐶', '2 years', 'Calm, friendly and affectionate.', U('1568572933382-74d440642117')],
    ['Luna', 'Cat', 'Persian Cat', '🐱', '2 years', 'Sweet, quiet and loves cuddles.', U('1519052537078-e6302a4968d4')],
    ['Milo', 'Cat', 'Domestic Shorthair', '🐱', '1 year', 'Playful, curious and friendly.', U('1518791841217-8f162f1e1131')],
    ['Simba', 'Cat', 'Orange Tabby', '🐱', '3 years', 'Relaxed, affectionate and gentle.', U('1573865526739-10659fec78a5')],
    ['Nala', 'Cat', 'Calico Cat', '🐱', '2 years', 'Independent but loves attention.', U('1533738363-b7f9aef128ce')],
    ['Oliver', 'Cat', 'Tabby Cat', '🐱', '1 year', 'Active, playful and affectionate.', U('1526336024174-e58f5cdd8e13')],
    ['Snowy', 'Other', 'Rabbit', '🐰', '1 year', 'Gentle, quiet and loves fresh vegetables.', U('1585110396000-c9ffd4e4b308')],
    ['Coco', 'Other', 'Rabbit', '🐰', '2 years', 'Friendly and easygoing.', U('1592194996308-7b43878e84a6')],
    ['Kiwi', 'Other', 'Parrot', '🦜', '2 years', 'Cheerful, active and loves attention.', U('1552728089-57bdde30beb3')],
    ['Daisy', 'Other', 'Guinea Pig', '🐹', '1 year', 'Small, gentle and very friendly.', U('1527153852979-3b6e0f642d5f')],
    ['Bunny', 'Other', 'Rabbit', '🐰', '3 years', 'Calm, sweet and affectionate.', U('1535930749574-1399327ce78f')],
  ];
  const insert = db.prepare(
    'INSERT INTO pets (name, type, breed, emoji, age, description, image) VALUES (?,?,?,?,?,?,?)'
  );
  db.exec('BEGIN');
  try {
    pets.forEach((r) => insert.run(...r));
    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
  console.log('Database seeded with', pets.length, 'pets');
}

module.exports = db;
