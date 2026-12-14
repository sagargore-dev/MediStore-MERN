const express = require("express");
const crypto = require("crypto");
const router = express.Router();
const Order = require("../models/Order");
const Payment = require("../models/Payment");
const { protect, adminOnly } = require("../middleware/auth");
const { resolveVerifiedOrderItems } = require("../utils/priceCatalog");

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

    const { items: verifiedItems, totalAmount } = await resolveVerifiedOrderItems(items);

    const transactionId = `COD_${Date.now()}_${crypto.randomBytes(2).toString("hex").toUpperCase()}`;

    const order = await Order.create({
      user: req.user.id,
      items: verifiedItems,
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
    res.status(err.statusCode || 500).json({ message: err.message || "Server error" });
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
    const VALID_ORDER_STATUSES = ["placed", "confirmed", "processing", "shipped", "delivered", "cancelled"];
    const VALID_PAYMENT_STATUSES = ["pending", "paid", "failed", "refunded"];
    const { orderStatus, paymentStatus } = req.body;
    const update = {};
    if (orderStatus !== undefined) {
      if (!VALID_ORDER_STATUSES.includes(orderStatus)) {
        return res.status(400).json({ message: "Invalid order status" });
      }
      update.orderStatus = orderStatus;
    }
    if (paymentStatus !== undefined) {
      if (!VALID_PAYMENT_STATUSES.includes(paymentStatus)) {
        return res.status(400).json({ message: "Invalid payment status" });
      }
      update.paymentStatus = paymentStatus;
    }

    const order = await Order.findByIdAndUpdate(req.params.id, update, { new: true, runValidators: true });
    if (!order) {
      return res.status(404).json({ message: "Order not found" });
    }

    if (paymentStatus && ORDER_TO_PAYMENT_STATUS[paymentStatus]) {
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

/**
 * @swagger
 * /api/orders/{id}/cancel:
 *   put:
 *     summary: Customer - Cancel an eligible placed/confirmed order
 *     tags: [Orders]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Order cancelled
 */
router.put("/:id/cancel", protect, async (req, res) => {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) {
      return res.status(404).json({ message: "Order not found" });
    }
    if (String(order.user) !== String(req.user.id)) {
      return res.status(403).json({ message: "Not authorized to cancel this order" });
    }
    if (!["placed", "confirmed"].includes(order.orderStatus)) {
      return res.status(400).json({
        message: `Orders in "${order.orderStatus}" stage cannot be cancelled`,
      });
    }

    order.orderStatus = "cancelled";
    if (order.paymentStatus === "paid") {
      order.paymentStatus = "refunded";
      await Payment.findOneAndUpdate(
        { order: order._id },
        { status: "refunded", refundedAt: new Date() }
      );
    } else if (order.paymentStatus === "pending") {
      order.paymentStatus = "failed";
      await Payment.findOneAndUpdate(
        { order: order._id, status: { $in: ["initiated", "pending"] } },
        { status: "failed", failureReason: "Order cancelled by customer" }
      );
    }
    await order.save();

    res.json({ message: "Order cancelled successfully", order });
  } catch (err) {
    res.status(500).json({ message: "Failed to cancel order", error: err.message });
  }
});

module.exports = router;
