// server.js - Express backend for Paws & Homes Adoption Centre
const express = require('express');
const path = require('path');
const db = require('./db');

const app = express();
const PORT = process.env.PORT || 3000;
const ADMIN_KEY = process.env.ADMIN_KEY || 'admin123';   // change for real use

// ---------- Middleware ----------
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public'), { index: 'homepage.html' }));

// ---------- Helpers ----------
const clean = (v) => (typeof v === 'string' ? v.trim() : '');
const isEmail = (e) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e);
const isPhone = (p) => /^[0-9+\-\s()]{7,15}$/.test(p);
const missing = (body, fields) => fields.filter((f) => !clean(body[f]));
const fail = (res, message, code = 400) => res.status(code).json({ success: false, message });

// ---------- PETS ----------
// GET /api/pets?type=Dog   (only Available pets are returned)
app.get('/api/pets', (req, res) => {
  const { type } = req.query;
  let sql = "SELECT * FROM pets WHERE status = 'Available'";
  const params = [];
  if (type && type !== 'All') {
    sql += ' AND type = ?';
    params.push(type);
  }
  sql += ' ORDER BY id';
  res.json(db.prepare(sql).all(...params));
});

// ---------- ADOPTION APPLICATION ----------
app.post('/api/adoptions', (req, res) => {
  const b = req.body;
  const required = ['pet', 'fullname', 'email', 'phone', 'age', 'address', 'city', 'state',
    'pincode', 'home', 'ownership', 'experience', 'pets', 'reason', 'care'];
  const lacking = missing(b, required);
  if (lacking.length) return fail(res, 'Please fill in: ' + lacking.join(', '));
  if (!isEmail(clean(b.email))) return fail(res, 'Please enter a valid email address.');
  if (!isPhone(clean(b.phone))) return fail(res, 'Please enter a valid phone number.');
  if (!/^\d{6}$/.test(clean(b.pincode))) return fail(res, 'PIN code must be 6 digits.');
  if (Number(b.age) < 18) return fail(res, 'You must be at least 18 years old to adopt.');
  if (!b.agreement || !b.information) return fail(res, 'Please accept the agreement and confirmation.');

  const pet = db.prepare('SELECT * FROM pets WHERE id = ?').get(Number(b.pet));
  if (!pet) return fail(res, 'Selected pet was not found.', 404);
  if (pet.status !== 'Available') return fail(res, `Sorry, ${pet.name} has already been adopted.`, 409);

  const dup = db.prepare(
    "SELECT id FROM adoptions WHERE pet_id = ? AND email = ? AND status = 'Pending'"
  ).get(pet.id, clean(b.email));
  if (dup) return fail(res, 'You already have a pending application for this pet.', 409);

  const info = db.prepare(`
    INSERT INTO adoptions (pet_id, fullname, email, phone, age, occupation, address, city, state,
      pincode, home_type, ownership, owned_before, has_pets, reason, care)
    VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`).run(
    pet.id, clean(b.fullname), clean(b.email), clean(b.phone), Number(b.age), clean(b.occupation),
    clean(b.address), clean(b.city), clean(b.state), clean(b.pincode), clean(b.home),
    clean(b.ownership), clean(b.experience), clean(b.pets), clean(b.reason), clean(b.care)
  );
  res.status(201).json({ success: true, id: Number(info.lastInsertRowid), message: 'Application submitted!' });
});

// ---------- VOLUNTEER ----------
app.post('/api/volunteers', (req, res) => {
  const b = req.body;
  const lacking = missing(b, ['name', 'email', 'phone', 'age', 'interest', 'availability', 'message']);
  if (lacking.length) return fail(res, 'Please fill in: ' + lacking.join(', '));
  if (!isEmail(clean(b.email))) return fail(res, 'Please enter a valid email address.');
  if (!isPhone(clean(b.phone))) return fail(res, 'Please enter a valid phone number.');
  if (Number(b.age) < 16) return fail(res, 'Volunteers must be at least 16 years old.');

  const info = db.prepare(`
    INSERT INTO volunteers (name, email, phone, age, interest, availability, message)
    VALUES (?,?,?,?,?,?,?)`).run(
    clean(b.name), clean(b.email), clean(b.phone), Number(b.age),
    clean(b.interest), clean(b.availability), clean(b.message)
  );
  res.status(201).json({ success: true, id: Number(info.lastInsertRowid) });
});

// ---------- DONATION ----------
app.post('/api/donations', (req, res) => {
  const b = req.body;
  const lacking = missing(b, ['name', 'email', 'amount', 'purpose']);
  if (lacking.length) return fail(res, 'Please fill in: ' + lacking.join(', '));
  if (!isEmail(clean(b.email))) return fail(res, 'Please enter a valid email address.');

  const amount = clean(b.amount) === 'Other' ? Number(b.customamount) : Number(b.amount);
  if (!Number.isFinite(amount) || amount < 1) return fail(res, 'Please enter a valid donation amount.');

  const info = db.prepare(`
    INSERT INTO donations (name, email, amount, purpose, message, anonymous)
    VALUES (?,?,?,?,?,?)`).run(
    clean(b.name), clean(b.email), Math.round(amount), clean(b.purpose), clean(b.message), b.anonymous ? 1 : 0
  );
  res.status(201).json({ success: true, id: Number(info.lastInsertRowid) });
});

// ---------- CONTACT ----------
app.post('/api/contact', (req, res) => {
  const b = req.body;
  const lacking = missing(b, ['name', 'email', 'subject', 'message']);
  if (lacking.length) return fail(res, 'Please fill in: ' + lacking.join(', '));
  if (!isEmail(clean(b.email))) return fail(res, 'Please enter a valid email address.');

  const info = db.prepare(`
    INSERT INTO messages (name, email, phone, subject, message) VALUES (?,?,?,?,?)`).run(
    clean(b.name), clean(b.email), clean(b.phone), clean(b.subject), clean(b.message)
  );
  res.status(201).json({ success: true, id: Number(info.lastInsertRowid) });
});

// ---------- ADMIN (protected with a simple key) ----------
function adminOnly(req, res, next) {
  if (req.get('x-admin-key') !== ADMIN_KEY) return fail(res, 'Wrong admin key.', 401);
  next();
}

app.get('/api/admin/data', adminOnly, (req, res) => {
  res.json({
    adoptions: db.prepare(`SELECT a.*, p.name AS pet_name, p.breed FROM adoptions a
                           JOIN pets p ON p.id = a.pet_id ORDER BY a.id DESC`).all(),
    volunteers: db.prepare('SELECT * FROM volunteers ORDER BY id DESC').all(),
    donations: db.prepare('SELECT * FROM donations ORDER BY id DESC').all(),
    messages: db.prepare('SELECT * FROM messages ORDER BY id DESC').all(),
  });
});

// Approve / reject an application. Approving marks the pet as Adopted.
app.patch('/api/admin/adoptions/:id', adminOnly, (req, res) => {
  const { status } = req.body;
  if (!['Approved', 'Rejected', 'Pending'].includes(status)) return fail(res, 'Invalid status.');
  const adoption = db.prepare('SELECT * FROM adoptions WHERE id = ?').get(req.params.id);
  if (!adoption) return fail(res, 'Application not found.', 404);

  db.exec('BEGIN');
  try {
    db.prepare('UPDATE adoptions SET status = ? WHERE id = ?').run(status, adoption.id);
    db.prepare('UPDATE pets SET status = ? WHERE id = ?')
      .run(status === 'Approved' ? 'Adopted' : 'Available', adoption.pet_id);
    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
  res.json({ success: true });
});

// ---------- 404 for unknown API routes ----------
app.use('/api', (req, res) => fail(res, 'API route not found.', 404));

app.listen(PORT, () => {
  console.log(`Paws & Homes running at http://localhost:${PORT}`);
  console.log(`Admin panel:           http://localhost:${PORT}/admin.html  (key: ${ADMIN_KEY})`);
});
