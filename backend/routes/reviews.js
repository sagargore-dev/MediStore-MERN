const express = require("express");
const jwt = require("jsonwebtoken");
const Review = require("../models/Review");

const router = express.Router();

/**
 * @swagger
 * tags:
 *   name: Reviews
 *   description: Customer testimonials and live comments
 */

/**
 * @swagger
 * /api/reviews:
 *   get:
 *     summary: Get latest 3 customer comments
 *     tags: [Reviews]
 *     responses:
 *       200:
 *         description: Latest 3 reviews from MongoDB
 */
router.get("/", async (req, res) => {
  try {
    const reviews = await Review.find().sort({ createdAt: -1 }).limit(3);
    res.json(reviews);
  } catch (err) {
    res.status(500).json({ message: "Failed to load comments", error: err.message });
  }
});

/**
 * @swagger
 * /api/reviews:
 *   post:
 *     summary: Add a live customer comment (stored in MongoDB)
 *     tags: [Reviews]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [name, comment]
 *             properties:
 *               name:
 *                 type: string
 *               comment:
 *                 type: string
 *               rating:
 *                 type: number
 *     responses:
 *       201:
 *         description: Comment saved
 */
router.post("/", async (req, res) => {
  try {
    const name = String(req.body.name || "").trim();
    const comment = String(req.body.comment || "").trim();
    const ratingNum = Number(req.body.rating ?? 5);
    const rating = Number.isFinite(ratingNum) ? Math.min(5, Math.max(1, Math.round(ratingNum))) : 5;

    if (!name || !comment) {
      return res.status(400).json({ message: "Name and comment are required" });
    }

    let userId;
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith("Bearer ")) {
      try {
        const decoded = jwt.verify(authHeader.split(" ")[1], process.env.JWT_SECRET);
        userId = decoded.id;
      } catch {
        // Allow guest reviews even if a client token is stale
      }
    }

    const review = await Review.create({ name, comment, rating, user: userId });
    res.status(201).json({ message: "Comment added successfully", review });
  } catch (err) {
    res.status(500).json({ message: "Failed to save comment", error: err.message });
  }
});

module.exports = router;
