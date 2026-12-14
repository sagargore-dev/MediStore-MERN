const express = require("express");
const Product = require("../models/Product");
const { protect, adminOnly } = require("../middleware/auth");

const router = express.Router();

function isValidImageSource(src) {
  return (
    src.startsWith("/") ||
    src.startsWith("http://") ||
    src.startsWith("https://") ||
    /^data:image\/(png|jpe?g|webp|gif);base64,/i.test(src)
  );
}

/**
 * @swagger
 * tags:
 *   name: Products
 *   description: Admin-managed product catalog
 */

/**
 * @swagger
 * /api/products:
 *   get:
 *     summary: Get all admin-added products
 *     tags: [Products]
 *     responses:
 *       200:
 *         description: List of products
 */
router.get("/", async (req, res) => {
  try {
    const products = await Product.find().sort({ createdAt: -1 });
    res.json(products);
  } catch (err) {
    res.status(500).json({ message: "Failed to load products", error: err.message });
  }
});

/**
 * @swagger
 * /api/products:
 *   post:
 *     summary: Add a new product (Admin only)
 *     tags: [Products]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       201:
 *         description: Product created
 */
router.post("/", protect, adminOnly, async (req, res) => {
  try {
    const name = String(req.body.name || req.body.title || "").trim();
    const desc = String(req.body.desc || req.body.description || "").trim();
    const category = String(req.body.category || "").trim() || "Popular Medicines";
    const image = String(req.body.image || req.body.img || "").trim();
    const price = Number(req.body.price);

    if (!name || !desc || !image || !category) {
      return res.status(400).json({
        message: "Category, title, description, price, and image are required.",
      });
    }

    if (!Number.isFinite(price) || price <= 0) {
      return res.status(400).json({
        message: "Price must be a valid positive number.",
      });
    }

    if (!isValidImageSource(image)) {
      return res.status(400).json({
        message: "Image must be a valid URL (http/https), /path, or uploaded image.",
      });
    }

    const product = await Product.create({
      name,
      desc,
      price,
      image,
      category,
      inStock: req.body.inStock !== false,
      createdBy: req.user.id,
    });

    res.status(201).json({
      message: "Product added successfully",
      product,
    });
  } catch (err) {
    res.status(500).json({ message: "Failed to add product", error: err.message });
  }
});

/**
 * @swagger
 * /api/products/{id}:
 *   put:
 *     summary: Update an admin-added product (Admin only)
 *     tags: [Products]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Product updated
 */
router.put("/:id", protect, adminOnly, async (req, res) => {
  try {
    const existing = await Product.findById(req.params.id);
    if (!existing) {
      return res.status(404).json({ message: "Product not found" });
    }

    const name = req.body.name !== undefined ? String(req.body.name || "").trim() : existing.name;
    const desc = req.body.desc !== undefined ? String(req.body.desc || "").trim() : existing.desc;
    const category =
      req.body.category !== undefined
        ? String(req.body.category || "").trim()
        : existing.category;
    const image = req.body.image !== undefined ? String(req.body.image || "").trim() : existing.image;
    const price = req.body.price !== undefined ? Number(req.body.price) : existing.price;
    const inStock =
      typeof req.body.inStock === "boolean" ? req.body.inStock : existing.inStock;

    if (!name || !desc || !category || !image) {
      return res.status(400).json({
        message: "Category, title, description, price, and image are required.",
      });
    }

    if (!Number.isFinite(price) || price <= 0) {
      return res.status(400).json({ message: "Price must be a valid positive number." });
    }

    if (!isValidImageSource(image)) {
      return res.status(400).json({
        message: "Image must be a valid URL (http/https), /path, or uploaded image.",
      });
    }

    existing.name = name;
    existing.desc = desc;
    existing.category = category;
    existing.image = image;
    existing.price = price;
    existing.inStock = inStock;
    await existing.save();

    res.json({ message: "Product updated successfully", product: existing });
  } catch (err) {
    res.status(500).json({ message: "Failed to update product", error: err.message });
  }
});

/**
 * @swagger
 * /api/products/{id}:
 *   delete:
 *     summary: Delete an admin-added product (Admin only)
 *     tags: [Products]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Product deleted
 */
router.delete("/:id", protect, adminOnly, async (req, res) => {
  try {
    const deleted = await Product.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ message: "Product not found" });
    }
    res.json({ message: "Product deleted" });
  } catch (err) {
    res.status(500).json({ message: "Failed to delete product", error: err.message });
  }
});

module.exports = router;
