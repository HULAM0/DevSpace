const Task = require("../models/Task");
const { asyncHandler, httpError, isValidId, logActivity, escapeRegex } = require("../utils/helpers");
const { findOwnProject } = require("./projectController");
const { getMembership, getUserTeamIds, getOwnedTeamIds } = require("./teamController");
const Project = require("../models/Project");
const { createNotification, checkProjectCompletion } = require("../utils/notifications");

const VALID_TASK_STATUSES = ["Planning", "To Do", "In Progress", "Under Review", "Completed"];

async function findOwnTask(id, userId) {
  if (!isValidId(id)) throw httpError(404, "Task not found");
  const task = await Task.findById(id)
    .populate("project", "name team attachments requirements")
    .populate("team", "name owner")
    .populate("assignedTo", "name username email avatar")
    .populate("assignedBy", "name username avatar");
  if (!task) throw httpError(404, "Task not found");

  const isOwner = String(task.owner) === String(userId);
  const isTeamOwner = Boolean(task.team && String(task.team.owner) === String(userId));
  const isAssignee = Boolean(task.assignedTo && String(task.assignedTo._id || task.assignedTo) === String(userId));

  if (task.assignedTo) {
    // Once assigned, ONLY the Owner, Team Owner, or assigned member can access it
    if (isOwner || isTeamOwner || isAssignee) return task;
    throw httpError(403, "You do not have access to this assigned task");
  }

  if (isOwner || isTeamOwner) return task;
  if (task.team) {
    const m = await getMembership(task.team._id || task.team, userId);
    if (m && m.teamRole === "senior") return task;
  }
  throw httpError(403, "You do not have access to this task");
}

// GET /api/tasks?search=&project=&status=&priority=&sort=dueDate&archived=false
// Shows UNASSIGNED tasks only. Assigned tasks move to GET /api/tasks/assigned.
const getTasks = asyncHandler(async (req, res) => {
  const { search, project, status, priority, sort, archived } = req.query;
  const TeamMembership = require("../models/TeamMembership");
  const [seniorMemberships, ownedTeamIds] = await Promise.all([
    TeamMembership.find({ user: req.user._id, teamRole: "senior" }, "team"),
    getOwnedTeamIds(req.user._id),
  ]);
  const seniorTeamIds = seniorMemberships.map((m) => m.team);
  const ownedSet = new Set(ownedTeamIds.map(String));

  const filter = {
    isArchived: archived === "true" ? true : { $ne: true },
    $and: [
      { $or: [{ assignedTo: null }, { assignedTo: { $exists: false } }] },
      {
        $or: [
          { owner: req.user._id },
          ...(ownedTeamIds.length ? [{ team: { $in: ownedTeamIds } }] : []),
          ...(seniorTeamIds.length ? [{ team: { $in: seniorTeamIds } }] : []),
        ],
      },
    ],
  };
  if (search) filter.title = { $regex: escapeRegex(search), $options: "i" };
  if (project && project !== "All") {
    if (!isValidId(project)) return res.json({ tasks: [] });
    filter.project = project;
  }
  if (status && status !== "All") filter.status = status;
  if (priority && priority !== "All") filter.priority = priority;

  const order = sort === "dueDate" ? { dueDate: 1, createdAt: -1 } : { createdAt: -1 };
  const tasks = await Task.find(filter)
    .sort(order)
    .populate("project", "name")
    .populate("team", "name")
    .populate("assignedTo", "name username avatar");
  const withFlags = tasks.map((t) => ({
    ...t.toObject(),
    canManage: String(t.owner) === String(req.user._id) || (t.team && ownedSet.has(String(t.team._id || t.team))),
  }));
  res.json({ tasks: withFlags });
});

// GET /api/tasks/:id
const getTask = asyncHandler(async (req, res) => {
  const task = await findOwnTask(req.params.id, req.user._id);
  const isOwner = String(task.owner) === String(req.user._id);
  const isTeamOwner = Boolean(task.team && String(task.team.owner) === String(req.user._id));
  res.json({ task, canManage: isOwner || isTeamOwner });
});

// POST /api/tasks
const createTask = asyncHandler(async (req, res) => {
  const { title, description, project, priority, status, startDate, dueDate, assignedTo } = req.body;
  if (!project || !isValidId(project)) throw httpError(400, "Please select a valid project");

  const proj = await Project.findById(project);
  if (!proj) throw httpError(404, "Project not found");

  const isOwner = String(proj.owner) === String(req.user._id);
  let isSenior = isOwner;
  if (proj.team) {
    const m = await getMembership(proj.team, req.user._id);
    if (m && m.teamRole === "senior") isSenior = true;
  }
  if (!isSenior) throw httpError(403, "Only the project owner or team Seniors can create tasks");

  let validTeam = proj.team || null;
  if (!validTeam && req.body.team && isValidId(req.body.team)) {
    const tm = await getMembership(req.body.team, req.user._id);
    if (!tm || tm.teamRole !== "senior") throw httpError(403, "Only Team Owners or Seniors can assign tasks to this team");
    validTeam = req.body.team;
  }

  let validAssignee = null;
  if (assignedTo && isValidId(assignedTo)) {
    if (validTeam) {
      const m = await getMembership(validTeam, assignedTo);
      if (!m) throw httpError(400, "Assigned developer must be a member of the selected team");
    }
    validAssignee = assignedTo;
  }

  const task = await Task.create({
    owner: req.user._id,
    project: proj._id,
    team: validTeam,
    assignedTo: validAssignee,
    assignedBy: validAssignee ? req.user._id : null,
    title,
    description,
    priority,
    status: VALID_TASK_STATUSES.includes(status) ? status : "To Do",
    startDate: startDate || undefined,
    dueDate: dueDate || undefined,
  });

  await logActivity(req.user._id, "task", "created", `Added task “${task.title}” to ${proj.name}`, proj.team);

  if (validAssignee && String(validAssignee) !== String(req.user._id)) {
    await createNotification({
      owner: validAssignee,
      type: "task",
      title: "New task assigned",
      message: `${req.user.name} assigned you “${task.title}” in ${proj.name}.`,
      link: `/tasks/${task._id}`,
      project: proj._id,
      team: proj.team || undefined,
      task: task._id,
    });
  }

  res.status(201).json({ task });
});

// PUT /api/tasks/:id
const updateTask = asyncHandler(async (req, res) => {
  const task = await findOwnTask(req.params.id, req.user._id);
  const prevStatus = task.status;
  if (req.body.project) await findOwnProject(req.body.project, req.user._id);

  const isOwner = String(task.owner) === String(req.user._id);
  const isTeamOwner = Boolean(task.team && String(task.team.owner) === String(req.user._id));
  const canManage = isOwner || isTeamOwner;
  if (!canManage) {
    throw httpError(403, "Only the Owner can edit or reassign this task.");
  }

  if (!task.team && req.body.team && isValidId(req.body.team)) {
    const tm = await getMembership(req.body.team, req.user._id);
    if (!tm || tm.teamRole !== "senior") throw httpError(403, "Only Team Owners or Seniors can link this task to a team");
    task.team = req.body.team;
  }
  if (req.body.assignedTo && task.team) {
    if (!isValidId(req.body.assignedTo)) throw httpError(400, "Invalid assignee");
    const mCheck = await getMembership(task.team._id || task.team, req.body.assignedTo);
    if (!mCheck) throw httpError(400, "Assigned developer must be an active member of this team");
  }
  if (req.body.status === "Completed" && task.team && prevStatus !== "Completed") {
    throw httpError(400, "Team tasks must be completed through submission and review approval.");
  }

  const prevAssignee = task.assignedTo ? String(task.assignedTo._id || task.assignedTo) : null;
  ["title", "description", "project", "priority", "status", "startDate", "dueDate"].forEach((f) => {
    if (req.body[f] !== undefined) task[f] = req.body[f] === "" ? undefined : req.body[f];
  });
  if (req.body.assignedTo !== undefined) {
    task.assignedTo = req.body.assignedTo === "" ? null : req.body.assignedTo;
  }
  const nextAssignee = task.assignedTo ? String(task.assignedTo._id || task.assignedTo) : null;
  if (nextAssignee && nextAssignee !== prevAssignee) {
    task.assignedBy = req.user._id;
    if (nextAssignee !== String(req.user._id)) {
      await createNotification({
        owner: nextAssignee,
        type: "task",
        title: "Task assigned to you",
        message: `${req.user.name} assigned/reassigned “${task.title}” to you.`,
        link: `/tasks/${task._id}`,
        team: task.team || undefined,
        task: task._id,
      });
    }
  }

  await task.save();
  await logActivity(req.user._id, "task", "updated", `Updated task “${task.title}”`);

  let completionPrompt = null;
  if (prevStatus !== "Completed" && task.status === "Completed") {
    if (req.user.notifications?.inApp !== false && req.user.notifications?.taskUpdates !== false) {
      await createNotification({
        owner: req.user._id,
        type: "task",
        title: "Task completed",
        message: `Task “${task.title}” has been completed.`,
        link: `/tasks/${task._id}`,
        project: task.project?._id || task.project,
      });
    }
    completionPrompt = await checkProjectCompletion(req.user, task.project?._id || task.project);
  }

  res.json({ task, completionPrompt });
});

// PATCH /api/tasks/:id/status  { status }
const updateTaskStatus = asyncHandler(async (req, res) => {
  const { status } = req.body;
  if (!VALID_TASK_STATUSES.includes(status)) {
    throw httpError(400, `Invalid task status. Allowed: ${VALID_TASK_STATUSES.join(", ")}`);
  }

  const task = await findOwnTask(req.params.id, req.user._id);
  const prevStatus = task.status;
  if (status === "Completed" && task.team && prevStatus !== "Completed") {
    throw httpError(400, "Team tasks must be completed through submission and review approval.");
  }
  task.status = status;
  await task.save();

  const verb = task.status === "Completed" ? "Completed" : `Moved to ${task.status}:`;
  await logActivity(req.user._id, "task", "status", `${verb} task “${task.title}”`);

  let completionPrompt = null;
  if (prevStatus !== "Completed" && task.status === "Completed") {
    if (req.user.notifications?.inApp !== false && req.user.notifications?.taskUpdates !== false) {
      await createNotification({
        owner: req.user._id,
        type: "task",
        title: "Task completed",
        message: `Task “${task.title}” has been completed.`,
        link: `/tasks/${task._id}`,
        project: task.project?._id || task.project,
      });
    }
    completionPrompt = await checkProjectCompletion(req.user, task.project?._id || task.project);
  }

  res.json({ task, completionPrompt });
});

// DELETE /api/tasks/:id
const deleteTask = asyncHandler(async (req, res) => {
  const task = await findOwnTask(req.params.id, req.user._id);
  const isOwner = String(task.owner) === String(req.user._id);
  const isTeamOwner = Boolean(task.team && String(task.team.owner) === String(req.user._id));
  if (!isOwner && !isTeamOwner) throw httpError(403, "Only the Owner can delete this task");
  await task.deleteOne();
  await logActivity(req.user._id, "task", "deleted", `Deleted task “${task.title}”`);
  res.json({ message: "Task deleted" });
});

// PATCH /api/tasks/:id/archive  { isArchived }
const archiveTask = asyncHandler(async (req, res) => {
  const task = await findOwnTask(req.params.id, req.user._id);
  task.isArchived = req.body.isArchived !== undefined ? Boolean(req.body.isArchived) : true;
  await task.save();
  await logActivity(req.user._id, "task", task.isArchived ? "archived" : "restored", `${task.isArchived ? "Archived" : "Restored"} task “${task.title}”`, task.team);
  res.json({ task });
});

module.exports = { getTasks, getTask, createTask, updateTask, updateTaskStatus, deleteTask, archiveTask };
