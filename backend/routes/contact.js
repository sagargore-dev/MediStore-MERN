const express = require("express");
const router = express.Router();
const Contact = require("../models/Contact");
const { protect, adminOnly } = require("../middleware/auth");

/**
 * @swagger
 * tags:
 *   name: Contact
 *   description: Contact form management
 */

/**
 * @swagger
 * /api/contact:
 *   post:
 *     summary: Submit contact form
 *     tags: [Contact]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [name, email, message]
 *             properties:
 *               name:
 *                 type: string
 *               email:
 *                 type: string
 *               phone:
 *                 type: string
 *               message:
 *                 type: string
 *     responses:
 *       201:
 *         description: Message sent
 */
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

router.post("/", async (req, res) => {
  try {
    const name = String(req.body.name || "").trim();
    const email = String(req.body.email || "").trim().toLowerCase();
    const phone = String(req.body.phone || "").trim();
    const message = String(req.body.message || "").trim();
    if (!name || !email || !message)
      return res.status(400).json({ message: "Name, email and message are required" });
    if (!EMAIL_REGEX.test(email))
      return res.status(400).json({ message: "Please provide a valid email address" });
    const contact = await Contact.create({ name, email, phone, message });
    res.status(201).json({ message: "Message received! We'll get back to you soon.", contact });
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
});

/**
 * @swagger
 * /api/contact/admin/all:
 *   get:
 *     summary: Admin - Get all contact submissions
 *     tags: [Contact]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: All contact submissions
 */
router.get("/admin/all", protect, adminOnly, async (req, res) => {
  try {
    const contacts = await Contact.find().sort({ createdAt: -1 });
    res.json(contacts);
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
});

/**
 * @swagger
 * /api/contact/admin/{id}/status:
 *   put:
 *     summary: Admin - Update contact status
 *     tags: [Contact]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               status:
 *                 type: string
 *                 enum: [new, read, replied]
 *     responses:
 *       200:
 *         description: Status updated
 */
router.put("/admin/:id/status", protect, adminOnly, async (req, res) => {
  try {
    const status = String(req.body.status || "").trim();
    if (!["new", "read", "replied"].includes(status)) {
      return res.status(400).json({ message: "Invalid contact status" });
    }
    const contact = await Contact.findByIdAndUpdate(
      req.params.id,
      { status },
      { new: true, runValidators: true }
    );
    if (!contact) {
      return res.status(404).json({ message: "Contact submission not found" });
    }
    res.json({ message: "Status updated", contact });
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
});

module.exports = router;
