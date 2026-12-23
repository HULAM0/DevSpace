// Securely creates (or updates) an administrator account from environment variables.
// Run:  npm run seed:admin
// Required in backend/.env: ADMIN_EMAIL, ADMIN_PASSWORD
// Optional in backend/.env: ADMIN_NAME, ADMIN_USERNAME
require("dotenv").config();
const mongoose = require("mongoose");
const User = require("./models/User");
const { CURRENT_POLICY_VERSION } = require("./utils/helpers");

async function seedAdmin() {
  const name = (process.env.ADMIN_NAME || "Administrator").trim();
  const username = (process.env.ADMIN_USERNAME || "admin").trim().toLowerCase();
  const email = (process.env.ADMIN_EMAIL || "").trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD || "";

  if (!process.env.MONGO_URI) {
    console.error("MONGO_URI is missing in backend/.env");
    process.exit(1);
  }
  if (!email || !password) {
    console.error("ADMIN_EMAIL and ADMIN_PASSWORD must be set in backend/.env");
    process.exit(1);
  }
  if (password.length < 8) {
    console.error("ADMIN_PASSWORD must be at least 8 characters long");
    process.exit(1);
  }
  if (password === "change_this_strong_password") {
    console.error("Please change ADMIN_PASSWORD from the placeholder value in backend/.env");
    process.exit(1);
  }

  await mongoose.connect(process.env.MONGO_URI);
  let admin = await User.findOne({ email });

  if (admin) {
    admin.name = name;
    admin.accountRole = "admin";
    admin.jobTitle = admin.jobTitle || "Administrator";
    admin.isActive = true;
    admin.password = password;
    if (!admin.termsAcceptedAt) {
      admin.termsAcceptedVersion = CURRENT_POLICY_VERSION;
      admin.termsAcceptedAt = new Date();
    }
    await admin.save();
    console.log(`Updated existing admin account: ${email}`);
  } else {
    admin = await User.create({
      name,
      username,
      email,
      password,
      accountRole: "admin",
      jobTitle: "Administrator",
      isActive: true,
      termsAcceptedVersion: CURRENT_POLICY_VERSION,
      termsAcceptedAt: new Date(),
    });
    console.log(`Created admin account: ${email}`);
  }

  await mongoose.disconnect();
}

seedAdmin().catch((err) => {
  console.error("Admin seed failed:", err.message);
  process.exit(1);
});
