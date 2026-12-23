const User = require("../models/User");
const Project = require("../models/Project");
const Team = require("../models/Team");
const Task = require("../models/Task");
const Bug = require("../models/Bug");
const Activity = require("../models/Activity");
const Notification = require("../models/Notification");
const { asyncHandler, httpError, isValidId, escapeRegex } = require("../utils/helpers");
const { publicUser } = require("./authController");

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

// GET /api/admin/stats - platform-wide statistics for the admin dashboard
const getAdminStats = asyncHandler(async (req, res) => {
  const [
    totalUsers,
    activeUsers,
    inactiveUsers,
    adminCount,
    totalTeams,
    totalProjects,
    totalTasks,
    completedTasks,
    totalBugs,
    resolvedBugs,
    recentUsers,
    recentActivity,
  ] = await Promise.all([
    User.countDocuments(),
    User.countDocuments({ isActive: { $ne: false } }),
    User.countDocuments({ isActive: false }),
    User.countDocuments({ accountRole: "admin" }),
    Team.countDocuments(),
    Project.countDocuments(),
    Task.countDocuments(),
    Task.countDocuments({ status: "Completed" }),
    Bug.countDocuments(),
    Bug.countDocuments({ status: { $in: ["Resolved", "Closed"] } }),
    User.find().sort({ createdAt: -1 }).limit(6),
    Activity.find().populate("owner", "name username").sort({ createdAt: -1 }).limit(10),
  ]);

  // Registrations over the last 6 months (real DB dates)
  const now = new Date();
  const sixMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 5, 1);
  const allRecentRegs = await User.find({ createdAt: { $gte: sixMonthsAgo } }, "createdAt");
  const monthlyRegistrations = [];
  for (let i = 5; i >= 0; i--) {
    const start = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const end = new Date(now.getFullYear(), now.getMonth() - i + 1, 1);
    const value = allRecentRegs.filter((u) => u.createdAt >= start && u.createdAt < end).length;
    monthlyRegistrations.push({ label: MONTHS[start.getMonth()], value });
  }

  // Bug breakdown by status
  const [openBugs, inProgressBugs] = await Promise.all([
    Bug.countDocuments({ status: "Open" }),
    Bug.countDocuments({ status: "In Progress" }),
  ]);

  res.json({
    stats: {
      totalUsers,
      activeUsers,
      inactiveUsers,
      adminCount,
      totalTeams,
      totalProjects,
      totalTasks,
      completedTasks,
      totalBugs,
      openBugs,
      inProgressBugs,
      resolvedBugs,
    },
    monthlyRegistrations,
    recentUsers: recentUsers.map(publicUser),
    recentActivity: recentActivity.map((a) => ({
      _id: a._id,
      type: a.type,
      action: a.action,
      message: a.message,
      createdAt: a.createdAt,
      userName: a.owner?.name || "Deleted user",
      username: a.owner?.username || "",
    })),
  });
});

// GET /api/admin/users?search=&role=&status=&page=&limit=
const getUsers = asyncHandler(async (req, res) => {
  const { search = "", role = "All", status = "All" } = req.query;
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 10));

  const filter = {};
  if (search.trim()) {
    const rx = new RegExp(escapeRegex(search.trim()), "i");
    filter.$or = [{ name: rx }, { username: rx }, { email: rx }];
  }
  if (role === "admin" || role === "developer") {
    filter.accountRole = role;
  }
  if (status === "active") {
    filter.isActive = { $ne: false };
  } else if (status === "inactive") {
    filter.isActive = false;
  }

  const [total, users] = await Promise.all([
    User.countDocuments(filter),
    User.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
  ]);

  // Attach project/task/bug counts per user on this page
  const ids = users.map((u) => u._id);
  const [projCounts, taskCounts, bugCounts] = await Promise.all([
    Project.aggregate([{ $match: { owner: { $in: ids } } }, { $group: { _id: "$owner", count: { $sum: 1 } } }]),
    Task.aggregate([{ $match: { owner: { $in: ids } } }, { $group: { _id: "$owner", count: { $sum: 1 } } }]),
    Bug.aggregate([{ $match: { owner: { $in: ids } } }, { $group: { _id: "$owner", count: { $sum: 1 } } }]),
  ]);
  const toMap = (arr) => Object.fromEntries(arr.map((x) => [String(x._id), x.count]));
  const pMap = toMap(projCounts);
  const tMap = toMap(taskCounts);
  const bMap = toMap(bugCounts);

  res.json({
    users: users.map((u) => ({
      ...publicUser(u),
      counts: {
        projects: pMap[String(u._id)] || 0,
        tasks: tMap[String(u._id)] || 0,
        bugs: bMap[String(u._id)] || 0,
      },
    })),
    pagination: {
      page,
      limit,
      total,
      pages: Math.max(1, Math.ceil(total / limit)),
    },
  });
});

// GET /api/admin/users/:id
const getUserById = asyncHandler(async (req, res) => {
  if (!isValidId(req.params.id)) throw httpError(404, "User not found");
  const user = await User.findById(req.params.id);
  if (!user) throw httpError(404, "User not found");

  const [projects, tasks, bugs] = await Promise.all([
    Project.find({ owner: user._id }).sort({ createdAt: -1 }).limit(10).select("name category status deadline createdAt"),
    Task.countDocuments({ owner: user._id }),
    Bug.countDocuments({ owner: user._id }),
  ]);

  res.json({
    user: publicUser(user),
    counts: {
      projects: await Project.countDocuments({ owner: user._id }),
      tasks,
      bugs,
    },
    recentProjects: projects,
  });
});

// PATCH /api/admin/users/:id/status  { isActive }
const setUserStatus = asyncHandler(async (req, res) => {
  if (!isValidId(req.params.id)) throw httpError(404, "User not found");
  if (typeof req.body.isActive !== "boolean") {
    throw httpError(400, "isActive must be true or false");
  }

  const target = await User.findById(req.params.id);
  if (!target) throw httpError(404, "User not found");

  // Prevent admin from deactivating themselves
  if (String(target._id) === String(req.user._id) && req.body.isActive === false) {
    throw httpError(400, "You cannot deactivate your own administrator account.");
  }

  // Protect the last active admin account
  if (target.accountRole === "admin" && req.body.isActive === false) {
    const otherActiveAdmins = await User.countDocuments({
      _id: { $ne: target._id },
      accountRole: "admin",
      isActive: { $ne: false },
    });
    if (otherActiveAdmins === 0) {
      throw httpError(400, "Cannot deactivate the last active administrator account.");
    }
  }

  target.isActive = req.body.isActive;
  await target.save();
  res.json({ user: publicUser(target) });
});

// DELETE /api/admin/users/:id
const deleteUser = asyncHandler(async (req, res) => {
  if (!isValidId(req.params.id)) throw httpError(404, "User not found");
  const target = await User.findById(req.params.id);
  if (!target) throw httpError(404, "User not found");

  // Prevent admin from deleting themselves
  if (String(target._id) === String(req.user._id)) {
    throw httpError(400, "You cannot delete your own administrator account.");
  }

  // Protect the last admin account
  if (target.accountRole === "admin") {
    const otherAdmins = await User.countDocuments({ _id: { $ne: target._id }, accountRole: "admin" });
    if (otherAdmins === 0) {
      throw httpError(400, "Cannot delete the last administrator account.");
    }
  }

  await Promise.all([
    Project.deleteMany({ owner: target._id }),
    Task.deleteMany({ owner: target._id }),
    Bug.deleteMany({ owner: target._id }),
    Activity.deleteMany({ owner: target._id }),
    Notification.deleteMany({ owner: target._id }),
  ]);
  await target.deleteOne();

  res.json({ message: `User “${target.name}” and their data have been deleted.` });
});

module.exports = { getAdminStats, getUsers, getUserById, setUserStatus, deleteUser };
