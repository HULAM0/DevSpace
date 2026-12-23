const User = require("../models/User");
const { CURRENT_POLICY_VERSION, asyncHandler, httpError, createToken } = require("../utils/helpers");

// Shape of the user object we send to the frontend (never includes password)
function publicUser(user) {
  return {
    id: user._id,
    name: user.name,
    username: user.username,
    email: user.email,
    accountRole: user.accountRole || "developer",
    jobTitle: user.jobTitle || "Developer",
    isActive: user.isActive !== false,
    bio: user.bio || "",
    avatar: user.avatar || "",
    theme: user.theme || "dark",
    notifications: {
      inApp: user.notifications?.inApp ?? true,
      deadlines: user.notifications?.deadlines ?? true,
      projectUpdates: user.notifications?.projectUpdates ?? true,
      taskUpdates: user.notifications?.taskUpdates ?? true,
      bugUpdates: user.notifications?.bugUpdates ?? true,
    },
    termsAcceptedVersion: user.termsAcceptedVersion || "",
    termsAcceptedAt: user.termsAcceptedAt || null,
    createdAt: user.createdAt,
  };
}

// POST /api/auth/register
const register = asyncHandler(async (req, res) => {
  const { name, username, email, password, confirmPassword, acceptedTerms } = req.body;

  if (!name || !username || !email || !password) {
    throw httpError(400, "Please fill in all required fields");
  }
  if (typeof password !== "string" || password.length < 8) {
    throw httpError(400, "Password must be at least 8 characters");
  }
  if (confirmPassword !== undefined && password !== confirmPassword) {
    throw httpError(400, "Passwords do not match");
  }
  if (acceptedTerms !== true) {
    throw httpError(400, "You must accept the Terms and Privacy Policy to create an account");
  }

  // Normal registration ALWAYS creates a standard Developer account (never admin)
  const user = await User.create({
    name,
    username,
    email,
    password,
    accountRole: "developer",
    jobTitle: "Developer",
    isActive: true,
    termsAcceptedVersion: CURRENT_POLICY_VERSION,
    termsAcceptedAt: new Date(),
  });

  res.status(201).json({ token: createToken(user._id), user: publicUser(user) });
});

// POST /api/auth/login
const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) throw httpError(400, "Email and password are required");

  const user = await User.findOne({ email: String(email).toLowerCase().trim() }).select("+password");
  if (!user || !(await user.comparePassword(String(password)))) {
    throw httpError(401, "Invalid email or password");
  }
  if (user.isActive === false) {
    throw httpError(403, "Your account has been deactivated. Please contact an administrator.");
  }

  res.json({ token: createToken(user._id), user: publicUser(user) });
});

// GET /api/auth/me
const me = asyncHandler(async (req, res) => {
  res.json({ user: publicUser(req.user) });
});

module.exports = { register, login, me, publicUser };
