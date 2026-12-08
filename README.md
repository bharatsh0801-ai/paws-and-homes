# Paws & Homes Adoption Centre

Full-stack project: HTML + CSS + JavaScript (front end), Node.js + Express (back end), SQLite via built-in node:sqlite (database).

## Run
1. Install Node.js (v22.13 or newer) from https://nodejs.org
2. Open a terminal in this folder and run:
   npm install
   npm start
3. Open http://localhost:3000
4. Admin panel: http://localhost:3000/admin.html  (key: admin123)

## Structure
- server.js      Express server + REST API routes
- db.js          SQLite connection, table creation, sample pets (paws.db is created automatically)
- public/        All front-end files (HTML, style.css, js/app.js, admin.html)

## API
GET   /api/pets?type=Dog|Cat|Other      list available pets
POST  /api/adoptions                    submit adoption application
POST  /api/volunteers                   volunteer application
POST  /api/donations                    donation
POST  /api/contact                      contact message
GET   /api/admin/data                   all records   (header x-admin-key)
PATCH /api/admin/adoptions/:id          Approved / Rejected (header x-admin-key)
