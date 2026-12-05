const mongoose = require("mongoose");

const productSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    desc: { type: String, required: true, trim: true, maxlength: 500 },
    price: { type: Number, required: true, min: 1 },
    image: { type: String, required: true, trim: true },
    category: {
      type: String,
      required: true,
      trim: true,
      maxlength: 80,
      default: "Popular Medicines",
    },
    inStock: { type: Boolean, default: true },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Product", productSchema);
