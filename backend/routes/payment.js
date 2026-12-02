const express = require("express");
const crypto = require("crypto");
const Order = require("../models/Order");
const Payment = require("../models/Payment");
const { protect, adminOnly } = require("../middleware/auth");

const router = express.Router();

const PAYMENT_TO_ORDER_STATUS = {
  initiated: "pending",
  pending: "pending",
  success: "paid",
  failed: "failed",
  refunded: "refunded",
};

/**
 * Calculates total order amount in INR from validated line items.
 */
function computeItemsTotal(items) {
  if (!Array.isArray(items) || items.length === 0) return 0;
  return items.reduce((sum, item) => {
    const price = Number(item.price);
    const qty = Number(item.quantity);
    if (!Number.isFinite(price) || price <= 0 || !Number.isFinite(qty) || qty <= 0) {
      return NaN;
    }
    return sum + price * qty;
  }, 0);
}

/**
 * Detects card network from card number prefix without storing full PAN.
 */
function detectCardNetwork(digits) {
  if (/^4/.test(digits)) return "Visa";
  if (/^(5[1-5]|2[2-7])/.test(digits)) return "Mastercard";
  if (/^(60|65|81|82|508)/.test(digits)) return "RuPay";
  if (/^3[47]/.test(digits)) return "Amex";
  return "Card";
}

/**
 * @swagger
 * tags:
 *   name: Payment
 *   description: MediStore Custom Mock Payment Gateway (UPI, Card, and Admin Management)
 */

/**
 * @swagger
 * /api/payment/initiate:
 *   post:
 *     summary: Initiate a mock UPI or Card payment session and create pending MongoDB Order & Payment records
 *     tags: [Payment]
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
 *               shippingAddress:
 *                 type: object
 *               paymentMethod:
 *                 type: string
 *                 enum: [upi, card]
 *     responses:
 *       201:
 *         description: Mock payment session initiated
 */
router.post("/initiate", protect, async (req, res) => {
  try {
    const { items, shippingAddress, paymentMethod, upiId, cardNumber } = req.body;

    if (!["upi", "card"].includes(paymentMethod)) {
      return res.status(400).json({ message: "Payment method must be 'upi' or 'card'" });
    }

    const totalAmount = computeItemsTotal(items);
    if (!Number.isFinite(totalAmount) || totalAmount <= 0 || !shippingAddress?.name) {
      return res.status(400).json({ message: "Valid cart items and shippingAddress are required" });
    }

    const transactionId = `MSPAY_${Date.now()}_${crypto.randomBytes(3).toString("hex").toUpperCase()}`;
    const gatewayRef = `MOCKGW_${crypto.randomBytes(4).toString("hex").toUpperCase()}`;

    const paymentDetails = {};
    if (paymentMethod === "upi" && upiId) {
      paymentDetails.upiId = String(upiId).trim();
    }
    if (paymentMethod === "card" && cardNumber) {
      const digits = String(cardNumber).replace(/\D/g, "");
      if (digits.length >= 4) {
        paymentDetails.cardLast4 = digits.slice(-4);
        paymentDetails.cardNetwork = detectCardNetwork(digits);
      }
    }

    const order = await Order.create({
      user: req.user.id,
      items,
      totalAmount,
      paymentMethod,
      paymentStatus: "pending",
      orderStatus: "placed",
      shippingAddress,
      transactionId,
      paymentDetails,
    });

    const payment = await Payment.create({
      user: req.user.id,
      order: order._id,
      amount: totalAmount,
      currency: "INR",
      method: paymentMethod,
      status: "initiated",
      transactionId,
      gatewayRef,
      upiId: paymentDetails.upiId,
      cardLast4: paymentDetails.cardLast4,
      cardNetwork: paymentDetails.cardNetwork,
    });

    order.paymentRecord = payment._id;
    await order.save();

    res.status(201).json({
      message: "Mock payment session initiated",
      orderId: order._id,
      paymentId: payment._id,
      transactionId,
      gatewayRef,
      amount: totalAmount,
      method: paymentMethod,
    });
  } catch (err) {
    res.status(500).json({ message: "Failed to initiate payment", error: err.message });
  }
});

/**
 * @swagger
 * /api/payment/process:
 *   post:
 *     summary: Simulate payment success or failure and update MongoDB Order & Payment records
 *     tags: [Payment]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [transactionId, outcome]
 *             properties:
 *               transactionId:
 *                 type: string
 *               outcome:
 *                 type: string
 *                 enum: [success, failure]
 *               upiId:
 *                 type: string
 *               cardNumber:
 *                 type: string
 *               failureReason:
 *                 type: string
 *     responses:
 *       200:
 *         description: Payment simulation processed
 */
router.post("/process", protect, async (req, res) => {
  try {
    const { transactionId, outcome, upiId, cardNumber, failureReason } = req.body;

    if (!transactionId || !["success", "failure"].includes(outcome)) {
      return res.status(400).json({ message: "transactionId and valid outcome ('success' or 'failure') are required" });
    }

    const payment = await Payment.findOne({ transactionId, user: req.user.id });
    if (!payment) {
      return res.status(404).json({ message: "Payment session not found" });
    }

    if (payment.status === "success" || payment.status === "refunded") {
      return res.status(400).json({ message: "This payment has already been completed" });
    }

    const order = await Order.findById(payment.order);
    if (!order) {
      return res.status(404).json({ message: "Associated order not found" });
    }

    // Store safe masked payment metadata
    if (payment.method === "upi" && upiId) {
      const cleanUpi = String(upiId).trim();
      payment.upiId = cleanUpi;
      order.paymentDetails = { ...order.paymentDetails, upiId: cleanUpi };
    }
    if (payment.method === "card" && cardNumber) {
      const digits = String(cardNumber).replace(/\D/g, "");
      if (digits.length >= 4) {
        const last4 = digits.slice(-4);
        const network = detectCardNetwork(digits);
        payment.cardLast4 = last4;
        payment.cardNetwork = network;
        order.paymentDetails = { ...order.paymentDetails, cardLast4: last4, cardNetwork: network };
      }
    }

    if (outcome === "success") {
      payment.status = "success";
      payment.paidAt = new Date();
      payment.failureReason = undefined;

      order.paymentStatus = "paid";
      order.orderStatus = "confirmed";
      if (order.paymentDetails) order.paymentDetails.failureReason = undefined;

      await payment.save();
      await order.save();

      return res.json({
        status: "success",
        message: "Payment successful and order confirmed",
        order,
        payment,
      });
    }

    const reason = failureReason?.trim() || "Transaction declined by simulated bank gateway";
    payment.status = "failed";
    payment.failureReason = reason;

    order.paymentStatus = "failed";
    order.orderStatus = "cancelled";
    order.paymentDetails = { ...order.paymentDetails, failureReason: reason };

    await payment.save();
    await order.save();

    return res.json({
      status: "failure",
      message: reason,
      order,
      payment,
    });
  } catch (err) {
    res.status(500).json({ message: "Failed to process mock payment", error: err.message });
  }
});

/**
 * @swagger
 * /api/payment/my:
 *   get:
 *     summary: Get current user's payment records
 *     tags: [Payment]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: List of user payments
 */
router.get("/my", protect, async (req, res) => {
  try {
    const payments = await Payment.find({ user: req.user.id })
      .populate("order", "orderStatus paymentStatus totalAmount")
      .sort({ createdAt: -1 });
    res.json(payments);
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
});

/**
 * @swagger
 * /api/payment/admin/all:
 *   get:
 *     summary: Admin - Get all MongoDB payment records and summary metrics
 *     tags: [Payment]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: All payments and summary stats
 */
router.get("/admin/all", protect, adminOnly, async (req, res) => {
  try {
    const payments = await Payment.find()
      .populate("user", "name email")
      .populate("order", "orderStatus paymentStatus totalAmount")
      .sort({ createdAt: -1 });

    const summary = payments.reduce(
      (acc, p) => {
        acc.totalCount += 1;
        if (p.status === "success") {
          acc.successCount += 1;
          acc.totalCollected += p.amount;
        } else if (p.status === "pending" || p.status === "initiated") {
          acc.pendingCount += 1;
        } else if (p.status === "failed") {
          acc.failedCount += 1;
        } else if (p.status === "refunded") {
          acc.refundedCount += 1;
        }
        return acc;
      },
      { totalCount: 0, successCount: 0, pendingCount: 0, failedCount: 0, refundedCount: 0, totalCollected: 0 }
    );

    res.json({ payments, summary });
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
});

/**
 * @swagger
 * /api/payment/admin/{id}/status:
 *   put:
 *     summary: Admin - Update payment status (including mock refunds) and sync linked Order
 *     tags: [Payment]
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
 *             required: [status]
 *             properties:
 *               status:
 *                 type: string
 *                 enum: [pending, success, failed, refunded]
 *               failureReason:
 *                 type: string
 *     responses:
 *       200:
 *         description: Payment status updated
 */
router.put("/admin/:id/status", protect, adminOnly, async (req, res) => {
  try {
    const { status, failureReason } = req.body;
    if (!["pending", "success", "failed", "refunded"].includes(status)) {
      return res.status(400).json({ message: "Invalid payment status" });
    }

    const payment = await Payment.findById(req.params.id);
    if (!payment) {
      return res.status(404).json({ message: "Payment record not found" });
    }

    payment.status = status;
    if (status === "success" && !payment.paidAt) payment.paidAt = new Date();
    if (status === "refunded") payment.refundedAt = new Date();
    if (status === "failed" && failureReason) payment.failureReason = failureReason;
    if (status === "success") payment.failureReason = undefined;
    await payment.save();

    if (payment.order) {
      const orderUpdate = { paymentStatus: PAYMENT_TO_ORDER_STATUS[status] || "pending" };
      if (status === "refunded") {
        orderUpdate.orderStatus = "cancelled";
      }
      await Order.findByIdAndUpdate(payment.order, orderUpdate);
    }

    const updated = await Payment.findById(payment._id)
      .populate("user", "name email")
      .populate("order", "orderStatus paymentStatus totalAmount");

    res.json({ message: "Payment status updated", payment: updated });
  } catch (err) {
    res.status(500).json({ message: "Server error", error: err.message });
  }
});

module.exports = router;
