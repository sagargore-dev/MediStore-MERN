const express = require("express");
const crypto = require("crypto");
const router = express.Router();
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");
const { OAuth2Client } = require("google-auth-library");
const User = require("../models/User");
const { protect } = require("../middleware/auth");
const {
  sendPasswordResetEmail,
  isPasswordResetConfigured,
} = require("../utils/mailer");

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const ADDRESS_TYPES = new Set(["home", "work", "other"]);
const GENDERS = new Set(["", "male", "female", "other"]);
const DUMMY_BCRYPT_HASH =
  "$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy";

let cachedGoogleClient = null;
let cachedGoogleClientId = "";

function getGoogleOAuthClient() {
  const clientId = String(process.env.GOOGLE_CLIENT_ID || "").trim();
  if (!clientId || /^your_|placeholder|example/i.test(clientId)) return null;
  if (!cachedGoogleClient || cachedGoogleClientId !== clientId) {
    cachedGoogleClient = new OAuth2Client(clientId);
    cachedGoogleClientId = clientId;
  }
  return { client: cachedGoogleClient, clientId };
}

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
    alternatePhone: user.alternatePhone || "",
    address: user.address || "",
    landmark: user.landmark || "",
    city: user.city || "",
    state: user.state || "",
    pincode: user.pincode || "",
    addressType: user.addressType || "home",
    gender: user.gender || "",
    dateOfBirth: user.dateOfBirth || "",
    profilePhoto: user.profilePhoto || "",
    authProvider: user.authProvider || "local",
    hasPassword: Boolean(user.password),
  };
}

function extractProfileUpdates(body, { partial = false } = {}) {
  const updates = {};
  const setString = (field, maxLen) => {
    if (!partial || body[field] !== undefined) {
      if (body[field] !== undefined) {
        updates[field] = String(body[field] || "").trim().slice(0, maxLen);
      }
    }
  };

  setString("phone", 20);
  setString("alternatePhone", 20);
  setString("address", 300);
  setString("landmark", 150);
  setString("city", 100);
  setString("state", 100);
  setString("pincode", 12);
  setString("dateOfBirth", 20);

  if (body.addressType !== undefined) {
    const type = String(body.addressType || "").trim().toLowerCase();
    updates.addressType = ADDRESS_TYPES.has(type) ? type : "home";
  }
  if (body.gender !== undefined) {
    const gender = String(body.gender || "").trim().toLowerCase();
    if (!GENDERS.has(gender)) {
      return { error: "Invalid gender value" };
    }
    updates.gender = gender;
  }

  if (updates.phone) {
    const digits = updates.phone.replace(/\D/g, "");
    if (digits.length < 10 || digits.length > 15) {
      return { error: "Phone number must contain 10 to 15 digits" };
    }
  }
  if (updates.alternatePhone) {
    const digits = updates.alternatePhone.replace(/\D/g, "");
    if (digits.length < 10 || digits.length > 15) {
      return { error: "Alternate phone number must contain 10 to 15 digits" };
    }
  }
  if (updates.pincode) {
    const digits = updates.pincode.replace(/\D/g, "");
    if (digits.length < 5 || digits.length > 10) {
      return { error: "Please enter a valid PIN / postal code" };
    }
  }

  return { updates };
}

function resolveFrontendOrigin(req) {
  const configured = (process.env.FRONTEND_URL || "")
    .split(",")
    .map((u) => u.trim().replace(/\/$/, ""))
    .filter(Boolean);
  const allowlist = Array.isArray(req.app?.locals?.allowedOrigins)
    ? req.app.locals.allowedOrigins
    : [
        "http://localhost:3000",
        "http://localhost:5173",
        "http://localhost:4173",
        "https://medi-store-mern.vercel.app",
        ...configured,
      ];

  const reqOrigin = String(req.get("origin") || "").trim().replace(/\/$/, "");
  if (reqOrigin && allowlist.includes(reqOrigin)) {
    return reqOrigin;
  }
  if (configured.length > 0) {
    return configured[0];
  }
  return process.env.NODE_ENV === "production"
    ? "https://medi-store-mern.vercel.app"
    : "http://localhost:3000";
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
 * /api/auth/config:
 *   get:
 *     summary: Get public authentication capabilities (Google Client ID and email reset status)
 *     tags: [Auth]
 *     responses:
 *       200:
 *         description: Public auth config
 */
router.get("/config", (req, res) => {
  const google = getGoogleOAuthClient();
  res.json({
    googleClientId: google ? google.clientId : "",
    googleAuthEnabled: Boolean(google),
    passwordResetEnabled: isPasswordResetConfigured(),
  });
});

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
 *               phone:
 *                 type: string
 *               address:
 *                 type: string
 *               landmark:
 *                 type: string
 *               city:
 *                 type: string
 *               state:
 *                 type: string
 *               pincode:
 *                 type: string
 *               addressType:
 *                 type: string
 *     responses:
 *       201:
 *         description: User created successfully
 *       400:
 *         description: Validation error or user already exists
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

    const { updates: profileUpdates, error: profileError } = extractProfileUpdates(req.body);
    if (profileError) {
      return res.status(400).json({ message: profileError });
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
    const user = await User.create({
      name,
      email,
      password: hashed,
      authProvider: "local",
      ...profileUpdates,
    });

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
    res.status(500).json({ message: "Server error" });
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
      await bcrypt.compare(password, DUMMY_BCRYPT_HASH);
      console.info("[Auth Login] User not found or inactive", {
        dbName: mongoose.connection?.name || "unknown",
        collection: User.collection?.collectionName || "users",
        userFound: Boolean(user),
      });
      return res.status(401).json({ message: "Invalid email or password" });
    }

    const hasPasswordHash = Boolean(user.password);
    if (!hasPasswordHash) {
      await bcrypt.compare(password, DUMMY_BCRYPT_HASH);
      return res.status(401).json({
        message: "This account uses Google Sign-In. Please continue with Google or use Forgot Password to set a password.",
      });
    }

    const match = await bcrypt.compare(password, user.password);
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
    res.status(500).json({ message: "Server error" });
  }
});

/**
 * @swagger
 * /api/auth/google:
 *   post:
 *     summary: Sign in or register using a verified Google ID token
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [credential]
 *             properties:
 *               credential:
 *                 type: string
 *     responses:
 *       200:
 *         description: Google authentication successful
 *       401:
 *         description: Invalid or unverified Google token
 */
router.post("/google", async (req, res) => {
  try {
    const googleConfig = getGoogleOAuthClient();
    if (!googleConfig) {
      return res.status(503).json({
        message: "Google Sign-In is not configured on the server yet.",
      });
    }

    const credential = String(req.body.credential || "").trim();
    if (!credential) {
      return res.status(400).json({ message: "Google credential token is required" });
    }

    let payload;
    try {
      const ticket = await googleConfig.client.verifyIdToken({
        idToken: credential,
        audience: googleConfig.clientId,
      });
      payload = ticket.getPayload();
    } catch (verifyErr) {
      console.warn("[Auth Google] Token verification failed");
      return res.status(401).json({ message: "Invalid or expired Google Sign-In session. Please try again." });
    }

    const email = String(payload?.email || "").trim().toLowerCase();
    const googleId = String(payload?.sub || "").trim();
    if (!payload?.email_verified || !email || !googleId) {
      return res.status(401).json({ message: "Google account email is not verified" });
    }

    let user = await User.findOne({ googleId });
    if (!user) {
      user = await findUserByEmail(email);
    }

    if (user) {
      if (user.isActive === false) {
        return res.status(401).json({ message: "Account is deactivated" });
      }
      if (user.role === "admin") {
        return res.status(403).json({
          message: "Admin accounts must sign in through the admin portal.",
        });
      }
      let modified = false;
      if (!user.googleId) {
        user.googleId = googleId;
        modified = true;
      }
      if (!user.profilePhoto && payload.picture && isValidPhotoSource(payload.picture)) {
        user.profilePhoto = payload.picture;
        modified = true;
      }
      if (modified) {
        await user.save();
      }

      const token = signUserToken(user, "7d");
      return res.json({
        message: "Google sign-in successful",
        token,
        user: serializeUser(user),
        isNewUser: false,
      });
    }

    const displayName = String(payload.name || email.split("@")[0] || "Customer")
      .trim()
      .slice(0, 100);
    const picture = payload.picture && isValidPhotoSource(payload.picture) ? payload.picture : "";

    const createdUser = await User.create({
      name: displayName,
      email,
      password: "",
      authProvider: "google",
      googleId,
      profilePhoto: picture,
      role: "user",
      isActive: true,
    });

    const token = signUserToken(createdUser, "7d");
    res.status(201).json({
      message: "Account created with Google successfully",
      token,
      user: serializeUser(createdUser),
      isNewUser: true,
    });
  } catch (err) {
    console.error("[Auth Google] Error:", err.message);
    res.status(500).json({ message: "Google sign-in failed. Please try again." });
  }
});

function hashResetOtp(email, otp) {
  return crypto
    .createHash("sha256")
    .update(`${String(email || "").trim().toLowerCase()}:${String(otp || "").trim()}`)
    .digest("hex");
}

function verifyResetOtpHash(email, otp, storedHash) {
  if (!storedHash || !/^[a-f0-9]{64}$/i.test(storedHash)) return false;
  const candidateHash = hashResetOtp(email, otp);
  return crypto.timingSafeEqual(
    Buffer.from(candidateHash, "hex"),
    Buffer.from(storedHash, "hex")
  );
}

/**
 * @swagger
 * /api/auth/forgot-password:
 *   post:
 *     summary: Send a 6-digit password reset OTP using the configured free email gateway
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [email]
 *             properties:
 *               email:
 *                 type: string
 *     responses:
 *       200:
 *         description: OTP email queued if customer account exists
 */
router.post("/forgot-password", async (req, res) => {
  try {
    if (!isPasswordResetConfigured()) {
      return res.status(503).json({
        message: "Password reset email service is not configured yet. Please contact support.",
      });
    }

    const email = String(req.body.email || "").trim().toLowerCase();
    if (!email || !EMAIL_REGEX.test(email)) {
      return res.status(400).json({ message: "Please enter a valid email address" });
    }

    const genericSuccess = {
      message:
        "If an account with that email exists, we have sent a 6-digit OTP to your email (valid for 10 minutes).",
    };

    const user = await findUserByEmail(email);
    if (!user || user.isActive === false || user.role === "admin") {
      console.info("[Auth ForgotPassword] Skipped", {
        reason: !user
          ? "user_not_found"
          : user.role === "admin"
            ? "admin_account"
            : "inactive_account",
      });
      return res.json(genericSuccess);
    }

    const otp = String(crypto.randomInt(100000, 1000000));
    user.resetPasswordTokenHash = hashResetOtp(user.email, otp);
    user.resetPasswordExpires = new Date(Date.now() + 10 * 60 * 1000);
    user.resetPasswordAttempts = 0;
    await user.save();

    const mailResult = await sendPasswordResetEmail({
      to: user.email,
      name: user.name,
      otp,
      expiresMinutes: 10,
    });

    console.info("[Auth ForgotPassword] OTP email dispatched", {
      provider: mailResult?.provider || "unknown",
    });

    res.json(genericSuccess);
  } catch (err) {
    console.error("[Auth ForgotPassword] Error:", err.message);
    if (err.code === "MAILER_NOT_CONFIGURED") {
      return res.status(503).json({
        message: "Password reset email service is not configured yet.",
      });
    }
    res.status(500).json({
      message: "Unable to send password reset OTP right now. Please try again shortly.",
    });
  }
});

/**
 * @swagger
 * /api/auth/reset-password:
 *   post:
 *     summary: Reset password using the 6-digit emailed OTP
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [email, otp, password]
 *             properties:
 *               email:
 *                 type: string
 *               otp:
 *                 type: string
 *               password:
 *                 type: string
 *     responses:
 *       200:
 *         description: Password reset successful
 *       400:
 *         description: Invalid or expired OTP
 */
router.post("/reset-password", async (req, res) => {
  try {
    const email = String(req.body.email || "").trim().toLowerCase();
    const otp = String(req.body.otp || "").trim();
    const newPassword = String(req.body.password || "");

    if (!email || !EMAIL_REGEX.test(email)) {
      return res.status(400).json({ message: "Please enter a valid email address." });
    }
    if (!/^\d{6}$/.test(otp)) {
      return res.status(400).json({ message: "Please enter the valid 6-digit OTP sent to your email." });
    }
    if (newPassword.length < 6) {
      return res.status(400).json({ message: "New password must be at least 6 characters." });
    }

    const user = await findUserByEmail(email, { role: "user" });
    if (
      !user ||
      user.isActive === false ||
      !user.resetPasswordTokenHash ||
      !user.resetPasswordExpires ||
      user.resetPasswordExpires <= new Date()
    ) {
      return res.status(400).json({
        message: "OTP is invalid or has expired. Please request a new OTP.",
      });
    }

    if ((user.resetPasswordAttempts || 0) >= 5) {
      user.resetPasswordTokenHash = "";
      user.resetPasswordExpires = null;
      user.resetPasswordAttempts = 0;
      await user.save();
      return res.status(400).json({
        message: "Too many incorrect OTP attempts. Please request a new OTP.",
      });
    }

    if (!verifyResetOtpHash(user.email, otp, user.resetPasswordTokenHash)) {
      const nextAttempts = (user.resetPasswordAttempts || 0) + 1;
      user.resetPasswordAttempts = nextAttempts;
      if (nextAttempts >= 5) {
        user.resetPasswordTokenHash = "";
        user.resetPasswordExpires = null;
        user.resetPasswordAttempts = 0;
        await user.save();
        return res.status(400).json({
          message: "Too many incorrect OTP attempts. Please request a new OTP.",
        });
      }
      await user.save();
      return res.status(400).json({
        message: `Incorrect OTP. You have ${5 - nextAttempts} attempt(s) remaining.`,
      });
    }

    user.password = await bcrypt.hash(newPassword, 10);
    user.resetPasswordTokenHash = "";
    user.resetPasswordExpires = null;
    user.resetPasswordAttempts = 0;
    await user.save();

    res.json({
      message: "Password has been reset successfully. Please log in with your new password.",
    });
  } catch (err) {
    console.error("[Auth ResetPassword] Error:", err.message);
    res.status(500).json({ message: "Failed to reset password. Please try again." });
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
 *       401:
 *         description: Invalid credentials
 */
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
    const user = await User.findById(req.user.id).select(
      "-password -resetPasswordTokenHash -resetPasswordExpires -resetPasswordAttempts"
    );
    if (!user) return res.status(404).json({ message: "User not found" });
    res.json(serializeUser(user));
  } catch (err) {
    res.status(500).json({ message: "Server error" });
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
 *               alternatePhone:
 *                 type: string
 *               address:
 *                 type: string
 *               landmark:
 *                 type: string
 *               city:
 *                 type: string
 *               state:
 *                 type: string
 *               pincode:
 *                 type: string
 *               addressType:
 *                 type: string
 *               gender:
 *                 type: string
 *               dateOfBirth:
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

    const { updates: profileUpdates, error: profileError } = extractProfileUpdates(req.body, {
      partial: true,
    });
    if (profileError) {
      return res.status(400).json({ message: profileError });
    }

    user.name = name.slice(0, 100);
    Object.assign(user, profileUpdates);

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
      if (user.password) {
        if (!currentPassword) {
          return res.status(400).json({ message: "Current password is required to set a new password" });
        }
        const match = await bcrypt.compare(currentPassword, user.password);
        if (!match) {
          return res.status(400).json({ message: "Current password is incorrect" });
        }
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
    res.status(500).json({ message: "Failed to update profile" });
  }
});

router._helpers = {
  extractProfileUpdates,
  serializeUser,
  resolveFrontendOrigin,
  isValidPhotoSource,
  hashResetOtp,
  verifyResetOtpHash,
};

module.exports = router;
