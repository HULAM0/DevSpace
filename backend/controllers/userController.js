const User = require("../models/User");
const Notification = require("../models/Notification");
const { asyncHandler, httpError, isValidId } = require("../utils/helpers");
const { publicUser } = require("./authController");
const { generateDeadlineReminders } = require("../utils/notifications");

const NOTIFICATION_KEYS = ["inApp", "deadlines", "projectUpdates", "taskUpdates", "bugUpdates"];
const ALLOWED_AVATAR_RE = /^data:image\/(jpeg|jpg|png|webp|gif);base64,[A-Za-z0-9+/=]+$/;

// PUT /api/users/me  - update profile and preferences
// NOTE: Users can NEVER change accountRole, isActive, or consent records here.
const updateProfile = asyncHandler(async (req, res) => {
  const user = req.user;

  if (req.body.name !== undefined) user.name = req.body.name;
  if (req.body.username !== undefined) user.username = req.body.username;
  if (req.body.email !== undefined) user.email = req.body.email;
  if (req.body.jobTitle !== undefined) user.jobTitle = req.body.jobTitle;
  if (req.body.bio !== undefined) user.bio = req.body.bio;
  if (req.body.theme !== undefined) {
    if (!["dark", "light"].includes(req.body.theme)) {
      throw httpError(400, "Theme must be dark or light");
    }
    user.theme = req.body.theme;
  }

  if (req.body.avatar !== undefined) {
    const avatar = String(req.body.avatar || "");
    if (avatar && avatar.length > 1_000_000) {
      throw httpError(400, "Profile picture is too large. Please use an image under 700 KB.");
    }
    if (avatar && !ALLOWED_AVATAR_RE.test(avatar)) {
      throw httpError(400, "Invalid profile picture format. Please upload a PNG, JPG, WEBP or GIF image.");
    }
    user.avatar = avatar;
  }

  if (req.body.notifications && typeof req.body.notifications === "object") {
    const current = {
      inApp: user.notifications?.inApp ?? true,
      deadlines: user.notifications?.deadlines ?? true,
      projectUpdates: user.notifications?.projectUpdates ?? true,
      taskUpdates: user.notifications?.taskUpdates ?? true,
      bugUpdates: user.notifications?.bugUpdates ?? true,
    };
    NOTIFICATION_KEYS.forEach((key) => {
      if (typeof req.body.notifications[key] === "boolean") {
        current[key] = req.body.notifications[key];
      }
    });
    user.notifications = current;
  }

  await user.save();
  res.json({ user: publicUser(user) });
});

// PUT /api/users/me/password
const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword, confirmPassword } = req.body;
  if (!currentPassword || !newPassword) throw httpError(400, "Please fill in all password fields");
  if (typeof newPassword !== "string" || newPassword.length < 8) {
    throw httpError(400, "New password must be at least 8 characters");
  }
  if (confirmPassword !== undefined && newPassword !== confirmPassword) {
    throw httpError(400, "New passwords do not match");
  }

  const user = await User.findById(req.user._id).select("+password");
  if (!(await user.comparePassword(String(currentPassword)))) {
    throw httpError(400, "Current password is incorrect");
  }

  user.password = newPassword;
  await user.save();
  res.json({ message: "Password updated successfully" });
});

// GET /api/users/me/notifications
const getNotifications = asyncHandler(async (req, res) => {
  // Check for upcoming 7/5/3/1 day deadline reminders without duplicates
  await generateDeadlineReminders(req.user);

  const filter = { owner: req.user._id, dismissed: false };
  if (req.query.filter === "unread") filter.read = false;

  const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 20));
  const [items, unread, pendingPopups] = await Promise.all([
    Notification.find(filter).sort({ createdAt: -1 }).limit(limit),
    Notification.countDocuments({ owner: req.user._id, dismissed: false, read: false }),
    Notification.find({
      owner: req.user._id,
      type: "project_complete_prompt",
      dismissed: false,
      popupDismissed: false,
    }).sort({ createdAt: -1 }),
  ]);

  res.json({ items, unread, pendingPopups });
});

// PATCH /api/users/me/notifications/read  - mark all as read
const markNotificationsRead = asyncHandler(async (req, res) => {
  await Notification.updateMany({ owner: req.user._id, dismissed: false, read: false }, { read: true });
  res.json({ message: "All notifications marked as read" });
});

// PATCH /api/users/me/notifications/:id/read  - mark one as read/unread
const toggleNotificationRead = asyncHandler(async (req, res) => {
  if (!isValidId(req.params.id)) throw httpError(404, "Notification not found");
  const note = await Notification.findOne({ _id: req.params.id, owner: req.user._id, dismissed: false });
  if (!note) throw httpError(404, "Notification not found");
  note.read = req.body.read !== undefined ? Boolean(req.body.read) : true;
  await note.save();
  res.json({ notification: note });
});

// PATCH /api/users/me/notifications/:id/dismiss-popup  - hides popup only (keeps in notification center)
const dismissNotificationPopup = asyncHandler(async (req, res) => {
  if (!isValidId(req.params.id)) throw httpError(404, "Notification not found");
  const note = await Notification.findOne({ _id: req.params.id, owner: req.user._id });
  if (!note) throw httpError(404, "Notification not found");
  note.popupDismissed = true;
  await note.save();
  res.json({ notification: note });
});

// DELETE /api/users/me/notifications/:id  - dismiss single notification
const dismissNotification = asyncHandler(async (req, res) => {
  if (!isValidId(req.params.id)) throw httpError(404, "Notification not found");
  const note = await Notification.findOne({ _id: req.params.id, owner: req.user._id });
  if (!note) throw httpError(404, "Notification not found");
  note.dismissed = true;
  note.read = true;
  await note.save();
  res.json({ message: "Notification dismissed" });
});

// DELETE /api/users/me/notifications  - clear all notifications
const clearNotifications = asyncHandler(async (req, res) => {
  await Notification.updateMany({ owner: req.user._id, dismissed: false }, { dismissed: true, read: true });
  res.json({ message: "Notifications cleared" });
});

module.exports = {
  updateProfile,
  changePassword,
  getNotifications,
  markNotificationsRead,
  toggleNotificationRead,
  dismissNotificationPopup,
  dismissNotification,
  clearNotifications,
};
