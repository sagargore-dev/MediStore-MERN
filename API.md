# MediStore MERN — API Specification (`API.md`)

Base URLs:
- **Production**: `https://medistore-mern.onrender.com`
- **Local Development**: `http://localhost:5000`
- **Swagger UI**: `/api-docs`

---

## 1. Authentication, Errors & Rate Limiting Conventions

- **Auth Header**: `Authorization: Bearer <JWT>` on all protected routes.
- **Errors**: JSON responses `{ "message": "..." }` using `400` (validation/state error), `401` (missing/invalid/expired token or inactive account), `403` (non-admin role or forbidden ownership), `404` (missing resource), `429` (rate limit exceeded with `Retry-After`), `500` (sanitized server error).
- **Rate Limits (per IP, 15-minute window)**:
  - `POST /api/auth/login`, `/api/auth/signup`, `/api/auth/admin-login`: max `30` requests.
  - `POST /api/contact`, `POST /api/reviews`: max `15` requests.

---

## 2. Endpoints Reference

### Health & Keep-Alive
- `GET /` — Basic server & MongoDB status (`200`).
- `GET /api/health` — Detailed health response `{ success, status, message, database, uptimeSeconds, timestamp }` (`200`).

### Auth (`/api/auth`)
| Method & Path | Access | Description & Validation |
| :--- | :--- | :--- |
| `GET /config` | Public | Returns public `{ googleClientId, googleAuthEnabled, passwordResetEnabled }`. |
| `POST /signup` | Public (RL) | Registers `user` (`name`, valid `email`, `password` >= 6 chars, optional e-commerce `phone`, `address`, `landmark`, `city`, `state`, `pincode`). Returns `201 { message, token, user }`. |
| `POST /login` | Public (RL) | Verifies email, active status, and `bcryptjs` hash. Returns `200 { message, token, user }`. |
| `POST /google` | Public (RL) | Verifies Google ID token (`google-auth-library`), blocks inactive/admin accounts, creates or links `user`, returns `{ message, token, user, isNewUser }`. |
| `POST /forgot-password` | Public (RL: 10/15m) | Sends a 6-digit OTP (10-min expiry) via free email gateway (Brevo / Resend / Gmail SMTP / Ethereal dev). Always returns generic `200` if configured. |
| `POST /reset-password` | Public (RL: 10/15m) | Verifies `{ email, otp, password }` against SHA-256 OTP hash (max 5 wrong attempts) & expiry, updates `bcryptjs` password hash, clears OTP fields. |
| `POST /admin-login` | Public (RL) | Verifies admin account (`role: "admin"`, `isActive`) with constant-work `401` on invalid credentials. |
| `GET /me` | Protect | Returns current serialized `user` from database (`200`). |
| `PUT /profile` | Protect | Updates `name`, `phone`, `alternatePhone`, `address`, `landmark`, `city`, `state`, `pincode`, `addressType`, `gender`, `dateOfBirth`, validated `profilePhoto`, and optional password (`currentPassword` required when `hasPassword`). |

### Products (`/api/products`)
| Method & Path | Access | Description |
| :--- | :--- | :--- |
| `GET /` | Public | Lists admin-added MongoDB products sorted newest first. |
| `POST /` | Admin | Creates product (`category`, `name`, `desc`, positive `price`, safe raster/URL `image`, optional `inStock`). |
| `PUT /:id` | Admin | Updates existing custom product fields or `inStock` status. |
| `DELETE /:id` | Admin | Deletes custom product by ID. |

### Orders (`/api/orders`)
| Method & Path | Access | Description |
| :--- | :--- | :--- |
| `POST /` | Protect | Creates COD order (`paymentMethod: "cod"` only). Prices & quantities (`<= 50` lines, `1–100` each) verified server-side. |
| `GET /my` | Protect | Returns authenticated user's orders newest first. |
| `PUT /:id/cancel` | Protect | Cancels owner's order if `orderStatus` is `placed` or `confirmed` (marks paid→`refunded`, pending→`failed`). |
| `GET /admin/all` | Admin | Lists all orders with populated `user`. |
| `PUT /admin/:id/status` | Admin | Updates validated `orderStatus` / `paymentStatus` and syncs linked `Payment`. |

### Payment Gateway (`/api/payment`) — Custom Mock Simulator
| Method & Path | Access | Description |
| :--- | :--- | :--- |
| `POST /initiate` | Protect | Validates `upi`/`card` method, shipping address, and server-side item prices; creates pending `Order` & `Payment` records (`transactionId`, `gatewayRef`). |
| `POST /process` | Protect | Simulates `"success"` or `"failure"` only on owner's `initiated`/`pending` payment linked to a `placed` order; updates `Order` & `Payment` atomically. |
| `GET /my` | Protect | Lists owner's payment records. |
| `GET /admin/all` | Admin | Lists all payment records + summary totals. |
| `PUT /admin/:id/status` | Admin | Updates payment status (`pending`, `success`, `failed`, `refunded`) and syncs `Order`. |

### Reviews (`/api/reviews`) & Contact (`/api/contact`)
| Method & Path | Access | Description |
| :--- | :--- | :--- |
| `GET /api/reviews` | Public | Lists all visible (`isApproved !== false`) customer comments newest first. |
| `POST /api/reviews` | Public (RL) | Saves `name`, `comment`, and clamped `1–5` `rating` (links `user` if valid Bearer token supplied). |
| `GET /api/reviews/admin/all` | Admin | Lists all reviews (visible & hidden) with populated user email. |
| `PUT /api/reviews/admin/:id/status` | Admin | Toggles `isApproved` boolean visibility. |
| `DELETE /api/reviews/admin/:id` | Admin | Deletes a review. |
| `POST /api/contact` | Public (RL) | Validates `name`, valid `email`, and `message`; stores contact inquiry. |
| `GET /api/contact/admin/all` | Admin | Lists all contact inquiries. |
| `PUT /api/contact/admin/:id/status` | Admin | Updates `status` (`new`, `read`, `replied`) with Mongoose validator enforcement. |

### Admin (`/api/admin`)
| Method & Path | Access | Description |
| :--- | :--- | :--- |
| `GET /stats` | Admin | Returns `{ totalUsers, totalOrders, newContacts, totalReviews, totalProducts, totalRevenue }`. |
| `GET /users` | Admin | Lists customer accounts excluding `password`. |
| `DELETE /users/:id` | Admin | Deletes a user record. |
| `POST /create-admin` | Admin | Creates a new `admin` account after validating name, email, and `>= 6` char password. |
