const mongoose = require("mongoose");

// Emails collected by the newsletter form on the landing page
const subscriberSchema = new mongoose.Schema(
  {
    firstName: { type: String, trim: true, default: "" },
    email: {
      type: String,
      required: [true, "Email is required"],
      unique: true,
      trim: true,
      lowercase: true,
      match: [/^\S+@\S+\.\S+$/, "Please enter a valid email"],
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Subscriber", subscriberSchema);
