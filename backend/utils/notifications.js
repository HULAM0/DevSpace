const Notification = require("../models/Notification");
const Project = require("../models/Project");
const Task = require("../models/Task");

// Create an in-app notification safely (never throws so main requests keep working)
async function createNotification({ owner, type, title, message, link = "/dashboard", project, dedupeKey }) {
  try {
    const doc = {
      owner,
      type,
      title,
      message,
      link,
      ...(project && { project }),
      ...(dedupeKey && { dedupeKey }),
    };
    if (dedupeKey) {
      await Notification.findOneAndUpdate(
        { owner, dedupeKey },
        { $setOnInsert: doc },
        { upsert: true, new: false }
      );
      return;
    }
    await Notification.create(doc);
  } catch (err) {
    // Ignore duplicate key error (E11000) caused by race conditions
    if (err.code !== 11000) {
      console.error("Notification failed:", err.message);
    }
  }
}

// Check if all tasks in a project are completed and create a completion prompt notification
async function checkProjectCompletion(user, projectId) {
  if (!user || user.notifications?.inApp === false) return null;

  const project = await Project.findOne({ _id: projectId, owner: user._id });
  if (!project || project.status === "Completed") return null;

  const [total, completed] = await Promise.all([
    Task.countDocuments({ project: project._id, owner: user._id }),
    Task.countDocuments({ project: project._id, owner: user._id, status: "Completed" }),
  ]);

  if (total === 0 || completed < total) return null;

  const dedupeKey = `project-complete-prompt:${project._id}`;
  await createNotification({
    owner: user._id,
    type: "project_complete_prompt",
    title: "All tasks completed!",
    message: `All ${total} task${total === 1 ? "" : "s"} in “${project.name}” are done. Would you like to mark this project as Completed?`,
    link: `/projects/${project._id}`,
    project: project._id,
    dedupeKey,
  });

  const note = await Notification.findOne({ owner: user._id, dedupeKey });
  return note && !note.dismissed && !note.popupDismissed ? note : null;
}

// Generate deadline reminders for 7, 5, 3, and 1 days before due date
const REMINDER_DAYS = [7, 5, 3, 1];

async function generateDeadlineReminders(user) {
  if (!user || user.notifications?.inApp === false || user.notifications?.deadlines === false) {
    return;
  }

  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const maxDate = new Date(todayStart.getTime() + 8 * 86400000);

  const [projects, tasks] = await Promise.all([
    Project.find({
      owner: user._id,
      status: { $ne: "Completed" },
      deadline: { $gte: todayStart, $lt: maxDate },
    }).select("name deadline"),
    Task.find({
      owner: user._id,
      status: { $ne: "Completed" },
      dueDate: { $gte: todayStart, $lt: maxDate },
    }).select("title dueDate project"),
  ]);

  for (const p of projects) {
    const due = new Date(p.deadline.getFullYear(), p.deadline.getMonth(), p.deadline.getDate());
    const daysLeft = Math.round((due - todayStart) / 86400000);
    if (REMINDER_DAYS.includes(daysLeft)) {
      const dateStr = due.toISOString().slice(0, 10);
      await createNotification({
        owner: user._id,
        type: "deadline",
        title: `Project deadline in ${daysLeft} day${daysLeft === 1 ? "" : "s"}`,
        message: `Project “${p.name}” is due in ${daysLeft} day${daysLeft === 1 ? "" : "s"} (${dateStr}).`,
        link: `/projects/${p._id}`,
        project: p._id,
        dedupeKey: `deadline:project:${p._id}:${daysLeft}:${dateStr}`,
      });
    }
  }

  for (const t of tasks) {
    const due = new Date(t.dueDate.getFullYear(), t.dueDate.getMonth(), t.dueDate.getDate());
    const daysLeft = Math.round((due - todayStart) / 86400000);
    if (REMINDER_DAYS.includes(daysLeft)) {
      const dateStr = due.toISOString().slice(0, 10);
      await createNotification({
        owner: user._id,
        type: "deadline",
        title: `Task due in ${daysLeft} day${daysLeft === 1 ? "" : "s"}`,
        message: `Task “${t.title}” is due in ${daysLeft} day${daysLeft === 1 ? "" : "s"} (${dateStr}).`,
        link: `/tasks/${t._id}`,
        project: t.project,
        dedupeKey: `deadline:task:${t._id}:${daysLeft}:${dateStr}`,
      });
    }
  }
}

module.exports = { createNotification, checkProjectCompletion, generateDeadlineReminders };
