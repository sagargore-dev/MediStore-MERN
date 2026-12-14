const mongoose = require("mongoose");

const orderItemSchema = new mongoose.Schema({
  productId: { type: String, required: true },
  name: { type: String, required: true },
  image: { type: String },
  price: { type: Number, required: true },
  quantity: { type: Number, required: true, default: 1 },
});

const orderSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    items: [orderItemSchema],
    totalAmount: { type: Number, required: true },
    paymentMethod: {
      type: String,
      enum: ["cod", "upi", "card"],
      default: "cod",
    },
    paymentStatus: {
      type: String,
      enum: ["pending", "paid", "failed", "refunded"],
      default: "pending",
    },
    orderStatus: {
      type: String,
      enum: ["placed", "confirmed", "processing", "shipped", "delivered", "cancelled"],
      default: "placed",
    },
    shippingAddress: {
      name: String,
      phone: String,
      alternatePhone: String,
      address: String,
      landmark: String,
      city: String,
      state: String,
      pincode: String,
      addressType: String,
    },
    transactionId: { type: String },
    paymentRecord: { type: mongoose.Schema.Types.ObjectId, ref: "Payment" },
    paymentDetails: {
      upiId: String,
      cardLast4: String,
      cardNetwork: String,
      failureReason: String,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Order", orderSchema);
