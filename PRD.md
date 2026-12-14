# MediStore MERN — Product Requirements Document (PRD)

## 1. Problem, Value Proposition & Target Users

### Problem
Local pharmacy customers lack a simple, mobile-friendly digital storefront where they can browse medicines and wellness items by category, place Cash on Delivery (COD) or online orders transparently, and track fulfillment without complex onboarding or KYC barriers. At the same time, store administrators need a single workspace to manage orders, payments, inventory/products, customer messages, testimonials, and user accounts.

### Value Proposition
MediStore delivers a full-stack MERN healthcare e-commerce storefront and operations portal:
- Fast, responsive medicine & healthcare catalog with live search and category filtering.
- Authenticated cart, checkout, simulated UPI/Card & COD payment tracking, and live order tracking.
- Dedicated administrator dashboard with full order, payment, catalog, review moderation, contact, and user management.

### Target Users
1. **Unauthenticated Visitors**: Browse products, search items, view Services/About/Contact pages, submit contact inquiries, and post customer testimonials.
2. **Registered Customers (`user`)**: Sign up, log in, maintain shipping profile & photo, add items to cart, complete checkout, track orders, cancel eligible orders, and reorder past purchases.
3. **Store Administrators (`admin`)**: Sign in via dedicated admin portal, view business metrics, update order/payment statuses, add/edit/toggle-stock/delete catalog products, moderate customer comments, respond to contacts, and manage customer/admin accounts.

---

## 2. Core User Journeys & User Stories

1. **Product Discovery & Quick Buy**
   - As a visitor, I can browse categories (*Popular Medicines*, *Hair & Skin Care*, *Diabetes Care*, *First Aid & Wound Care*, and admin-created categories), filter by category chips, search by keyword in the navbar, and inspect full details/stock in a modal.
   - As a visitor clicking **Buy Now** (or **My Orders**), I am prompted to log in before modifying cart/order state.
2. **Account Registration, Login & Profile Management**
   - As a customer, I can register with name, email, and 6+ character password, view password text via a toggle, and stay signed in across page reloads via JWT verification (`/api/auth/me`).
   - As a customer, I can update my phone, default shipping address, city, pincode, password, and compressed profile photo from `/profile`.
3. **Cart & Checkout**
   - As a logged-in customer, my cart persists per user account in `localStorage`. I can adjust item quantities, remove items, proceed to `/payment`, enter/edit delivery address, choose COD, UPI, or Card, and confirm my order.
4. **Order Tracking, Cancellation & Reorder**
   - As a customer, I can inspect `/orders` with a 5-stage progress stepper (`placed` → `confirmed` → `processing` → `shipped` → `delivered`), cancel orders still in `placed` or `confirmed` status, and reorder items back into the cart.
5. **Customer Testimonials & Contact**
   - As a visitor or customer on `/about`, I can read approved testimonials in a responsive carousel and submit a star-rated comment.
   - As a visitor on `/contact`, I can send an inquiry validated for required fields and email format.
6. **Admin Store Operations**
   - As an administrator, I can filter and update order and payment statuses, manage dynamic catalog products (add, edit, upload image, toggle stock, delete), show/hide or delete customer reviews, update contact statuses (`new`, `read`, `replied`), search/delete users, and create additional admin accounts.

---

## 3. Features & Functional Requirements

- **Catalog & Search**: 50 built-in healthcare items combined with MongoDB-backed admin products (`GET /api/products`). Navbar and Home search filter across both sets.
- **Authentication & Sessions**: Real JWT issuance (`7d` customer, `1d` admin), `bcryptjs` password hashing, active-account verification on every protected call, and immediate Navbar/UI state synchronization.
- **Order & Payment Integrity**: Server-side price, catalog existence, quantity bounds (`1–100` per product, max `50` line items), and stock verification (`resolveVerifiedOrderItems`) on all checkout endpoints.
- **Simulated Payment Gateway (Custom Mock)**: Supports UPI IDs and masked test cards (storing only `cardLast4` and `cardNetwork` — never full PAN/CVV), forward-only state transitions (`initiated`/`pending` → `success`/`failed` → `refunded`), and status verification on `/payment/status`.
- **Keep-Alive & Health Monitoring**: Dedicated `/api/health` endpoint reporting database connectivity and uptime, paired with an in-process / standalone keep-alive monitor.

---

## 4. Non-Functional Requirements

- **Security**: No client-side fake auth, server-verified prices and permissions, input length & format validation, rate limiting on auth/contact/review endpoints, XSS-safe notification rendering, defensive HTTP headers, and no secrets committed to source control.
- **Performance & Availability**: Route-level `React.lazy()` code splitting, vendor chunk separation, preconnected backend origin, sized images (`CLS = 0`), immutable asset caching on Vercel, and Render cold-start tolerance (`60s` auth timeout + warm-up ping).
- **Accessibility & Responsiveness**: Keyboard-accessible navigation, labeled icon buttons/inputs (`aria-label`), WCAG-compliant color contrast (`>= 4.5:1`), and mobile/tablet/desktop breakpoints (`<= 600px`, `<= 960px`, `> 960px`).

---

## 5. Pages / Screens

| Route | Purpose | Access |
| :--- | :--- | :--- |
| `/` | Home storefront, banners, category chips, product grid, detail modal | Public |
| `/about` | Brand story, stats, customer review slider, live comment form | Public |
| `/services` | Healthcare service offerings | Public |
| `/contact` | Contact information & validated inquiry form | Public |
| `/login`, `/signup` | Customer authentication & registration | Public |
| `/cart` | Shopping cart quantities, summary, checkout gate | Public view / Auth to checkout |
| `/payment` | Shipping address & COD / Mock UPI / Card checkout | Authenticated User |
| `/payment/status` | Server-verified payment confirmation / failure summary | Authenticated User |
| `/orders` | Order history, progress stepper, cancel & reorder actions | Authenticated User |
| `/profile` | Profile details, photo upload/removal, password change | Authenticated User |
| `<ADMIN_BASE_PATH>` & `/login` | Dedicated admin sign-in portal | Public login form |
| `<ADMIN_BASE_PATH>/dashboard` | Admin operations (Stats, Orders, Payments, Contacts, Comments, Products, Users) | Admin Role Only |
| `*` | Branded 404 Not Found page | Public |

---

## 6. Roles & Permissions

- **Guest**: Read public pages/catalog/visible reviews; submit `/api/contact` and `/api/reviews`; blocked from checkout, orders, profile, and admin APIs.
- **Customer (`user`)**: Manage own profile, create orders/payments, view own orders/payments, cancel own `placed`/`confirmed` orders. Cannot access `/api/admin/*` or other users' resources.
- **Administrator (`admin`)**: All admin endpoints (`GET /api/admin/stats`, user list/delete, create-admin, manage all orders/payments/contacts/reviews/products). Verified server-side against live database `role` and `isActive` status.

---

## 7. Data Requirements & Integrations

- **Data Entities**: `User`, `Product`, `Order`, `Payment`, `Contact`, `Review` persisted in MongoDB Atlas.
- **Integrations**:
  - MongoDB Atlas (primary database)
  - Render (Node.js/Express API hosting)
  - Vercel + `@vercel/analytics/react` (SPA hosting & web analytics)
  - Custom Mock Payment Gateway (built-in simulation for UPI/Card flows without live KYC/merchant keys)

---

## 8. Loading, Empty & Error States

- **Loading**: Centered teal `CircularProgress` during route chunk loading, admin data fetches, orders, and payment verification; disabled button labels (`Logging in…`, `Creating Account…`, `Saving...`, `Posting...`) during mutations.
- **Empty**: Explicit empty states for empty Cart, zero Search results, zero Orders, empty Comments, and empty Admin tables.
- **Error**: Inline field helper errors (email validation), SweetAlert2 error/validation popups, cold-start timeout messages distinct from `401`/`400` server errors, and `404` fallback route.

---

## 9. Scope, Assumptions & Decisions

### In-Scope (MVP Complete)
Customer shopping lifecycle, mock UPI/Card + COD payments, order tracking/cancellation/reorder, profile management with avatars, public reviews & contact, full admin dashboard, keep-alive monitor, and SEO/analytics basics.

### Out of Scope
Live real-money payment gateway settlement (Razorpay/Stripe KYC), prescription file upload verification by licensed pharmacists, real-time courier GPS tracking, email/SMS OTP password reset.

### Assumptions & Decisions Requiring Owner Confirmation
- **Mock Payment Gateway**: Deliberately used for academic/demo checkout flows; before accepting real money, `/api/payment/process` must be replaced with signed server-side provider webhooks (flag if migrating to Razorpay/Stripe).
- **Secret Rotation**: Historical git commits contained sample credentials in `backend/.env.example` (now sanitized); owner must confirm MongoDB Atlas, `JWT_SECRET`, and `ADMIN_SECRET` rotation in Render/Atlas.
