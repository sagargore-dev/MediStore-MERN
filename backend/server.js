
const path = require("path");
require("dotenv").config({ path: path.join(__dirname, ".env"), override: true });

const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const swaggerJsdoc = require("swagger-jsdoc");
const swaggerUi = require("swagger-ui-express");
const {
  createKeepAliveMonitor,
  shouldAutoStartInServer,
} = require("./utils/keepAlive");
const { securityHeaders, createRateLimiter } = require("./middleware/security");

const app = express();
app.disable("x-powered-by");
const trustProxy =
  process.env.TRUST_PROXY !== undefined
    ? process.env.TRUST_PROXY === "true" || process.env.TRUST_PROXY === "1"
      ? 1
      : false
    : process.env.RENDER === "true"
      ? 1
      : false;
app.set("trust proxy", trustProxy);
const keepAliveMonitor = createKeepAliveMonitor();

// ===============================
// CORS CONFIGURATION
// ===============================

const allowedOrigins = [
  "http://localhost:3000",
  "http://localhost:5173",
  "http://localhost:4173",
  "http://127.0.0.1:3000",
  "http://127.0.0.1:5173",
  "http://127.0.0.1:4173",
  "https://medi-store-mern.vercel.app",

  ...(process.env.FRONTEND_URL || "")
    .split(",")
    .map((url) => url.trim().replace(/\/$/, ""))
    .filter(Boolean),
];
app.locals.allowedOrigins = allowedOrigins;

app.use(
  cors({
    origin: (origin, callback) => {
      // Allow requests without an Origin header (e.g. local tools)
      if (!origin) {
        return callback(null, true);
      }

      const normalizedOrigin = origin.replace(/\/$/, "");

      if (allowedOrigins.includes(normalizedOrigin)) {
        return callback(null, true);
      }

      console.warn("Blocked CORS origin:", origin);
      return callback(new Error("Not allowed by CORS"));
    },
    credentials: true,
  })
);

// ===============================
// BODY PARSER
// ===============================

app.use(securityHeaders);
app.use(express.json({ limit: "2mb" }));
app.use(express.urlencoded({ extended: true, limit: "2mb" }));
app.use(keepAliveMonitor.trackActivityMiddleware);

// ===============================
// SWAGGER CONFIGURATION
// ===============================

const swaggerOptions = {
  definition: {
    openapi: "3.0.0",
    info: {
      title: "MediStore API",
      version: "1.0.0",
      description:
        "MediStore MERN Stack API - Manage authentication, orders, contacts, and admin panel",
      contact: {
        name: "MediStore Support",
        email: "sagargore7200@gmail.com",
      },
    },
    servers: [
      {
        url: process.env.API_URL || "http://localhost:5000",
        description: "MediStore API Server",
      },
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: "http",
          scheme: "bearer",
          bearerFormat: "JWT",
        },
      },
    },
    security: [{ bearerAuth: [] }],
  },
  apis: [path.join(__dirname, "routes/*.js")],
};

const swaggerSpec = swaggerJsdoc(swaggerOptions);

app.use(
  "/api-docs",
  swaggerUi.serve,
  swaggerUi.setup(swaggerSpec, {
    customCss: ".swagger-ui .topbar { background-color: #00bfa5; }",
    customSiteTitle: "MediStore API Docs",
  })
);

// ===============================
// API ROUTES
// ===============================

const authRateLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 30,
  message: "Too many authentication attempts. Please wait a few minutes and try again.",
});

const contactRateLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 15,
  message: "Too many contact requests. Please wait a few minutes and try again.",
});

const reviewRateLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 15,
  message: "Too many review submissions. Please wait a few minutes and try again.",
});

const passwordResetRateLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: "Too many password reset attempts. Please wait a few minutes and try again.",
});

app.use("/api/auth/login", authRateLimiter);
app.use("/api/auth/signup", authRateLimiter);
app.use("/api/auth/admin-login", authRateLimiter);
app.use("/api/auth/google", authRateLimiter);
app.use("/api/auth/forgot-password", passwordResetRateLimiter);
app.use("/api/auth/reset-password", passwordResetRateLimiter);
app.use("/api/auth", require("./routes/auth"));
app.use("/api/orders", require("./routes/orders"));
app.use("/api/payment", require("./routes/payment"));
app.post("/api/contact", contactRateLimiter);
app.use("/api/contact", require("./routes/contact"));
app.post("/api/reviews", reviewRateLimiter);
app.use("/api/reviews", require("./routes/reviews"));
app.use("/api/products", require("./routes/products"));
app.use("/api/admin", require("./routes/admin"));

// ===============================
// HEALTH CHECK
// ===============================

app.get("/", (req, res) => {
  res.status(200).json({
    success: true,
    message: "MediStore API running",
    database:
      mongoose.connection.readyState === 1 ? "Connected" : "Disconnected",
    docs: "/api-docs",
  });
});

app.get("/api/health", (req, res) => {
  const dbConnected = mongoose.connection.readyState === 1;

  res.status(200).json({
    success: true,
    status: dbConnected ? "ok" : "degraded",
    message: "MediStore API is healthy",
    database: dbConnected ? "Connected" : "Disconnected",
    uptimeSeconds: Math.floor(process.uptime()),
    timestamp: new Date().toISOString(),
  });
});

// ===============================
// 404 HANDLER
// ===============================

app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: "API endpoint not found",
  });
});

// ===============================
// ERROR HANDLER
// ===============================

app.use((err, req, res, next) => {
  console.error("API Error:", err.message);

  if (err.message === "Not allowed by CORS") {
    return res.status(403).json({
      success: false,
      message: "Origin not allowed by CORS",
    });
  }

  res.status(500).json({
    success: false,
    message: "Internal server error",
  });
});

// ===============================
// DATABASE & SERVER START
// ===============================

const PORT = process.env.PORT || 5000;

async function startServer() {
  try {
    if (!process.env.MONGO_URI) {
      throw new Error("MONGO_URI is missing in environment variables");
    }

    // Force IPv4 sockets so Node 22+/Windows does not hit Atlas TLS alert 80 over unwhitelisted IPv6
    await mongoose.connect(process.env.MONGO_URI, {
      family: 4,
      serverSelectionTimeoutMS: 10000,
    });

    console.log("MongoDB Atlas Connected");

    app.listen(PORT, "0.0.0.0", () => {
      console.log(`MediStore API running on port ${PORT}`);
      console.log(`Swagger Docs: http://localhost:${PORT}/api-docs`);

      if (shouldAutoStartInServer()) {
        void keepAliveMonitor.start();
      } else {
        console.log(
          '[KeepAlive] Inactive in local development (set KEEP_ALIVE_ENABLED=true or run "npm run monitor" to start)'
        );
      }
    });
  } catch (error) {
    console.error("Server startup failed:", error.message);
    process.exit(1);
  }
}

startServer();
