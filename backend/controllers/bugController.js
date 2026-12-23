const Bug = require("../models/Bug");
const { asyncHandler, httpError, isValidId, logActivity, escapeRegex } = require("../utils/helpers");
const { findOwnProject } = require("./projectController");
const { createNotification } = require("../utils/notifications");

const Project = require("../models/Project");
const { getMembership, getUserTeamIds, getOwnedTeamIds } = require("./teamController");

const FIELDS = ["title", "description", "project", "stepsToReproduce", "expectedResult", "actualResult", "severity", "priority", "status"];
const VALID_BUG_STATUSES = ["Open", "In Progress", "Resolved", "Closed"];

async function findOwnBug(id, userId) {
  if (!isValidId(id)) throw httpError(404, "Bug report not found");
  const bug = await Bug.findById(id)
    .populate("project", "name team")
    .populate("team", "name owner")
    .populate("assignedTo", "name username avatar");
  if (!bug) throw httpError(404, "Bug report not found");
  const isOwner = String(bug.owner) === String(userId);
  const isTeamOwner = Boolean(bug.team && String(bug.team.owner) === String(userId));
  const isAssignee = Boolean(bug.assignedTo && String(bug.assignedTo._id || bug.assignedTo) === String(userId));

  if (bug.assignedTo) {
    // Once assigned, ONLY Owner, Team Owner, or assigned member can access it
    if (isOwner || isTeamOwner || isAssignee) return bug;
    throw httpError(403, "You do not have access to this assigned bug");
  }

  if (isOwner || isTeamOwner) return bug;
  if (bug.team) {
    const m = await getMembership(bug.team._id || bug.team, userId);
    if (m) return bug;
  }
  throw httpError(403, "Bug report not found");
}

// GET /api/bugs?search=&project=&severity=&priority=&status=&archived=false
// Shows UNASSIGNED bugs only. Assigned bugs move to GET /api/bugs/assigned.
const getBugs = asyncHandler(async (req, res) => {
  const { search, project, severity, priority, status, archived } = req.query;
  const [myTeamIds, ownedTeamIds] = await Promise.all([
    getUserTeamIds(req.user._id),
    getOwnedTeamIds(req.user._id),
  ]);
  const ownedSet = new Set(ownedTeamIds.map(String));
  const accessOr = [
    { owner: req.user._id },
    ...(ownedTeamIds.length ? [{ team: { $in: ownedTeamIds } }] : []),
    ...(myTeamIds.length ? [{ team: { $in: myTeamIds } }] : []),
  ];
  const filter = {
    isArchived: archived === "true" ? true : { $ne: true },
    $and: [
      { $or: [{ assignedTo: null }, { assignedTo: { $exists: false } }] },
      { $or: accessOr },
    ],
  };
  if (search) filter.title = { $regex: escapeRegex(search), $options: "i" };
  if (project && project !== "All") {
    if (!isValidId(project)) return res.json({ bugs: [], summary: { open: 0, inProgress: 0, resolved: 0, critical: 0 } });
    filter.project = project;
  }
  if (severity && severity !== "All") filter.severity = severity;
  if (priority && priority !== "All") filter.priority = priority;
  if (status && status !== "All") filter.status = status;

  const bugs = await Bug.find(filter)
    .sort({ createdAt: -1 })
    .populate("project", "name")
    .populate("team", "name")
    .populate("assignedTo", "name username avatar");

  const all = await Bug.find({
    isArchived: { $ne: true },
    $and: [
      { $or: [{ assignedTo: null }, { assignedTo: { $exists: false } }] },
      { $or: accessOr },
    ],
  }, "status severity");
  const summary = {
    open: all.filter((b) => b.status === "Open").length,
    inProgress: all.filter((b) => b.status === "In Progress").length,
    resolved: all.filter((b) => b.status === "Resolved" || b.status === "Closed").length,
    critical: all.filter((b) => b.severity === "Critical" && b.status !== "Resolved" && b.status !== "Closed").length,
  };

  const withFlags = bugs.map((b) => ({
    ...b.toObject(),
    canManage: String(b.owner) === String(req.user._id) || (b.team && ownedSet.has(String(b.team._id || b.team))),
  }));
  res.json({ bugs: withFlags, summary });
});

// GET /api/bugs/assigned  - bugs assigned to me, plus all assigned bugs in teams I own
const getAssignedBugs = asyncHandler(async (req, res) => {
  const { search, severity, priority, status } = req.query;
  const ownedTeamIds = await getOwnedTeamIds(req.user._id);
  const ownedSet = new Set(ownedTeamIds.map(String));
  const accessOr = [
    { assignedTo: req.user._id },
    { owner: req.user._id },
    ...(ownedTeamIds.length ? [{ team: { $in: ownedTeamIds } }] : []),
  ];
  const filter = {
    isArchived: { $ne: true },
    assignedTo: { $ne: null },
    $or: accessOr,
  };
  if (search) filter.title = { $regex: escapeRegex(search), $options: "i" };
  if (severity && severity !== "All") filter.severity = severity;
  if (priority && priority !== "All") filter.priority = priority;
  if (status && status !== "All") filter.status = status;

  const bugs = await Bug.find(filter)
    .sort({ createdAt: -1 })
    .populate("project", "name")
    .populate("team", "name")
    .populate("owner", "name username")
    .populate("assignedTo", "name username avatar");

  const summary = {
    open: bugs.filter((b) => b.status === "Open").length,
    inProgress: bugs.filter((b) => b.status === "In Progress").length,
    resolved: bugs.filter((b) => b.status === "Resolved" || b.status === "Closed").length,
    critical: bugs.filter((b) => b.severity === "Critical" && b.status !== "Resolved" && b.status !== "Closed").length,
  };

  const withFlags = bugs.map((b) => ({
    ...b.toObject(),
    canManage: String(b.owner?._id || b.owner) === String(req.user._id) || (b.team && ownedSet.has(String(b.team._id || b.team))),
  }));
  res.json({ bugs: withFlags, summary, isOwnerView: ownedTeamIds.length > 0 });
});

// GET /api/bugs/:id
const getBug = asyncHandler(async (req, res) => {
  const bug = await findOwnBug(req.params.id, req.user._id);
  const isOwner = String(bug.owner) === String(req.user._id);
  const isTeamOwner = Boolean(bug.team && String(bug.team.owner) === String(req.user._id));
  res.json({ bug, canManage: isOwner || isTeamOwner });
});

// POST /api/bugs
const createBug = asyncHandler(async (req, res) => {
  if (!req.body.project || !isValidId(req.body.project)) throw httpError(400, "Please select a project");
  const proj = await Project.findById(req.body.project);
  if (!proj) throw httpError(404, "Project not found");

  const isOwner = String(proj.owner) === String(req.user._id);
  let canReport = isOwner;
  if (proj.team) {
    const m = await getMembership(proj.team, req.user._id);
    if (m) canReport = true; // Juniors & Seniors can report bugs on team projects
  }
  if (!canReport) throw httpError(403, "You do not have access to this project");

  let validTeam = proj.team || null;
  if (!validTeam && req.body.team && isValidId(req.body.team)) {
    const tm = await getMembership(req.body.team, req.user._id);
    if (!tm || tm.teamRole !== "senior") throw httpError(403, "Only Team Owners or Seniors can link this bug to a team");
    validTeam = req.body.team;
  }

  const data = { owner: req.user._id, team: validTeam };
  FIELDS.forEach((f) => {
    if (req.body[f] !== undefined && req.body[f] !== "") data[f] = req.body[f];
  });
  if (req.body.assignedTo && isValidId(req.body.assignedTo)) {
    if (validTeam) {
      const mCheck = await getMembership(validTeam, req.body.assignedTo);
      if (!mCheck) throw httpError(400, "Assigned member must be an active member of this team");
    }
    data.assignedTo = req.body.assignedTo;
  }

  const bug = await Bug.create(data);
  await logActivity(req.user._id, "bug", "created", `Reported bug “${bug.title}” in ${proj.name}`, proj.team);
  if (req.user.notifications?.inApp !== false && req.user.notifications?.bugUpdates !== false) {
    await createNotification({
      owner: req.user._id,
      type: "bug",
      title: "Bug reported",
      message: `Reported bug “${bug.title}” (${bug.severity}) in ${proj.name}.`,
      link: `/bugs/${bug._id}`,
      project: proj._id,
      team: proj.team || undefined,
    });
  }
  res.status(201).json({ bug });
});

// PUT /api/bugs/:id
const updateBug = asyncHandler(async (req, res) => {
  const bug = await findOwnBug(req.params.id, req.user._id);
  const prevStatus = bug.status;
  const prevAssignee = bug.assignedTo ? String(bug.assignedTo._id || bug.assignedTo) : null;
  if (req.body.project) await findOwnProject(req.body.project, req.user._id);
  FIELDS.forEach((f) => {
    if (req.body[f] !== undefined) bug[f] = req.body[f];
  });
  if (!bug.team && req.body.team && isValidId(req.body.team)) {
    const tm = await getMembership(req.body.team, req.user._id);
    if (!tm || tm.teamRole !== "senior") throw httpError(403, "Only Team Owners or Seniors can link this bug to a team");
    bug.team = req.body.team;
  }
  if (req.body.assignedTo !== undefined) {
    const nextId = req.body.assignedTo === "" ? null : req.body.assignedTo;
    const isOwner = String(bug.owner) === String(req.user._id);
    const isTeamOwner = Boolean(bug.team && String(bug.team.owner) === String(req.user._id));
    if (nextId && bug.team) {
      if (!isValidId(nextId)) throw httpError(400, "Invalid assignee");
      const m = await getMembership(bug.team._id || bug.team, req.user._id);
      if (!isOwner && !isTeamOwner && (!m || m.teamRole !== "senior")) {
        throw httpError(403, "Only Team Owners or Senior Developers can assign bugs");
      }
      const targetM = await getMembership(bug.team._id || bug.team, nextId);
      if (!targetM) throw httpError(400, "Assigned member must be an active member of this team");
    }
    bug.assignedTo = nextId;
  }
  await bug.save();
  await bug.populate("assignedTo", "name username avatar");
  const newAssignee = bug.assignedTo ? String(bug.assignedTo._id || bug.assignedTo) : null;
  if (newAssignee && newAssignee !== prevAssignee) {
    await logActivity(req.user._id, "bug", "assigned", `Assigned bug “${bug.title}” to ${bug.assignedTo.name}`, bug.team);
  } else {
    await logActivity(req.user._id, "bug", "updated", `Updated bug “${bug.title}”`, bug.team);
  }
  if (prevStatus !== bug.status && req.user.notifications?.inApp !== false && req.user.notifications?.bugUpdates !== false) {
    await createNotification({
      owner: req.user._id,
      type: "bug",
      title: "Bug status updated",
      message: `Bug “${bug.title}” is now ${bug.status}.`,
      link: `/bugs/${bug._id}`,
      project: bug.project?._id || bug.project,
    });
  }
  res.json({ bug });
});

// PATCH /api/bugs/:id/status  { status }
const updateBugStatus = asyncHandler(async (req, res) => {
  const { status } = req.body;
  if (!VALID_BUG_STATUSES.includes(status)) {
    throw httpError(400, `Invalid bug status. Allowed: ${VALID_BUG_STATUSES.join(", ")}`);
  }
  const bug = await findOwnBug(req.params.id, req.user._id);
  const prevStatus = bug.status;
  bug.status = status;
  await bug.save();
  await logActivity(req.user._id, "bug", "status", `Bug “${bug.title}” is now ${bug.status}`);
  if (prevStatus !== bug.status && req.user.notifications?.inApp !== false && req.user.notifications?.bugUpdates !== false) {
    await createNotification({
      owner: req.user._id,
      type: "bug",
      title: "Bug status updated",
      message: `Bug “${bug.title}” is now ${bug.status}.`,
      link: `/bugs/${bug._id}`,
      project: bug.project?._id || bug.project,
    });
  }
  res.json({ bug });
});

// DELETE /api/bugs/:id
const deleteBug = asyncHandler(async (req, res) => {
  const bug = await findOwnBug(req.params.id, req.user._id);
  const isOwner = String(bug.owner) === String(req.user._id);
  const isTeamOwner = Boolean(bug.team && String(bug.team.owner) === String(req.user._id));
  if (!isOwner && !isTeamOwner) throw httpError(403, "Only the Owner can delete this bug");
  await bug.deleteOne();
  await logActivity(req.user._id, "bug", "deleted", `Deleted bug “${bug.title}”`);
  res.json({ message: "Bug report deleted" });
});

// PATCH /api/bugs/:id/archive  { isArchived }
const archiveBug = asyncHandler(async (req, res) => {
  const bug = await findOwnBug(req.params.id, req.user._id);
  bug.isArchived = req.body.isArchived !== undefined ? Boolean(req.body.isArchived) : true;
  await bug.save();
  await logActivity(req.user._id, "bug", bug.isArchived ? "archived" : "restored", `${bug.isArchived ? "Archived" : "Restored"} bug “${bug.title}”`, bug.team);
  res.json({ bug });
});

module.exports = { getBugs, getAssignedBugs, getBug, createBug, updateBug, updateBugStatus, deleteBug, archiveBug };
