const express = require("express");
const crypto = require("crypto");
const router = express.Router();
const Order = require("../models/Order");
const Payment = require("../models/Payment");
const { protect, adminOnly } = require("../middleware/auth");

const ORDER_TO_PAYMENT_STATUS = {
  pending: "pending",
  paid: "success",
  failed: "failed",
  refunded: "refunded",
};

/**
 * @swagger
 * tags:
 *   name: Orders
 *   description: Order management
 */

/**
 * @swagger
 * /api/orders:
 *   post:
 *     summary: Place a new Cash on Delivery order
 *     tags: [Orders]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [items, shippingAddress, paymentMethod]
 *             properties:
 *               items:
 *                 type: array
 *               paymentMethod:
 *                 type: string
 *                 enum: [cod]
 *               shippingAddress:
 *                 type: object
 *     responses:
 *       201:
 *         description: Order placed
 */
router.post("/", protect, async (req, res) => {
  try {
    const { items, paymentMethod = "cod", shippingAddress } = req.body;

    if (paymentMethod !== "cod") {
      return res.status(400).json({
        message: "Online UPI/Card payments must be initiated via /api/payment/initiate",
      });
    }

    if (!Array.isArray(items) || items.length === 0 || !shippingAddress) {
      return res.status(400).json({ message: "Items and shipping address are required" });
    }

    const totalAmount = items.reduce(
      (sum, item) => sum + Number(item.price) * Number(item.quantity),
      0
    );
    if (!Number.isFinite(totalAmount) || totalAmount <= 0) {
      return res.status(400).json({ message: "Invalid order items or total amount" });
    }

    const transactionId = `COD_${Date.now()}_${crypto.randomBytes(2).toString("hex").toUpperCase()}`;

    const order = await Order.create({
      user: req.user.id,
      items,
      totalAmount,
      paymentMethod: "cod",
      shippingAddress,
      transactionId,
      paymentStatus: "pending",
    });

    const payment = await Payment.create({
      user: req.user.id,
      order: order._id,
      amount: totalAmount,
      currency: "INR",
      method: "cod",
      status: "pending",
      transactionId,
      gatewayRef: "CASH_ON_DELIVERY",
    });

    order.paymentRecord = payment._id;
    await order.save();

    res.status(201).json({ message: "Order placed successfully", order });
  } catch (err) {
    res.status(500).json({ message: "Server error", error: err.message });
  }
});

/**
 * @swagger
 * /api/orders/my:
 *   get:
 *     summary: Get current user's orders
 *     tags: [Orders]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: List of orders
 */
router.get("/my", protect, async (req, res) => {
  try {
    const orders = await Order.find({ user: req.user.id }).sort({ createdAt: -1 });
    res.json(orders);
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
});

/**
 * @swagger
 * /api/orders/admin/all:
 *   get:
 *     summary: Admin - Get all orders
 *     tags: [Orders]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: All orders
 */
router.get("/admin/all", protect, adminOnly, async (req, res) => {
  try {
    const orders = await Order.find().populate("user", "name email").sort({ createdAt: -1 });
    res.json(orders);
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
});

/**
 * @swagger
 * /api/orders/admin/{id}/status:
 *   put:
 *     summary: Admin - Update order status and sync linked Payment record
 *     tags: [Orders]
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
 *               orderStatus:
 *                 type: string
 *               paymentStatus:
 *                 type: string
 *     responses:
 *       200:
 *         description: Status updated
 */
router.put("/admin/:id/status", protect, adminOnly, async (req, res) => {
  try {
    const { orderStatus, paymentStatus } = req.body;
    const update = {};
    if (orderStatus) update.orderStatus = orderStatus;
    if (paymentStatus) update.paymentStatus = paymentStatus;

    const order = await Order.findByIdAndUpdate(req.params.id, update, { new: true });

    if (order && paymentStatus && ORDER_TO_PAYMENT_STATUS[paymentStatus]) {
      const paymentUpdate = { status: ORDER_TO_PAYMENT_STATUS[paymentStatus] };
      if (paymentStatus === "paid") paymentUpdate.paidAt = new Date();
      if (paymentStatus === "refunded") paymentUpdate.refundedAt = new Date();
      await Payment.findOneAndUpdate({ order: order._id }, paymentUpdate);
    }

    res.json({ message: "Order updated", order });
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
});

module.exports = router;
