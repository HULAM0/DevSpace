const Project = require("../models/Project");
const Task = require("../models/Task");
const Bug = require("../models/Bug");
const Activity = require("../models/Activity");
const { asyncHandler } = require("../utils/helpers");
const { withProgress } = require("./projectController");

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

// GET /api/dashboard  - everything the dashboard page needs in one request
const getDashboard = asyncHandler(async (req, res) => {
  const owner = req.user._id;
  const [projects, tasks, bugs] = await Promise.all([
    Project.find({ owner }).sort({ createdAt: -1 }),
    Task.find({ owner }).populate("project", "name").sort({ createdAt: -1 }),
    Bug.find({ owner }).populate("project", "name").sort({ createdAt: -1 }),
  ]);

  const completedTasks = tasks.filter((t) => t.status === "Completed");
  const isResolved = (b) => b.status === "Resolved" || b.status === "Closed";
  const resolvedBugs = bugs.filter(isResolved);

  const stats = {
    totalProjects: projects.length,
    activeProjects: projects.filter((p) => p.status === "In Progress").length,
    completedProjects: projects.filter((p) => p.status === "Completed").length,
    totalTasks: tasks.length,
    completedTasks: completedTasks.length,
    pendingTasks: tasks.length - completedTasks.length,
    completionRate: tasks.length ? Math.round((completedTasks.length / tasks.length) * 100) : 0,
    openBugs: bugs.length - resolvedBugs.length,
    resolvedBugs: resolvedBugs.length,
    totalBugs: bugs.length,
  };

  // Tasks completed vs pending created/updated in each of the last 6 months (grouped bar chart)
  const now = new Date();
  const monthly = [];
  for (let i = 5; i >= 0; i--) {
    const start = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const end = new Date(now.getFullYear(), now.getMonth() - i + 1, 1);
    const completedCount = completedTasks.filter((t) => {
      const d = t.completedAt || t.updatedAt;
      return d >= start && d < end;
    }).length;
    const pendingCount = tasks.filter((t) => {
      if (t.status === "Completed") return false;
      const d = t.dueDate || t.createdAt;
      return d >= start && d < end;
    }).length;
    monthly.push({ label: MONTHS[start.getMonth()], value: completedCount, secondary: pendingCount });
  }

  // Tasks completed in each of the last 6 weeks (line chart)
  const weekly = [];
  for (let i = 5; i >= 0; i--) {
    const end = new Date(now.getTime() - i * 7 * 86400000);
    const start = new Date(end.getTime() - 7 * 86400000);
    const count = completedTasks.filter((t) => {
      const d = t.completedAt || t.updatedAt;
      return d >= start && d < end;
    }).length;
    weekly.push({ label: `W${6 - i}`, value: count });
  }
  const thisWeek = weekly[5].value;
  const lastWeek = weekly[4].value;
  const weeklyChange = lastWeek ? Math.round(((thisWeek - lastWeek) / lastWeek) * 100) : thisWeek ? 100 : 0;

  // Tasks due in the next 3 days that are not finished
  const soon = new Date(now.getTime() + 3 * 86400000);
  const upcoming = tasks
    .filter((t) => t.status !== "Completed" && t.dueDate && t.dueDate <= soon)
    .sort((a, b) => a.dueDate - b.dueDate)
    .slice(0, 5);

  const activity = await Activity.find({ owner }).sort({ createdAt: -1 }).limit(6);

  res.json({
    stats,
    monthly,
    weekly,
    weeklyChange,
    thisWeek,
    taskStatus: {
      todo: tasks.filter((t) => t.status === "To Do").length,
      inProgress: tasks.filter((t) => t.status === "In Progress").length,
      completed: completedTasks.length,
    },
    recentProjects: (await withProgress(projects.slice(0, 4))),
    recentTasks: tasks.slice(0, 5),
    recentBugs: bugs.slice(0, 5),
    upcoming,
    activity,
  });
});

module.exports = { getDashboard };
