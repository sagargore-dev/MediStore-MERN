# MediStore MERN — System Architecture (`ARCHITECTURE.md`)

## 1. Tech Stack & Rationale

- **Frontend**: React 18 + Vite 5 + React Router 6 + Material UI v5 + Axios + SweetAlert2 + `react-slick`. Chosen for fast builds, declarative routing with lazy chunking, and responsive UI primitives without runtime overhead.
- **Backend**: Node.js + Express 4 + Mongoose 7 + `jsonwebtoken` v9 + `bcryptjs` + Swagger (`swagger-jsdoc` / `swagger-ui-express`). Chosen for lightweight REST endpoints, schema validation, and straightforward deployment on Render.
- **Database**: MongoDB Atlas (`mongodb+srv`) for document storage of users, products, orders, payments, contacts, and reviews.
- **Hosting & Observability**: Vercel (frontend static/SPA hosting + `@vercel/analytics/react`), Render (Node API server), and built-in Express keep-alive + `/api/health` endpoint.

---

## 2. Frontend & Backend Architecture

### Frontend (`frontend/`)
- **Entry & Routing (`src/App.jsx`)**: Wraps the app in `<AuthProvider>` (`src/context/AuthContext.jsx`), uses `BrowserRouter` with `React.lazy()` + `Suspense` route-level splitting, includes a wildcard `<Route path="*" element={<NotFound />} />`, and conditionally mounts Vercel `<Analytics />` in non-local environments.
- **State & Persistence (`AuthContext.jsx`)**: Manages JWT (`medistore_token`), normalized user (`medistore_user`), optional admin token (`medistore_admin_token`), and per-user `localStorage` shopping cart (`medistore_cart_<userId>`). Restores and validates sessions via `GET /api/auth/me`, logging out only on confirmed `401` responses.
- **API Configuration (`src/utils/api.jsx`)**: Centralizes `API_BASE` (`VITE_API_URL`, enforcing `https://` in production builds) and `ADMIN_BASE_PATH` (`VITE_ADMIN_PATH || "/ms-portal-x9k2"`).

### Backend (`backend/`)
- **Server Boot (`server.js`)**: Disables `x-powered-by`, configures `trust proxy` explicitly for Render (`RENDER=true`), mounts defensive security headers (`middleware/security.js`), strict origin allowlist CORS, JSON body parser (`2mb` limit), activity tracking middleware, Swagger docs at `/api-docs`, IP rate limiters, domain route modules, `/api/health`, 404/error handlers, and Mongoose connection before binding `0.0.0.0:PORT`.
- **Keep-Alive (`utils/keepAlive.js`)**: Runs an initial and 10-minute health check (`GET /api/health`) using native `http`/`https`, skipping checks when real traffic was recently served (`trackActivityMiddleware`) and preventing concurrent in-flight overlap.

---

## 3. Folder Structure

- `backend/models/`: Mongoose schemas (`User`, `Product`, `Order`, `Payment`, `Contact`, `Review`).
- `backend/middleware/`: Authentication (`auth.js`: `protect`, `adminOnly`) and security (`security.js`: `securityHeaders`, `createRateLimiter`).
- `backend/routes/`: Modular routers (`auth`, `orders`, `payment`, `products`, `contact`, `reviews`, `admin`).
- `backend/utils/`: Authoritative server price validation (`priceCatalog.js`) and keep-alive monitor (`keepAlive.js`).
- `backend/tests/`: Built-in `node:test` suites (`keepAlive.test.js`, `securityAndCatalog.test.js`).
- `frontend/src/admin/`: Admin portal pages (`AdminLogin`, `AdminDashboard`).
- `frontend/src/components/`: Shared UI (`HomeNavbar`, `Footer`, `PasswordField`).
- `frontend/src/context/`: Auth & Cart state (`AuthContext.jsx`).
- `frontend/src/data/`: Built-in 50-item catalog + deduplicated custom product fetcher (`Products.js`).
- `frontend/src/pages/`: Route views (`Home`, `About`, `Services`, `Contact`, `Cart`, `Payment`, `PaymentStatus`, `Orders`, `Profile`, `Login`, `Signup`, `NotFound`).
- `frontend/src/utils/`: Centralized `api.jsx`, `swal.jsx`, `validation.js`, and `image.js`.

---

## 4. Key Data Flows & Security Boundaries

1. **Authentication Flow**: Client submits credentials → rate-limited backend route hashes/compares with `bcryptjs` → signs JWT (`HS256`, `JWT_SECRET`) → client stores JWT & serialized user → protected requests attach `Authorization: Bearer <token>` → `protect` verifies JWT signature and queries MongoDB `User` (`isActive` & live `role`) before allowing access.
2. **Checkout & Order Pricing Boundary**: Client sends `productId` and `quantity` arrays → `resolveVerifiedOrderItems()` merges duplicate product IDs, checks `<= 50` line items and `1–100` quantity bounds, rejects prototype keys and out-of-stock items, and computes `totalAmount` strictly from authoritative server prices (`BUILTIN_CATALOG` + MongoDB `Product`).
3. **XSS & Upload Boundaries**: Uploaded profile/product images are resized and re-encoded as JPEG on an HTML Canvas client-side (`utils/image.js`) and restricted server-side to `http(s)://`, `/...`, or raster `data:image/(png|jpe?g|webp|gif);base64,` (blocking `image/svg+xml`). Dynamic values rendered inside SweetAlert2 HTML modals are entity-escaped (`escapeHtml`).

---

## 5. Environment Configuration & Deployment

- **Backend Env (`backend/.env`)**: `MONGO_URI`, `JWT_SECRET`, `ADMIN_SECRET` (secrets never committed), `PORT`, `FRONTEND_URL`, optional `TRUST_PROXY`, `ADMIN_EMAIL`/`ADMIN_PASSWORD` (for `createAdmin.js`), and `BACKEND_URL`, `KEEP_ALIVE_INTERVAL_MS`, `KEEP_ALIVE_TIMEOUT_MS`, `KEEP_ALIVE_ENABLED`.
- **Frontend Env (`frontend/.env`)**: Public build-time configuration `VITE_API_URL` and `VITE_ADMIN_PATH`. Vite outputs to `frontend/build/` with split vendor chunks (`vendor-react`, `vendor-mui`, `vendor-carousel`, `vendor-swal`) and Vercel `Cache-Control` headers in `vercel.json`.
- **Testing & Verification**: Backend uses `node --test` unit/integration tests; frontend verifies production builds via `vite build` and local `vite preview` + Lighthouse audits.
- **MVP vs Future Scale**: Single Express process and in-memory rate-limit/keep-alive state suit MVP deployment on one Render instance; multi-instance horizontal scaling would later require Redis-backed rate limiting, external object storage (S3/Cloudinary) for images, and a real payment gateway webhook integration.
