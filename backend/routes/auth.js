const express = require("express");
const router = express.Router();
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");
const User = require("../models/User");
const { protect } = require("../middleware/auth");

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

async function findUserByEmail(normalizedEmail, extraFilter = {}) {
  let user = await User.findOne({ email: normalizedEmail, ...extraFilter });
  if (!user) {
    user = await User.findOne({
      email: new RegExp(`^${escapeRegex(normalizedEmail)}$`, "i"),
      ...extraFilter,
    });
  }
  return user;
}

function signUserToken(user, expiresIn = "7d") {
  if (!process.env.JWT_SECRET) {
    throw new Error("JWT_SECRET is not configured");
  }
  return jwt.sign(
    { id: user._id, name: user.name, email: user.email, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn }
  );
}

function serializeUser(user) {
  return {
    id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    phone: user.phone || "",
    address: user.address || "",
    city: user.city || "",
    pincode: user.pincode || "",
    profilePhoto: user.profilePhoto || "",
  };
}

function isValidPhotoSource(src) {
  if (!src) return true;
  return (
    src.startsWith("http://") ||
    src.startsWith("https://") ||
    src.startsWith("/") ||
    /^data:image\/(png|jpe?g|webp|gif);base64,/i.test(src)
  );
}

/**
 * @swagger
 * tags:
 *   name: Auth
 *   description: User authentication endpoints
 */

/**
 * @swagger
 * /api/auth/signup:
 *   post:
 *     summary: Register a new user
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [name, email, password]
 *             properties:
 *               name:
 *                 type: string
 *               email:
 *                 type: string
 *               password:
 *                 type: string
 *     responses:
 *       201:
 *         description: User created successfully
 *       400:
 *         description: User already exists
 */
router.post("/signup", async (req, res) => {
  try {
    const name = String(req.body.name || "").trim();
    const email = String(req.body.email || "").trim().toLowerCase();
    const password = String(req.body.password || "");

    if (!name || !email || !EMAIL_REGEX.test(email) || password.length < 6) {
      console.warn("[Auth Signup] Validation failed", {
        hasName: Boolean(name),
        hasEmail: Boolean(email),
        emailValid: EMAIL_REGEX.test(email),
        passwordLengthOk: password.length >= 6,
      });
      return res.status(400).json({ message: "Valid name, email and password (6+ chars) are required" });
    }

    const existing = await findUserByEmail(email);
    if (existing) {
      console.info("[Auth Signup] Duplicate account rejected", {
        dbName: mongoose.connection?.name || "unknown",
        collection: User.collection?.collectionName || "users",
      });
      return res.status(400).json({ message: "User already exists" });
    }

    const hashed = await bcrypt.hash(password, 10);
    const user = await User.create({ name, email, password: hashed });

    const token = signUserToken(user, "7d");

    console.info("[Auth Signup] User created", {
      dbName: mongoose.connection?.name || "unknown",
      collection: User.collection?.collectionName || "users",
      hasPasswordHash: Boolean(user.password),
      tokenIssued: Boolean(token),
    });

    res.status(201).json({
      message: "Account created successfully",
      token,
      user: serializeUser(user),
    });
  } catch (err) {
    if (err?.code === 11000) {
      return res.status(400).json({ message: "User already exists" });
    }
    console.error("[Auth Signup] Error:", err.message);
    res.status(500).json({ message: "Server error", error: err.message });
  }
});

/**
 * @swagger
 * /api/auth/login:
 *   post:
 *     summary: Login user
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [email, password]
 *             properties:
 *               email:
 *                 type: string
 *               password:
 *                 type: string
 *     responses:
 *       200:
 *         description: Login successful
 *       401:
 *         description: Invalid credentials
 */
router.post("/login", async (req, res) => {
  try {
    const email = String(req.body.email || "").trim().toLowerCase();
    const password = String(req.body.password || "");
    if (!email || !password) {
      console.warn("[Auth Login] Missing credentials", {
        hasEmail: Boolean(email),
        hasPassword: Boolean(password),
      });
      return res.status(400).json({ message: "Email and password are required" });
    }

    const user = await findUserByEmail(email);
    if (!user || user.isActive === false) {
      console.info("[Auth Login] User not found or inactive", {
        dbName: mongoose.connection?.name || "unknown",
        collection: User.collection?.collectionName || "users",
        userFound: Boolean(user),
      });
      return res.status(401).json({ message: "Invalid email or password" });
    }

    const hasPasswordHash = Boolean(user.password);
    const match = hasPasswordHash ? await bcrypt.compare(password, user.password) : false;
    if (!match) {
      console.info("[Auth Login] Password mismatch", {
        userFound: true,
        hasPasswordHash,
        passwordMatch: false,
      });
      return res.status(401).json({ message: "Invalid email or password" });
    }

    const token = signUserToken(user, "7d");

    res.json({
      message: "Login successful",
      token,
      user: serializeUser(user),
    });
  } catch (err) {
    console.error("[Auth Login] Error:", err.message);
    res.status(500).json({ message: "Server error", error: err.message });
  }
});

/**
 * @swagger
 * /api/auth/admin-login:
 *   post:
 *     summary: Admin login
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [email, password]
 *             properties:
 *               email:
 *                 type: string
 *               password:
 *                 type: string
 *     responses:
 *       200:
 *         description: Admin login successful
 *       403:
 *         description: Not an admin
 */
const DUMMY_BCRYPT_HASH =
  "$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy";

router.post("/admin-login", async (req, res) => {
  try {
    const email = String(req.body.email || "").trim().toLowerCase();
    const password = String(req.body.password || "");
    const user = await findUserByEmail(email, { role: "admin" });
    if (!user || user.isActive === false) {
      await bcrypt.compare(password, DUMMY_BCRYPT_HASH);
      return res.status(401).json({ message: "Invalid credentials" });
    }

    const match = user.password ? await bcrypt.compare(password, user.password) : false;
    if (!match) return res.status(401).json({ message: "Invalid credentials" });

    const token = signUserToken(user, "1d");

    res.json({ message: "Admin login successful", token, user: serializeUser(user) });
  } catch (err) {
    console.error("[Auth AdminLogin] Error:", err.message);
    res.status(500).json({ message: "Server error" });
  }
});

/**
 * @swagger
 * /api/auth/me:
 *   get:
 *     summary: Get current logged in user
 *     tags: [Auth]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: User data
 */
router.get("/me", protect, async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select("-password");
    if (!user) return res.status(404).json({ message: "User not found" });
    res.json(serializeUser(user));
  } catch (err) {
    res.status(500).json({ message: "Server error", error: err.message });
  }
});

/**
 * @swagger
 * /api/auth/profile:
 *   put:
 *     summary: Update current user's profile and optionally change password
 *     tags: [Auth]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [name]
 *             properties:
 *               name:
 *                 type: string
 *               phone:
 *                 type: string
 *               address:
 *                 type: string
 *               city:
 *                 type: string
 *               pincode:
 *                 type: string
 *               currentPassword:
 *                 type: string
 *               newPassword:
 *                 type: string
 *     responses:
 *       200:
 *         description: Profile updated
 *       400:
 *         description: Validation error or wrong current password
 */
router.put("/profile", protect, async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ message: "User not found" });

    const name = String(req.body.name || "").trim();
    if (!name) {
      return res.status(400).json({ message: "Name is required" });
    }

    user.name = name;
    if (req.body.phone !== undefined) user.phone = String(req.body.phone).trim();
    if (req.body.address !== undefined) user.address = String(req.body.address).trim();
    if (req.body.city !== undefined) user.city = String(req.body.city).trim();
    if (req.body.pincode !== undefined) user.pincode = String(req.body.pincode).trim();
    if (req.body.profilePhoto !== undefined) {
      const photo = String(req.body.profilePhoto || "").trim();
      if (!isValidPhotoSource(photo)) {
        return res.status(400).json({ message: "Invalid profile photo format" });
      }
      if (photo.length > 1_500_000) {
        return res.status(400).json({ message: "Profile photo is too large. Please choose a smaller image." });
      }
      user.profilePhoto = photo;
    }

    const { currentPassword, newPassword } = req.body;
    if (newPassword) {
      if (String(newPassword).length < 6) {
        return res.status(400).json({ message: "New password must be at least 6 characters" });
      }
      if (!currentPassword) {
        return res.status(400).json({ message: "Current password is required to set a new password" });
      }
      const match = await bcrypt.compare(currentPassword, user.password);
      if (!match) {
        return res.status(400).json({ message: "Current password is incorrect" });
      }
      user.password = await bcrypt.hash(newPassword, 10);
    }

    await user.save();

    const token = signUserToken(user, user.role === "admin" ? "1d" : "7d");

    res.json({
      message: "Profile updated successfully",
      token,
      user: serializeUser(user),
    });
  } catch (err) {
    res.status(500).json({ message: "Failed to update profile", error: err.message });
  }
});

module.exports = router;
