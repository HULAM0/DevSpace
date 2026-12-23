const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");
const Activity = require("../models/Activity");

const CURRENT_POLICY_VERSION = "2026-01";

// Wraps async route handlers so errors go to the error handler automatically
const asyncHandler = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

// Create an error with an HTTP status code
function httpError(statusCode, message) {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
}

function createToken(userId) {
  return jwt.sign({ id: userId }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || "7d",
  });
}

// Check if a string is a valid MongoDB ObjectId
function isValidId(id) {
  return mongoose.Types.ObjectId.isValid(id);
}

// Save one line in the activity log (never blocks the main request if it fails)
async function logActivity(owner, type, action, message, team = null) {
  try {
    await Activity.create({ owner, type, action, message, ...(team ? { team } : {}) });
  } catch (e) {
    console.error("Activity log failed:", e.message);
  }
}

// Escape user text before using it inside a regex search
const escapeRegex = (text) => String(text).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

module.exports = {
  CURRENT_POLICY_VERSION,
  asyncHandler,
  httpError,
  createToken,
  isValidId,
  logActivity,
  escapeRegex,
};
