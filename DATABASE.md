# MediStore MERN — Database Design (`DATABASE.md`)

## 1. Database Technology
- **Engine**: MongoDB Atlas (Document NoSQL) via Mongoose 7 ODM.
- **Primary Connection**: Configured via `process.env.MONGO_URI`; server refuses to boot if `MONGO_URI` is missing.

---

## 2. Collections & Schemas

### `users` (`backend/models/User.js`)
| Field | Type | Constraints / Default |
| :--- | :--- | :--- |
| `_id` | ObjectId | Primary Key |
| `name` | String | `required`, `trim`, `maxlength: 100` |
| `email` | String | `required`, `unique`, `lowercase`, `trim`, `maxlength: 150` |
| `password` | String | Optional for Google accounts (`""`), `bcryptjs` hash when set |
| `role` | String | Enum `["user", "admin"]`, default `"user"` |
| `authProvider` | String | Enum `["local", "google"]`, default `"local"` |
| `googleId` | String | Google `sub` identifier (stripped by `serializeUser`) |
| `phone` | String | `trim`, default `""`, `maxlength: 20` |
| `alternatePhone` | String | `trim`, default `""`, `maxlength: 20` |
| `address` | String | `trim`, default `""`, `maxlength: 300` |
| `landmark` | String | `trim`, default `""`, `maxlength: 150` |
| `city` | String | `trim`, default `""`, `maxlength: 100` |
| `state` | String | `trim`, default `""`, `maxlength: 100` |
| `pincode` | String | `trim`, default `""`, `maxlength: 12` |
| `addressType` | String | Enum `["home", "work", "other"]`, default `"home"` |
| `gender` | String | Enum `["", "male", "female", "other"]`, default `""` |
| `dateOfBirth` | String | `trim`, default `""`, `maxlength: 20` |
| `profilePhoto` | String | `trim`, default `""` |
| `resetPasswordTokenHash` | String | SHA-256 hash of 10-min 6-digit password reset OTP (stripped on read) |
| `resetPasswordExpires` | Date | Expiry timestamp for reset OTP (stripped on read) |
| `resetPasswordAttempts` | Number | Failed OTP attempt counter, max 5 before lockout (stripped on read) |
| `isActive` | Boolean | default `true` |
| `createdAt`, `updatedAt` | Date | Mongoose `timestamps: true` |

### `products` (`backend/models/Product.js`)
| Field | Type | Constraints / Default |
| :--- | :--- | :--- |
| `_id` | ObjectId | Primary Key (converted to string `productId` in orders) |
| `name` | String | `required`, `trim`, `maxlength: 120` |
| `desc` | String | `required`, `trim`, `maxlength: 500` |
| `price` | Number | `required`, `min: 1` |
| `image` | String | `required`, `trim` |
| `category` | String | `required`, `trim`, `maxlength: 80`, default `"Popular Medicines"` |
| `inStock` | Boolean | default `true` |
| `createdBy` | ObjectId | Ref → `User` |
| `createdAt`, `updatedAt` | Date | Mongoose `timestamps: true` |

### `orders` (`backend/models/Order.js`)
| Field | Type | Constraints / Default |
| :--- | :--- | :--- |
| `_id` | ObjectId | Primary Key |
| `user` | ObjectId | Ref → `User`, `required` |
| `items` | Array | Embedded `{ productId (String, req), name (String, req), image (String), price (Number, req), quantity (Number, req, default 1) }` |
| `totalAmount` | Number | `required` (computed server-side) |
| `paymentMethod` | String | Enum `["cod", "upi", "card"]`, default `"cod"` |
| `paymentStatus` | String | Enum `["pending", "paid", "failed", "refunded"]`, default `"pending"` |
| `orderStatus` | String | Enum `["placed", "confirmed", "processing", "shipped", "delivered", "cancelled"]`, default `"placed"` |
| `shippingAddress` | Object | `{ name, phone, address, city, pincode }` |
| `transactionId` | String | Links order to gateway/COD transaction |
| `paymentRecord` | ObjectId | Ref → `Payment` |
| `paymentDetails` | Object | `{ upiId, cardLast4, cardNetwork, failureReason }` |
| `createdAt`, `updatedAt` | Date | Mongoose `timestamps: true` |

### `payments` (`backend/models/Payment.js`)
| Field | Type | Constraints / Default |
| :--- | :--- | :--- |
| `_id` | ObjectId | Primary Key |
| `user` | ObjectId | Ref → `User`, `required` |
| `order` | ObjectId | Ref → `Order`, `required` |
| `amount` | Number | `required` |
| `currency` | String | default `"INR"` |
| `method` | String | Enum `["upi", "card", "cod"]`, `required` |
| `status` | String | Enum `["initiated", "pending", "success", "failed", "refunded"]`, default `"initiated"` |
| `transactionId` | String | `required`, `unique` |
| `gatewayRef` | String | Mock gateway reference |
| `upiId`, `cardLast4`, `cardNetwork`, `failureReason` | String | Safe payment metadata (no PAN/CVV) |
| `paidAt`, `refundedAt` | Date | Lifecycle timestamps |
| `createdAt`, `updatedAt` | Date | Mongoose `timestamps: true` |

### `contacts` (`backend/models/Contact.js`)
| Field | Type | Constraints / Default |
| :--- | :--- | :--- |
| `_id` | ObjectId | Primary Key |
| `name` | String | `required`, `trim`, `maxlength: 100` |
| `email` | String | `required`, `trim`, `lowercase`, `maxlength: 120` |
| `phone` | String | `trim`, `maxlength: 30` |
| `message` | String | `required`, `trim`, `maxlength: 1500` |
| `status` | String | Enum `["new", "read", "replied"]`, default `"new"` |
| `createdAt`, `updatedAt` | Date | Mongoose `timestamps: true` |

### `reviews` (`backend/models/Review.js`)
| Field | Type | Constraints / Default |
| :--- | :--- | :--- |
| `_id` | ObjectId | Primary Key |
| `name` | String | `required`, `trim`, `maxlength: 80` |
| `comment` | String | `required`, `trim`, `maxlength: 400` |
| `rating` | Number | `min: 1`, `max: 5`, default `5` |
| `isApproved` | Boolean | default `true` |
| `user` | ObjectId | Ref → `User` (optional for guests) |
| `createdAt`, `updatedAt` | Date | Mongoose `timestamps: true` |

---

## 3. Relationships (ER Summary)
- `User` `1 : N` `Order` (`Order.user` → `User._id`)
- `User` `1 : N` `Payment` (`Payment.user` → `User._id`)
- `Order` `1 : 1` `Payment` (`Order.paymentRecord` ↔ `Payment.order`, joined by `transactionId`)
- `User` `1 : N` `Product` (`Product.createdBy` → `User._id`, optional admin creator)
- `User` `1 : N` `Review` (`Review.user` → `User._id`, optional logged-in reviewer)

---

## 4. Ownership, Validation & Sensitive Data Rules
- **Authorization**: Every order/payment read or mutation filters by `user: req.user.id` unless executed on an `adminOnly` endpoint; `protect` verifies live `User` existence, `isActive`, and `role`.
- **Sensitive Data**: `User.password` is always `bcryptjs`-hashed and stripped via `serializeUser` / `.select("-password")`. Card CVVs are never stored; only `cardLast4` and `cardNetwork` are persisted.
- **Indexes & Queries**: Unique indexes on `User.email` and `Payment.transactionId`. Common queries filter on `Order.user`, `Payment.user`, `Review.isApproved`, and sort by `createdAt: -1`.
- **Seeding & Backup**: `backend/createAdmin.js` creates an initial admin from `ADMIN_EMAIL` and `ADMIN_PASSWORD` env vars without overwriting existing accounts. MongoDB Atlas automated snapshots handle production backup/recovery.
