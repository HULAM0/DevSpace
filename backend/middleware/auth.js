const jwt = require("jsonwebtoken");
const User = require("../models/User");

// Protects routes: the request must send "Authorization: Bearer <token>"
async function protect(req, res, next) {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.split(" ")[1] : null;

  if (!token) {
    return res.status(401).json({ message: "Not logged in. Please log in first." });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id);
    if (!user) return res.status(401).json({ message: "User no longer exists." });
    if (user.isActive === false) {
      return res.status(403).json({ message: "Your account has been deactivated. Please contact an administrator." });
    }
    req.user = user;
    next();
  } catch (error) {
    return res.status(401).json({ message: "Session expired. Please log in again." });
  }
}

// Allows only admin accounts to access the route
function requireAdmin(req, res, next) {
  if (!req.user) {
    return res.status(401).json({ message: "Not logged in. Please log in first." });
  }
  if (req.user.accountRole !== "admin") {
    return res.status(403).json({ message: "Access denied. Administrator permission is required." });
  }
  next();
}

module.exports = { protect, requireAdmin };
