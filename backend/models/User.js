const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, "Full name is required"], trim: true, maxlength: 100 },
    username: {
      type: String,
      required: [true, "Username is required"],
      unique: true,
      trim: true,
      lowercase: true,
      match: [/^[a-z0-9._]{3,30}$/, "Username can only use letters, numbers, . and _ (3-30 characters)"],
    },
    email: {
      type: String,
      required: [true, "Email is required"],
      unique: true,
      trim: true,
      lowercase: true,
      match: [/^\S+@\S+\.\S+$/, "Please enter a valid email"],
    },
    // select: false means the password is never returned unless we ask for it
    password: {
      type: String,
      required: [true, "Password is required"],
      minlength: [8, "Password must be at least 8 characters"],
      select: false,
    },
    // Access role controls permissions (users can NEVER change this themselves)
    accountRole: {
      type: String,
      enum: ["developer", "admin"],
      default: "developer",
    },
    // Professional title shown on profile (safe for users to edit)
    jobTitle: { type: String, default: "Developer", trim: true, maxlength: 80 },
    // Deactivated users cannot log in or use existing tokens
    isActive: { type: Boolean, default: true },
    bio: { type: String, default: "", maxlength: 300 },
    avatar: { type: String, default: "" }, // image stored as a small 256x256 data URL
    theme: { type: String, enum: ["dark", "light"], default: "dark" },
    // In-app notification preferences only (no email notifications)
    notifications: {
      inApp: { type: Boolean, default: true },
      deadlines: { type: Boolean, default: true },
      projectUpdates: { type: Boolean, default: true },
      taskUpdates: { type: Boolean, default: true },
      bugUpdates: { type: Boolean, default: true },
    },
    // Legal consent recorded during registration
    termsAcceptedVersion: { type: String, default: "" },
    termsAcceptedAt: { type: Date },
  },
  { timestamps: true }
);

// Hash the password before saving (only when it was changed)
userSchema.pre("save", async function (next) {
  if (!this.isModified("password")) return next();
  this.password = await bcrypt.hash(this.password, 10);
  next();
});

userSchema.methods.comparePassword = function (plainPassword) {
  return bcrypt.compare(plainPassword, this.password);
};

module.exports = mongoose.model("User", userSchema);
