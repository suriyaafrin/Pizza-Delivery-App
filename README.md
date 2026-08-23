# 🍕 Pizza Hub — Full-Stack Pizza Delivery & Inventory Platform

A production-structured full-stack app with separate **User** and **Admin** sides, a
custom pizza builder, Razorpay (test mode) checkout, real-time order tracking via
Socket.IO, and automated low-stock email alerts via node-cron.

**Stack:** React (Vite + Tailwind) · Node.js + Express · MongoDB (Mongoose) · Socket.IO ·
Razorpay (test mode) · node-cron · Nodemailer · JWT auth

---

## 1. Project structure

```
pizza-delivery-app/
├── backend/
│   ├── config/        # db.js (Mongo connection), mailer.js (SMTP w/ console fallback)
│   ├── models/        # User, Admin, Inventory, Order (Mongoose schemas)
│   ├── middleware/     # auth.js -> protectUser / protectAdmin (JWT, role-scoped)
│   ├── routes/         # authRoutes, adminAuthRoutes, pizzaRoutes, inventoryRoutes,
│   │                   # orderRoutes, paymentRoutes
│   ├── jobs/           # stockAlertJob.js -> node-cron low-stock email alerts
│   ├── socket.js        # Socket.IO setup + emit helpers for real-time updates
│   ├── seed.js          # seeds inventory (bases/sauces/cheeses/veg) + first admin
│   ├── server.js        # app entry point
│   └── .env.example
└── frontend/
    ├── src/
    │   ├── api/axios.js         # shared axios instance (auto-attaches JWT)
    │   ├── context/              # AuthContext, SocketContext
    │   ├── components/           # Navbar, PrivateRoute guards, StatusBadge, OrderTracker
    │   ├── pages/                # Register, Login, Dashboard, PizzaBuilder, OrderSummary,
    │   │                         # Orders, OrderStatus, ForgotPassword, ResetPassword, VerifyEmail
    │   └── pages/admin/          # AdminLogin, AdminDashboard, InventoryPanel, OrdersPanel
    └── .env.example
```

---

## 2. Feature checklist — where it lives

### User side
| Feature | Implementation |
|---|---|
| Registration + email verification | `POST /api/auth/register` sends a verification link (24h token) → `GET /api/auth/verify-email/:token`. `pages/Register.jsx`, `pages/VerifyEmail.jsx` |
| JWT login | `POST /api/auth/login` issues a `role: "user"` JWT, checked by `middleware/auth.js:protectUser` |
| Forgot password (email link) | `POST /api/auth/forgot-password` + `POST /api/auth/reset-password/:token` (1h token). `pages/ForgotPassword.jsx`, `pages/ResetPassword.jsx` |
| Dashboard of pizza varieties | `GET /api/pizza/varieties` → `pages/Dashboard.jsx` |
| Custom builder (base → sauce → cheese → veg multi-select) | `pages/PizzaBuilder.jsx`, options from `GET /api/pizza/options` |
| Order summary before payment | `pages/OrderSummary.jsx` |
| Razorpay checkout (test mode) | `routes/paymentRoutes.js` (`create-order`, `verify`) + Razorpay Checkout widget in `OrderSummary.jsx`. In test mode the widget shows a **Success** button instead of real card entry |
| Real-time order status on dashboard | Socket.IO room `user:<id>`; `pages/OrderStatus.jsx` listens for `order:status` |

### Admin side
| Feature | Implementation |
|---|---|
| Separate admin login | `pages/admin/AdminLogin.jsx` at `/admin/login` — **not linked anywhere in the user nav/registration flow**, own `Admin` Mongoose model, own JWT role (`role: "admin"`), own `protectAdmin` middleware |
| Inventory dashboard (bases/sauces/cheeses/veg stock) | `GET /api/inventory` → `pages/admin/InventoryPanel.jsx` |
| Stock auto-decremented per order | `routes/orderRoutes.js` decrements every ingredient's stock inside a MongoDB transaction when an order is placed |
| Manual stock update per item | `PATCH /api/inventory/:id/stock` (absolute or +/- delta) — the ± buttons and input in `InventoryPanel.jsx` |
| Automated low-stock email alert (configurable threshold) | `jobs/stockAlertJob.js`, scheduled with `node-cron` (`STOCK_CHECK_CRON`, default every 30 min), threshold per item (`lowStockThreshold`, default from `LOW_STOCK_THRESHOLD`) |
| Order management panel | `GET /api/orders` (admin, all orders) + `PATCH /api/orders/:id/status` → `pages/admin/OrdersPanel.jsx` |
| Status change reflected live on user dashboard | Every admin status update emits `order:status` to the customer's Socket.IO room — no polling needed, though the pattern also supports polling as a fallback |

---

## 3. Prerequisites

- Node.js 18+
- A MongoDB instance (local `mongod`, or a free MongoDB Atlas cluster)
- A free [Razorpay](https://dashboard.razorpay.com/) account for **test mode** API keys
- (Optional) SMTP credentials for real emails — without them, the backend logs
  verification/reset/alert emails to the **server console** instead, so you can
  test the entire flow with zero external email setup.

---

## 4. Backend setup

```bash
cd backend
cp .env.example .env
# edit .env: set MONGO_URI, JWT_SECRET, RAZORPAY_KEY_ID/SECRET, ADMIN_EMAIL/PASSWORD
npm install
npm run seed     # seeds 5 bases, 5 sauces, cheeses, vegetables + the first admin account
npm run dev       # starts the API on http://localhost:5000 (nodemon)
```

The seed script prints the admin login credentials it created (from
`ADMIN_EMAIL` / `ADMIN_PASSWORD` in `.env`).

### Key `.env` values
```
MONGO_URI=mongodb://127.0.0.1:27017/pizza_delivery
JWT_SECRET=<long random string>
LOW_STOCK_THRESHOLD=20
STOCK_CHECK_CRON=*/30 * * * *      # every 30 minutes
RAZORPAY_KEY_ID=rzp_test_xxxxxxxxxxxx
RAZORPAY_KEY_SECRET=xxxxxxxxxxxxxxxxxxxx
```

## 5. Frontend setup

```bash
cd frontend
cp .env.example .env
# edit .env if your backend isn't on localhost:5000
npm install
npm run dev       # starts on http://localhost:5173
```

Visit:
- **User app:** http://localhost:5173/register
- **Admin portal:** http://localhost:5173/admin/login (use the seeded admin credentials)

---

## 6. How the Razorpay test-mode flow works

1. User completes the pizza builder → order summary → clicks **Pay**.
2. Frontend calls `POST /api/payment/create-order` (backend creates a Razorpay order via the SDK).
3. The Razorpay Checkout widget opens. In **test mode**, instead of entering real
   card details, the widget offers a **"Success"** (and "Failure") simulation button.
4. On success, the widget calls back with `razorpay_payment_id` / `razorpay_signature`.
5. Frontend calls `POST /api/payment/verify` — backend recomputes the HMAC-SHA256
   signature server-side and confirms it matches (this is what actually "confirms" the order).
6. Frontend then calls `POST /api/orders` with the verified payment payload — this
   is the point where inventory stock is decremented (inside a Mongo transaction)
   and the order is created with `payment.status = "paid"`.

## 7. How real-time status updates work

- `backend/socket.js` sets up Socket.IO. Each browser tab joins a room:
  - Users join `user:<userId>` (so status pushes are scoped to just them).
  - Admins join a shared `admins` room (so new orders + inventory changes show live).
- When an admin changes an order's status (`PATCH /api/orders/:id/status`), the
  server emits `order:status` to that customer's room. `OrderStatus.jsx` listens
  for this event and updates the tracker instantly — no page refresh, no polling.
- The same pattern pushes live inventory changes to the admin `InventoryPanel`
  whenever stock changes (from a new order or a manual update).

## 8. Automated low-stock alerts

`jobs/stockAlertJob.js` registers a `node-cron` job (schedule configurable via
`STOCK_CHECK_CRON`) that scans all inventory items. Any item below its
`lowStockThreshold` (configurable per item, default from `LOW_STOCK_THRESHOLD`)
triggers an email to every admin account, with a 6-hour cooldown per item so the
same low-stock item doesn't spam the inbox. The same check also fires immediately
whenever an order or manual stock update pushes an item below threshold, so alerts
aren't only limited to the scheduled sweep.

## 9. Notes on production hardening (not included, but straightforward to add)

- Rate limiting on auth endpoints (e.g. `express-rate-limit`)
- HTTPS + secure cookie-based token storage instead of `localStorage`
- Input validation library (e.g. `zod`/`joi`) on all route bodies
- Pagination on `/api/orders` and `/api/inventory` for large datasets
- Automated tests (Jest/Supertest for API, React Testing Library for UI)
