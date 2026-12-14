const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 100 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, maxlength: 150 },
    password: { type: String, default: "" },
    role: { type: String, enum: ["user", "admin"], default: "user" },
    authProvider: { type: String, enum: ["local", "google"], default: "local" },
    googleId: { type: String, trim: true, default: "" },
    phone: { type: String, trim: true, default: "", maxlength: 20 },
    alternatePhone: { type: String, trim: true, default: "", maxlength: 20 },
    address: { type: String, trim: true, default: "", maxlength: 300 },
    landmark: { type: String, trim: true, default: "", maxlength: 150 },
    city: { type: String, trim: true, default: "", maxlength: 100 },
    state: { type: String, trim: true, default: "", maxlength: 100 },
    pincode: { type: String, trim: true, default: "", maxlength: 12 },
    addressType: { type: String, enum: ["home", "work", "other"], default: "home" },
    gender: { type: String, enum: ["", "male", "female", "other"], default: "" },
    dateOfBirth: { type: String, trim: true, default: "", maxlength: 20 },
    profilePhoto: { type: String, trim: true, default: "" },
    resetPasswordTokenHash: { type: String, default: "" },
    resetPasswordExpires: { type: Date, default: null },
    resetPasswordAttempts: { type: Number, default: 0 },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model("User", userSchema);
