const express = require("express");
const jwt = require("jsonwebtoken");
const Review = require("../models/Review");
const { protect, adminOnly } = require("../middleware/auth");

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
 *     summary: Get all visible customer comments
 *     tags: [Reviews]
 *     responses:
 *       200:
 *         description: Visible reviews from MongoDB
 */
router.get("/", async (req, res) => {
  try {
    const reviews = await Review.find({ isApproved: { $ne: false } })
      .sort({ createdAt: -1 });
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

/**
 * @swagger
 * /api/reviews/admin/all:
 *   get:
 *     summary: Get all customer comments for admin moderation
 *     tags: [Reviews]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: List of all reviews
 */
router.get("/admin/all", protect, adminOnly, async (req, res) => {
  try {
    const reviews = await Review.find()
      .populate("user", "name email")
      .sort({ createdAt: -1 });
    res.json(reviews);
  } catch (err) {
    res.status(500).json({ message: "Failed to load comments", error: err.message });
  }
});

/**
 * @swagger
 * /api/reviews/admin/{id}/status:
 *   put:
 *     summary: Toggle comment visibility (approved/hidden)
 *     tags: [Reviews]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Comment visibility updated
 */
router.put("/admin/:id/status", protect, adminOnly, async (req, res) => {
  try {
    if (typeof req.body.isApproved !== "boolean") {
      return res.status(400).json({ message: "isApproved boolean is required" });
    }
    const review = await Review.findByIdAndUpdate(
      req.params.id,
      { isApproved: req.body.isApproved },
      { new: true }
    ).populate("user", "name email");
    if (!review) {
      return res.status(404).json({ message: "Comment not found" });
    }
    res.json({ message: "Comment updated", review });
  } catch (err) {
    res.status(500).json({ message: "Failed to update comment", error: err.message });
  }
});

/**
 * @swagger
 * /api/reviews/admin/{id}:
 *   delete:
 *     summary: Delete a customer comment
 *     tags: [Reviews]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Comment deleted
 */
router.delete("/admin/:id", protect, adminOnly, async (req, res) => {
  try {
    const deleted = await Review.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ message: "Comment not found" });
    }
    res.json({ message: "Comment deleted" });
  } catch (err) {
    res.status(500).json({ message: "Failed to delete comment", error: err.message });
  }
});

module.exports = router;
