# 🏥 MediStore — MERN Stack E-Commerce Platform

A modern, full-stack healthcare e-commerce platform built using the **MERN Stack (MongoDB, Express.js, React.js, and Node.js)**. MediStore provides a seamless shopping experience with secure authentication, shopping cart management, order processing, payment options, and a dedicated administrator dashboard.

Designed with responsive UI, RESTful APIs, JWT-based authentication, and Swagger API documentation.

---

## 📌 Table of Contents

- [Overview](#-overview)
- [Key Features](#-key-features)
- [Technology Stack](#-technology-stack)
- [Project Architecture](#-project-architecture)
- [Getting Started](#-getting-started)
- [Environment Configuration](#-environment-configuration)
- [Admin Account Setup](#-admin-account-setup)
- [API Documentation](#-api-documentation)
- [API Endpoints](#-api-endpoints)
- [Authentication Flow](#-authentication-flow)
- [Responsive Design](#-responsive-design)
- [Security Considerations](#-security-considerations)
- [Future Enhancements](#-future-enhancements)
- [Author](#-author)

---

## 🚀 Overview

**MediStore** is a full-stack healthcare shopping application that transforms a frontend-only project into a complete MERN-based e-commerce platform.

The application supports two primary user roles:

**Customer**
- Browse and search available products.
- Add products to the shopping cart.
- Manage product quantities.
- Place orders using available payment options.
- Track order status.
- Manage account authentication.

**Administrator**
- Access a dedicated admin dashboard.
- Monitor platform statistics.
- Manage customer orders.
- View registered users.
- Manage contact form submissions.
- Update order and contact statuses.
- Create additional administrator accounts.

---

## ✨ Key Features

### 🛒 Customer Features

- Product browsing and shopping experience.
- Dynamic product search with live suggestions.
- Add to Cart and Buy Now functionality.
- Shopping cart with quantity management.
- Remove products from cart.
- Persistent cart using localStorage.
- Multi-step checkout experience.
- Multiple payment options via MediStore Custom Mock Payment Gateway (no PAN, bank account, or KYC required):
  - UPI Payment simulation (custom/quick test UPI IDs)
  - Debit/Credit Card simulation (Visa, Mastercard, RuPay test cards)
  - Payment success & failure simulation
  - MongoDB payment records & order confirmation
  - Cash on Delivery (COD)
- Order history and order status tracking.
- User registration and login.
- Dynamic navigation based on authentication status.
- Contact form integration.

### ⚙️ Admin Dashboard

- Dedicated administrator authentication.
- Dashboard with platform statistics.
- Order management.
- Customer management.
- Contact submission management.
- Order status updates.
- Contact status updates.
- Admin account creation.
- Protected administrator routes.

### 🔐 Authentication & Authorization

- JWT-based authentication.
- Password hashing using bcrypt.
- Role-based access control.
- Protected API routes.
- Separate administrator login.
- Persistent authentication using localStorage and React Context.

### 📱 Responsive UI

- Mobile-friendly interface.
- Tablet-optimized layouts.
- Desktop layout preservation.
- Responsive navigation.
- Adaptive product grids.

### 📚 Developer Experience

- RESTful API architecture.
- Swagger API documentation.
- Modular Express routes.
- Reusable React components.
- Centralized authentication and cart state.

---

## 🧰 Technology Stack

| Category | Technologies |
|---|---|
| Frontend | React.js, JavaScript, HTML5, CSS3 |
| Backend | Node.js, Express.js |
| Database | MongoDB, Mongoose |
| Authentication | JWT, bcryptjs |
| State Management | React Context API |
| API Architecture | REST API |
| API Documentation | Swagger / OpenAPI |
| Development Tools | VS Code, npm, Nodemon |
| API Testing | Swagger UI, Postman |

---

## 📂 Project Architecture

```text
MediStore-MERN/
│
├── backend/
│   ├── models/
│   │   ├── User.js
│   │   ├── Order.js
│   │   ├── Payment.js
│   │   └── Contact.js
│   │
│   ├── routes/
│   │   ├── auth.js
│   │   ├── orders.js
│   │   ├── payment.js
│   │   ├── contact.js
│   │   └── admin.js
│   │
│   ├── middleware/
│   │   └── auth.js
│   │
│   ├── server.js
│   ├── .env
│   └── package.json
│
├── frontend/
│   └── src/
│       ├── context/
│       │   └── AuthContext.js
│       │
│       ├── components/
│       │   ├── HomeNavbar.jsx
│       │   └── Footer.jsx
│       │
│       ├── pages/
│       │   ├── Home.jsx
│       │   ├── Cart.jsx
│       │   ├── Payment.jsx
│       │   ├── PaymentStatus.jsx
│       │   ├── Orders.jsx
│       │   ├── Login.jsx
│       │   ├── Signup.jsx
│       │   ├── Contact.jsx
│       │   ├── About.jsx
│       │   └── Services.jsx
│       │
│       ├── admin/
│       │   ├── AdminLogin.jsx
│       │   └── AdminDashboard.jsx
│       │
│       └── App.js
│
└── README.md
```

---

## 💻 Getting Started

Follow these instructions to set up and run MediStore locally.

### Prerequisites

Make sure the following software is installed:

- [Node.js](https://nodejs.org/) — Version 18 or later
- [MongoDB Community Server](https://www.mongodb.com/try/download/community) or MongoDB Atlas
- [Git](https://git-scm.com/)
- Code editor (VS Code recommended)

### 1. Clone the Repository

```bash
git clone YOUR_REPOSITORY_URL
cd MediStore-MERN
```

Replace `YOUR_REPOSITORY_URL` with your actual GitHub repository URL.

### 2. Backend Installation

```bash
cd backend
npm install
```

### 3. Configure Environment Variables

Create a `.env` file inside the `backend` directory.

```env
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/medistore
JWT_SECRET=replace_with_a_strong_random_secret
ADMIN_SECRET=replace_with_an_admin_secret
```

For MongoDB Atlas, use your Atlas connection string instead.

### 4. Start the Backend Server

Development mode:

```bash
npm run dev
```

Production mode:

```bash
npm start
```

Backend URL:

```text
http://localhost:5000
```

### 5. Frontend Installation

Open another terminal:

```bash
cd frontend
npm install
```

Start the React development server:

```bash
npm start
```

Frontend URL:

```text
http://localhost:3000
```

---

## 👨‍💻 Admin Account Setup

MediStore supports role-based administrator authentication.

To create your first administrator account, register a normal user and then promote that account to the admin role.

**Option 1: MongoDB Compass**

1. Start the backend server.
2. Open MongoDB Compass.
3. Connect to your MongoDB database.
4. Open the `medistore` database.
5. Select the `users` collection.
6. Find the account you registered.
7. Edit the `role` field from `user` to `admin`.
8. Save the document.

Example:

```json
{
  "name": "MediStore Admin",
  "email": "admin@medistore.com",
  "role": "admin"
}
```

Keep the existing password hash and other required fields unchanged.

**Option 2: MongoDB Shell**

```javascript
use medistore

db.users.updateOne(
  { email: "admin@medistore.com" },
  { $set: { role: "admin" } }
)
```

After updating the role, log in through the administrator login page.

> **Security:** Never expose administrator credentials or database access publicly. Use a strong password and protect administrator account creation.

---

## 📚 API Documentation

MediStore uses Swagger UI to provide interactive REST API documentation.

Once the backend server is running, visit:

**http://localhost:5000/api-docs**

Available documentation features:

- API endpoint descriptions.
- Request parameters and body schemas.
- Response information.
- JWT authentication support.
- Interactive API testing.

---

## 🔌 API Endpoints

### Authentication APIs

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/auth/signup` | Register a new user |
| POST | `/api/auth/login` | Authenticate user |
| POST | `/api/auth/admin-login` | Administrator login |
| GET | `/api/auth/me` | Get authenticated user |

### Order Management APIs

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/orders` | Place a new Cash on Delivery order |
| GET | `/api/orders/my` | Retrieve customer orders |
| GET | `/api/orders/admin/all` | Retrieve all orders |
| PUT | `/api/orders/admin/:id/status` | Update order status |

### Payment APIs (Custom Mock Gateway)

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/payment/initiate` | Initiate mock UPI/Card payment & create pending Order/Payment |
| POST | `/api/payment/process` | Simulate payment success or failure & update MongoDB |
| GET | `/api/payment/my` | Retrieve current user's payment records |
| GET | `/api/payment/admin/all` | Admin - Retrieve all payments & summary stats |
| PUT | `/api/payment/admin/:id/status` | Admin - Update payment status / issue mock refund |

### Contact APIs

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/contact` | Submit contact form |
| GET | `/api/contact/admin/all` | Retrieve all submissions |
| PUT | `/api/contact/admin/:id/status` | Update contact status |

### Administrator APIs

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/admin/users` | Retrieve all users |
| DELETE | `/api/admin/users/:id` | Delete a user |
| POST | `/api/admin/create-admin` | Create administrator |
| GET | `/api/admin/stats` | Retrieve dashboard statistics |

**Note:** Protected endpoints require valid JWT authentication. Administrator endpoints additionally require administrator authorization.

---

## 🔐 Authentication Flow

```text
          Customer Registration
                  |
                  v
           MongoDB Database
                  |
                  v
             User Login
                  |
                  v
             JWT Token
                  |
                  v
          React AuthContext
                  |
          +-------+-------+
          |               |
          v               v
      Customer         Admin
          |               |
          v               v
     Shopping Cart    Dashboard
          |               |
          v               v
      Checkout       Manage Orders
          |           Manage Users
          v           View Contacts
     Place Order      View Statistics
```

### Authentication Process

1. Users register through the signup page.
2. User information is stored in MongoDB.
3. Passwords are hashed before storage.
4. Successful login generates a JWT token.
5. Authentication state is managed through React Context.
6. Protected routes verify user authentication.
7. Admin routes additionally verify the user's role.

---

## 📱 Responsive Design

MediStore supports multiple screen sizes.

| Device | Breakpoint | Layout |
|---|---|---|
| Mobile | ≤ 600px | Single-column layout |
| Tablet | ≤ 960px | Two-column product layout |
| Desktop | > 960px | Full desktop layout |

The responsive design ensures a consistent shopping experience across mobile phones, tablets, and desktop devices.

---

## 🛡 Security Considerations

The project implements several authentication and security mechanisms:

- JWT-based authentication.
- Password hashing using bcrypt.
- Protected backend routes.
- Role-based administrator authorization.
- Environment variables for sensitive configuration.
- Separation of customer and administrator access.

**Production recommendations:**

- Never commit `.env` files to GitHub.
- Add `.env` to `.gitignore`.
- Use a strong, randomly generated JWT secret.
- Configure HTTPS in production.
- Validate and sanitize incoming API requests.
- Add rate limiting to authentication endpoints.
- Implement secure token handling and expiration.
- Never expose database credentials in frontend code.
- Integrate a real payment gateway before accepting online payments.

---

## 🔮 Future Enhancements

Potential improvements for future versions:

- [x] Custom Mock Payment Gateway with MongoDB records & Admin payment management.
- [ ] Product management dashboard.
- [ ] Product reviews and ratings.
- [ ] Wishlist functionality.
- [ ] Email notifications.
- [ ] Forgot password and reset password.
- [ ] Advanced product filtering and sorting.
- [ ] Inventory and stock management.
- [ ] Sales analytics and reporting.
- [ ] Docker deployment.
- [ ] Cloud hosting and CI/CD integration.

---

## 👨‍💻 Author

**Sagar Gore**

Full-Stack Developer | React.js | Node.js | Python | Data Science

- GitHub: [Add Your GitHub Profile](https://github.com/)
- LinkedIn: [Add Your LinkedIn Profile](https://www.linkedin.com/)

---

## 📄 License

This project is developed for educational and portfolio purposes.

Add an appropriate open-source license before distributing the project publicly.

---

<p align="center">
  <strong>🏥 MediStore — Making Healthcare Shopping Smarter.</strong>
  <br />
  Built with ❤️ using the MERN Stack.
</p>

<!-- 
Usage
Admin Login URL: http://localhost:3000/ms-portal-x9k2 (or /ms-portal-x9k2/login)
Admin Dashboard URL: http://localhost:3000/ms-portal-x9k2/dashboard
To use your own custom path anytime, change VITE_ADMIN_PATH in frontend/.env and restart the frontend server. -->