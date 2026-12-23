const Project = require("../models/Project");
const Task = require("../models/Task");
const Bug = require("../models/Bug");
const { asyncHandler, httpError, isValidId, logActivity, escapeRegex } = require("../utils/helpers");
const { createNotification } = require("../utils/notifications");

// Adds task counts and progress % to a list of projects
async function withProgress(projects) {
  const ids = projects.map((p) => p._id);
  const counts = await Task.aggregate([
    { $match: { project: { $in: ids } } },
    {
      $group: {
        _id: "$project",
        total: { $sum: 1 },
        completed: { $sum: { $cond: [{ $eq: ["$status", "Completed"] }, 1, 0] } },
      },
    },
  ]);
  const byId = Object.fromEntries(counts.map((c) => [String(c._id), c]));

  return projects.map((p) => {
    const c = byId[String(p._id)] || { total: 0, completed: 0 };
    // Progress comes from tasks; a project marked Completed always shows 100%
    const progress = p.status === "Completed" ? 100 : c.total ? Math.round((c.completed / c.total) * 100) : 0;
    return { ...p.toObject(), totalTasks: c.total, completedTasks: c.completed, progress };
  });
}

// Finds one project that belongs to the logged-in user (admins can view if allowed), or throws 404
async function findOwnProject(id, userId, allowAdmin = false, isAdmin = false) {
  if (!isValidId(id)) throw httpError(404, "Project not found");
  const filter = allowAdmin && isAdmin ? { _id: id } : { _id: id, owner: userId };
  const project = await Project.findOne(filter);
  if (!project) throw httpError(404, "Project not found");
  return project;
}

const { getMembership, getUserTeamIds, getOwnedTeamIds } = require("./teamController");
const Team = require("../models/Team");

// GET /api/projects?search=&status=&category=&archived=false&scope=all
// Default returns unassigned projects; scope=all returns all accessible projects for form dropdowns.
const getProjects = asyncHandler(async (req, res) => {
  const { search, status, category, team, archived, scope } = req.query;
  const [myTeamIds, ownedTeamIds] = await Promise.all([
    getUserTeamIds(req.user._id),
    getOwnedTeamIds(req.user._id),
  ]);
  const filter = {
    isArchived: archived === "true" ? true : { $ne: true },
  };
  if (scope === "all") {
    filter.$or = [
      { owner: req.user._id },
      ...(ownedTeamIds.length ? [{ team: { $in: ownedTeamIds } }] : []),
      { assignedMembers: req.user._id },
      ...(myTeamIds.length ? [{ team: { $in: myTeamIds }, "assignedMembers.0": { $exists: false } }] : []),
    ];
  } else {
    filter["assignedMembers.0"] = { $exists: false };
    filter.$or = [
      { owner: req.user._id },
      ...(ownedTeamIds.length ? [{ team: { $in: ownedTeamIds } }] : []),
      ...(myTeamIds.length ? [{ team: { $in: myTeamIds } }] : []),
    ];
  }
  if (search) filter.name = { $regex: escapeRegex(search), $options: "i" };
  if (status && status !== "All") filter.status = status;
  if (category && category !== "All") filter.category = category;
  if (team && team !== "All" && isValidId(team)) filter.team = team;

  const ownedSet = new Set(ownedTeamIds.map(String));
  const projects = await Project.find(filter)
    .populate("team", "name")
    .populate("assignedMembers", "name username avatar")
    .sort({ createdAt: -1 });
  const enriched = (await withProgress(projects)).map((p) => ({
    ...p,
    canManage: String(p.owner) === String(req.user._id) || (p.team && ownedSet.has(String(p.team._id || p.team))),
  }));
  res.json({ projects: enriched });
});

// GET /api/projects/assigned  - projects assigned to me, plus all assigned projects in teams I own
const getAssignedProjects = asyncHandler(async (req, res) => {
  const { search, status, category } = req.query;
  const ownedTeamIds = await getOwnedTeamIds(req.user._id);
  const ownedSet = new Set(ownedTeamIds.map(String));
  const filter = {
    isArchived: { $ne: true },
    "assignedMembers.0": { $exists: true },
    $or: [
      { assignedMembers: req.user._id },
      { owner: req.user._id },
      ...(ownedTeamIds.length ? [{ team: { $in: ownedTeamIds } }] : []),
    ],
  };
  if (search) filter.name = { $regex: escapeRegex(search), $options: "i" };
  if (status && status !== "All") filter.status = status;
  if (category && category !== "All") filter.category = category;

  const projects = await Project.find(filter)
    .populate("team", "name")
    .populate("owner", "name username")
    .populate("assignedMembers", "name username avatar")
    .sort({ createdAt: -1 });
  const enriched = (await withProgress(projects)).map((p) => ({
    ...p,
    canManage: String(p.owner?._id || p.owner) === String(req.user._id) || (p.team && ownedSet.has(String(p.team._id || p.team))),
  }));
  res.json({ projects: enriched, isOwnerView: ownedTeamIds.length > 0 });
});

// GET /api/projects/:id  - project with its tasks, bugs, and access role
const getProject = asyncHandler(async (req, res) => {
  if (!isValidId(req.params.id)) throw httpError(404, "Project not found");
  const project = await Project.findById(req.params.id)
    .populate("team", "name owner")
    .populate("assignedMembers", "name username email avatar")
    .populate("attachments.uploadedBy", "name username");
  if (!project) throw httpError(404, "Project not found");

  const isOwner = String(project.owner) === String(req.user._id);
  const isTeamOwner = Boolean(project.team && String(project.team.owner) === String(req.user._id));
  const isAssigned = (project.assignedMembers || []).some((m) => String(m._id || m) === String(req.user._id));
  const hasAssignments = (project.assignedMembers || []).length > 0;
  let isSenior = isOwner || isTeamOwner;
  let canAccess = isOwner || isTeamOwner || isAssigned || req.user.accountRole === "admin";

  if (!hasAssignments && project.team && !canAccess) {
    const m = await getMembership(project.team._id || project.team, req.user._id);
    if (m) {
      canAccess = true;
      isSenior = isSenior || m.teamRole === "senior";
    }
  } else if (hasAssignments && project.team && (isAssigned || isTeamOwner || isOwner)) {
    const m = await getMembership(project.team._id || project.team, req.user._id);
    if (m && m.teamRole === "senior") isSenior = true;
  }
  if (!canAccess) throw httpError(403, "You do not have access to this project");

  const canManage = isOwner || isTeamOwner;
  const [full] = await withProgress([project]);
  const taskFilter = { project: project._id };
  if (!canManage) {
    taskFilter.$or = [{ assignedTo: req.user._id }, { owner: req.user._id }];
  }
  const tasks = await Task.find(taskFilter).populate("assignedTo", "name username avatar").sort({ createdAt: -1 });
  const bugs = await Bug.find({ project: project._id, ...(canManage ? {} : { $or: [{ assignedTo: req.user._id }, { owner: req.user._id }] }) }).sort({ createdAt: -1 });
  res.json({ project: full, tasks, bugs, isSenior, canManage });
});

// POST /api/projects
const createProject = asyncHandler(async (req, res) => {
  const { name, description, requirements, category, technologies, status, startDate, deadline, team } = req.body;
  if (startDate && deadline && new Date(deadline) < new Date(startDate)) {
    throw httpError(400, "Deadline cannot be before the start date");
  }

  let validTeam = null;
  if (team && team !== "none") {
    if (!isValidId(team)) throw httpError(400, "Invalid team selected");
    const m = await getMembership(team, req.user._id);
    if (!m || m.teamRole !== "senior") {
      throw httpError(403, "Only Senior Developers of a team can create team projects");
    }
    validTeam = team;
  }

  let validAssigned = [];
  if (validTeam && Array.isArray(req.body.assignedMembers)) {
    const uniqueIds = Array.from(new Set(req.body.assignedMembers.filter((id) => isValidId(id))));
    for (const memberId of uniqueIds) {
      const memberCheck = await getMembership(validTeam, memberId);
      if (!memberCheck) throw httpError(400, "All assigned members must be active members of the selected team");
    }
    validAssigned = uniqueIds;
  }

  const project = await Project.create({
    owner: req.user._id,
    team: validTeam,
    assignedMembers: validAssigned,
    name,
    description,
    requirements: requirements || "",
    category,
    technologies: normalizeTech(technologies),
    status,
    startDate: startDate || undefined,
    deadline: deadline || undefined,
  });

  await logActivity(req.user._id, "project", "created", `Created project “${project.name}”`, validTeam);
  if (validAssigned.length) {
    await logActivity(req.user._id, "project", "assigned", `Assigned ${validAssigned.length} team member(s) to project “${project.name}”`, validTeam);
  }
  if (req.user.notifications?.inApp !== false && req.user.notifications?.projectUpdates !== false) {
    await createNotification({
      owner: req.user._id,
      type: "project",
      title: "Project created",
      message: `Project “${project.name}” has been created.`,
      link: `/projects/${project._id}`,
      project: project._id,
      team: validTeam || undefined,
    });
  }
  res.status(201).json({ project });
});

// PUT /api/projects/:id
const updateProject = asyncHandler(async (req, res) => {
  if (!isValidId(req.params.id)) throw httpError(404, "Project not found");
  const project = await Project.findById(req.params.id).populate("team", "owner");
  if (!project) throw httpError(404, "Project not found");
  const isOwner = String(project.owner) === String(req.user._id);
  const isTeamOwner = Boolean(project.team && String(project.team.owner) === String(req.user._id));
  if (!isOwner && !isTeamOwner) throw httpError(403, "Only the Owner can edit or reassign this project");
  const prevStatus = project.status;
  const fields = ["name", "description", "requirements", "category", "status", "startDate", "deadline"];
  fields.forEach((f) => {
    if (req.body[f] !== undefined) project[f] = req.body[f] === "" ? undefined : req.body[f];
  });
  if (req.body.technologies !== undefined) project.technologies = normalizeTech(req.body.technologies);
  if (!project.team && req.body.team && isValidId(req.body.team)) {
    const tm = await getMembership(req.body.team, req.user._id);
    if (!tm || tm.teamRole !== "senior") throw httpError(403, "Only Team Owners or Seniors can link this project to a team");
    project.team = req.body.team;
  }
  if (req.body.assignedMembers !== undefined && project.team) {
    const teamId = project.team._id || project.team;
    const incoming = Array.isArray(req.body.assignedMembers) ? req.body.assignedMembers : [];
    const uniqueIds = Array.from(new Set(incoming.filter((id) => isValidId(id))));
    for (const memberId of uniqueIds) {
      const memberCheck = await getMembership(teamId, memberId);
      if (!memberCheck) throw httpError(400, "All assigned members must be active members of this team");
    }
    project.assignedMembers = uniqueIds;
    await logActivity(req.user._id, "project", "assigned", `Updated assigned members (${uniqueIds.length}) for “${project.name}”`, teamId);
  }

  if (project.startDate && project.deadline && project.deadline < project.startDate) {
    throw httpError(400, "Deadline cannot be before the start date");
  }

  await project.save();
  await logActivity(req.user._id, "project", "updated", `Updated project “${project.name}”`);

  if (
    prevStatus !== "Completed" &&
    project.status === "Completed" &&
    req.user.notifications?.inApp !== false &&
    req.user.notifications?.projectUpdates !== false
  ) {
    await createNotification({
      owner: req.user._id,
      type: "project",
      title: "Project completed",
      message: `Project “${project.name}” was marked as Completed.`,
      link: `/projects/${project._id}`,
      project: project._id,
      dedupeKey: `project-completed:${project._id}`,
    });
  }

  res.json({ project });
});

// DELETE /api/projects/:id  - also deletes its tasks and bugs
const deleteProject = asyncHandler(async (req, res) => {
  if (!isValidId(req.params.id)) throw httpError(404, "Project not found");
  const project = await Project.findById(req.params.id).populate("team", "owner");
  if (!project) throw httpError(404, "Project not found");
  const isOwner = String(project.owner) === String(req.user._id);
  const isTeamOwner = Boolean(project.team && String(project.team.owner) === String(req.user._id));
  if (!isOwner && !isTeamOwner) throw httpError(403, "Only the Owner can delete this project");
  await Task.deleteMany({ project: project._id });
  await Bug.deleteMany({ project: project._id });
  await project.deleteOne();
  await logActivity(req.user._id, "project", "deleted", `Deleted project “${project.name}”`);
  res.json({ message: "Project deleted" });
});

// Accepts "React, Node" or ["React","Node"] and returns a clean array
function normalizeTech(value) {
  if (!value) return [];
  const list = Array.isArray(value) ? value : String(value).split(",");
  return list.map((t) => t.trim()).filter(Boolean);
}

// PATCH /api/projects/:id/archive  { isArchived }
const archiveProject = asyncHandler(async (req, res) => {
  const project = await findOwnProject(req.params.id, req.user._id);
  project.isArchived = req.body.isArchived !== undefined ? Boolean(req.body.isArchived) : true;
  await project.save();
  await logActivity(req.user._id, "project", project.isArchived ? "archived" : "restored", `${project.isArchived ? "Archived" : "Restored"} project “${project.name}”`, project.team);
  res.json({ project });
});

module.exports = { getProjects, getAssignedProjects, getProject, createProject, updateProject, deleteProject, archiveProject, findOwnProject, withProgress };
