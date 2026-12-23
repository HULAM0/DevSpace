const Project = require("../models/Project");
const Task = require("../models/Task");
const TaskComment = require("../models/TaskComment");
const TaskSubmission = require("../models/TaskSubmission");
const ProjectMilestone = require("../models/ProjectMilestone");
const TeamMembership = require("../models/TeamMembership");
const Activity = require("../models/Activity");
const { asyncHandler, httpError, isValidId, logActivity } = require("../utils/helpers");
const { createNotification } = require("../utils/notifications");
const { saveUploadedFile, getStoredFilePath, removeStoredFile } = require("../utils/fileStorage");
const { getMembership, getUserTeamIds, getOwnedTeamIds, requireTeamMember, requireTeamSenior } = require("./teamController");

// ---------- Shared access helpers ----------
async function findAccessibleProject(projectId, userId, isAdmin = false) {
  if (!isValidId(projectId)) throw httpError(404, "Project not found");
  const project = await Project.findById(projectId);
  if (!project) throw httpError(404, "Project not found");

  if (String(project.owner) === String(userId)) return { project, isSenior: true };
  if (project.team) {
    const m = await getMembership(project.team, userId);
    if (m) return { project, isSenior: m.teamRole === "senior" };
  }
  if (isAdmin) return { project, isSenior: false };
  throw httpError(403, "You do not have access to this project");
}

async function findAccessibleTask(taskId, userId) {
  if (!isValidId(taskId)) throw httpError(404, "Task not found");
  const task = await Task.findById(taskId)
    .populate("project", "name team owner attachments requirements")
    .populate("team", "name owner");
  if (!task) throw httpError(404, "Task not found");

  const isOwner = String(task.owner) === String(userId);
  const isTeamOwner = Boolean(task.team && String(task.team.owner) === String(userId));
  const isAssignee = Boolean(task.assignedTo && String(task.assignedTo) === String(userId));
  let isSenior = isOwner || isTeamOwner;

  if (task.assignedTo) {
    if (!isOwner && !isTeamOwner && !isAssignee) {
      throw httpError(403, "You do not have access to this task");
    }
    if (task.team) {
      const m = await getMembership(task.team._id || task.team, userId);
      if (m && m.teamRole === "senior") isSenior = true;
    }
    return { task, isSenior, isAssignee };
  }

  if (task.team) {
    const m = await getMembership(task.team._id || task.team, userId);
    if (m) {
      isSenior = isSenior || m.teamRole === "senior";
      return { task, isSenior, isAssignee };
    }
  }
  if (isOwner || isTeamOwner || isAssignee) return { task, isSenior, isAssignee };
  throw httpError(403, "You do not have access to this task");
}

// ======================= PROJECT ATTACHMENTS =======================
// POST /api/projects/:id/attachments  { files: [{ name, type, dataUrl }] }
const uploadProjectAttachments = asyncHandler(async (req, res) => {
  const { project, isSenior } = await findAccessibleProject(req.params.id, req.user._id);
  if (!isSenior) throw httpError(403, "Only Senior Developers or the project owner can upload project files");

  const files = Array.isArray(req.body.files) ? req.body.files : [];
  if (!files.length) throw httpError(400, "Please choose at least one file to upload");
  if (files.length > 5) throw httpError(400, "You can upload up to 5 files at once");

  const saved = files.map((f) => ({
    ...saveUploadedFile(f, "projects"),
    uploadedBy: req.user._id,
    uploadedAt: new Date(),
  }));

  project.attachments.push(...saved);
  await project.save();
  await logActivity(req.user._id, "project", "file_uploaded", `Uploaded ${saved.length} file(s) to “${project.name}”`, project.team);
  res.status(201).json({ attachments: project.attachments });
});

// GET /api/projects/:id/attachments/:fileId  - authenticated private download
const downloadProjectAttachment = asyncHandler(async (req, res) => {
  const { project } = await findAccessibleProject(req.params.id, req.user._id);
  const file = project.attachments.id(req.params.fileId);
  if (!file) throw httpError(404, "File not found");

  const fullPath = getStoredFilePath(file.storedName, "projects");
  if (!fullPath) throw httpError(404, "File is missing on the server");
  res.download(fullPath, file.originalName);
});

// DELETE /api/projects/:id/attachments/:fileId
const deleteProjectAttachment = asyncHandler(async (req, res) => {
  const { project, isSenior } = await findAccessibleProject(req.params.id, req.user._id);
  if (!isSenior) throw httpError(403, "Only Senior Developers or the project owner can delete project files");

  const file = project.attachments.id(req.params.fileId);
  if (!file) throw httpError(404, "File not found");

  removeStoredFile(file.storedName, "projects");
  file.deleteOne();
  await project.save();
  res.json({ message: "Attachment deleted" });
});

// ======================= PROJECT MILESTONES =======================
// GET /api/projects/:id/milestones
const getMilestones = asyncHandler(async (req, res) => {
  const { project } = await findAccessibleProject(req.params.id, req.user._id);
  const milestones = await ProjectMilestone.find({ project: project._id }).sort({ targetDate: 1, createdAt: 1 });
  res.json({ milestones });
});

// POST /api/projects/:id/milestones
const createMilestone = asyncHandler(async (req, res) => {
  const { project, isSenior } = await findAccessibleProject(req.params.id, req.user._id);
  if (!isSenior) throw httpError(403, "Only Senior Developers can create milestones");

  const milestone = await ProjectMilestone.create({
    project: project._id,
    title: req.body.title,
    description: req.body.description || "",
    targetDate: req.body.targetDate || undefined,
    status: req.body.status || "Pending",
  });
  await logActivity(req.user._id, "milestone", "created", `Added milestone “${milestone.title}” to ${project.name}`, project.team);
  res.status(201).json({ milestone });
});

// PUT /api/milestones/:id
const updateMilestone = asyncHandler(async (req, res) => {
  if (!isValidId(req.params.id)) throw httpError(404, "Milestone not found");
  const milestone = await ProjectMilestone.findById(req.params.id);
  if (!milestone) throw httpError(404, "Milestone not found");
  const { isSenior } = await findAccessibleProject(milestone.project, req.user._id);
  if (!isSenior) throw httpError(403, "Only Senior Developers can update milestones");

  ["title", "description", "targetDate", "status"].forEach((k) => {
    if (req.body[k] !== undefined) milestone[k] = req.body[k] === "" ? undefined : req.body[k];
  });
  await milestone.save();
  res.json({ milestone });
});

// DELETE /api/milestones/:id
const deleteMilestone = asyncHandler(async (req, res) => {
  if (!isValidId(req.params.id)) throw httpError(404, "Milestone not found");
  const milestone = await ProjectMilestone.findById(req.params.id);
  if (!milestone) throw httpError(404, "Milestone not found");
  const { isSenior } = await findAccessibleProject(milestone.project, req.user._id);
  if (!isSenior) throw httpError(403, "Only Senior Developers can delete milestones");
  await milestone.deleteOne();
  res.json({ message: "Milestone deleted" });
});

// ======================= TASK COMMENTS =======================
// GET /api/tasks/:id/comments
const getTaskComments = asyncHandler(async (req, res) => {
  const { task } = await findAccessibleTask(req.params.id, req.user._id);
  const comments = await TaskComment.find({ task: task._id })
    .populate("author", "name username avatar")
    .sort({ createdAt: 1 });
  res.json({ comments });
});

// POST /api/tasks/:id/comments  { message, parentComment }
const addTaskComment = asyncHandler(async (req, res) => {
  const { task } = await findAccessibleTask(req.params.id, req.user._id);
  const message = String(req.body.message || "").trim();
  if (!message) throw httpError(400, "Comment cannot be empty");

  const comment = await TaskComment.create({
    task: task._id,
    author: req.user._id,
    parentComment: isValidId(req.body.parentComment) ? req.body.parentComment : null,
    message,
  });
  await comment.populate("author", "name username avatar");

  await logActivity(req.user._id, "comment", "created", `Commented on task “${task.title}”`, task.team);

  // Notify the other person involved (assignee or creator)
  const recipients = new Set();
  if (task.assignedTo && String(task.assignedTo) !== String(req.user._id)) recipients.add(String(task.assignedTo));
  if (task.assignedBy && String(task.assignedBy) !== String(req.user._id)) recipients.add(String(task.assignedBy));
  if (task.owner && String(task.owner) !== String(req.user._id)) recipients.add(String(task.owner));

  for (const recipientId of recipients) {
    await createNotification({
      owner: recipientId,
      type: "comment",
      title: `New comment on “${task.title}”`,
      message: `${req.user.name}: ${message.slice(0, 120)}`,
      link: `/tasks/${task._id}`,
      task: task._id,
      team: task.team || undefined,
    });
  }

  res.status(201).json({ comment });
});

// ======================= TASK SUBMISSIONS & REVIEWS =======================
// GET /api/tasks/:id/submissions  - version history for a task
const getTaskSubmissions = asyncHandler(async (req, res) => {
  const { task } = await findAccessibleTask(req.params.id, req.user._id);
  const submissions = await TaskSubmission.find({ task: task._id })
    .populate("submittedBy", "name username avatar")
    .populate("reviewedBy", "name username avatar")
    .sort({ version: -1 });
  res.json({ submissions });
});

// POST /api/tasks/:id/submissions  { message, files: [{ name, type, dataUrl }] }
const createTaskSubmission = asyncHandler(async (req, res) => {
  const { task } = await findAccessibleTask(req.params.id, req.user._id);
  const files = Array.isArray(req.body.files) ? req.body.files : [];
  const message = String(req.body.message || "").trim();

  if (!files.length && !message) {
    throw httpError(400, "Please attach at least one file or include a submission message");
  }
  if (files.length > 5) throw httpError(400, "You can attach up to 5 files per submission");

  const savedFiles = files.map((f) => saveUploadedFile(f, "submissions"));
  const last = await TaskSubmission.findOne({ task: task._id }).sort({ version: -1 }).select("version");
  const version = last ? last.version + 1 : 1;

  const submission = await TaskSubmission.create({
    task: task._id,
    team: task.team || undefined,
    submittedBy: req.user._id,
    version,
    message,
    files: savedFiles,
    reviewStatus: "pending",
    submittedAt: new Date(),
  });

  // Automatically move task status to Under Review
  task.status = "Under Review";
  await task.save();

  await logActivity(req.user._id, "submission", "uploaded", `Submitted v${version} for task “${task.title}”`, task.team);

  // Notify Seniors in the team (or task owner)
  const reviewers = new Set();
  if (task.assignedBy) reviewers.add(String(task.assignedBy));
  if (task.owner) reviewers.add(String(task.owner));
  if (task.team) {
    const seniors = await TeamMembership.find({ team: task.team, teamRole: "senior" }, "user");
    seniors.forEach((s) => reviewers.add(String(s.user)));
  }
  reviewers.delete(String(req.user._id));

  for (const rId of reviewers) {
    await createNotification({
      owner: rId,
      type: "submission",
      title: "New submission ready for review",
      message: `${req.user.name} submitted v${version} for “${task.title}”.`,
      link: `/reviews`,
      task: task._id,
      team: task.team || undefined,
    });
  }

  await submission.populate("submittedBy", "name username avatar");
  res.status(201).json({ submission, taskStatus: task.status });
});

// GET /api/submissions/:id/files/:fileId  - secure authenticated download
const downloadSubmissionFile = asyncHandler(async (req, res) => {
  if (!isValidId(req.params.id)) throw httpError(404, "Submission not found");
  const submission = await TaskSubmission.findById(req.params.id);
  if (!submission) throw httpError(404, "Submission not found");

  await findAccessibleTask(submission.task, req.user._id);
  const file = submission.files.id(req.params.fileId);
  if (!file) throw httpError(404, "File not found");

  const fullPath = getStoredFilePath(file.storedName, "submissions");
  if (!fullPath) throw httpError(404, "File is missing on the server");
  res.download(fullPath, file.originalName);
});

// GET /api/submissions/review-queue  - pending submissions for teams where user is Senior
const getReviewQueue = asyncHandler(async (req, res) => {
  const seniorMemberships = await TeamMembership.find({ user: req.user._id, teamRole: "senior" }, "team");
  const seniorTeamIds = seniorMemberships.map((m) => m.team);

  const filter = {
    reviewStatus: req.query.status === "all" ? { $in: ["pending", "approved", "changes_requested"] } : "pending",
    $or: [{ team: { $in: seniorTeamIds } }],
    // Never show a reviewer their own submission as something they can approve in pending queue
    ...(req.query.status !== "all" ? { submittedBy: { $ne: req.user._id } } : {}),
  };

  // Also include non-team tasks owned by this user
  const ownTasks = await Task.find({ owner: req.user._id, team: null }, "_id");
  if (ownTasks.length) filter.$or.push({ task: { $in: ownTasks.map((t) => t._id) } });

  const submissions = await TaskSubmission.find(filter)
    .populate({ path: "task", select: "title priority status dueDate project", populate: { path: "project", select: "name" } })
    .populate("team", "name")
    .populate("submittedBy", "name username email avatar")
    .populate("reviewedBy", "name username")
    .sort({ submittedAt: -1 });

  res.json({ submissions });
});

// POST /api/submissions/:id/review  { action: "approve" | "request_changes", reviewMessage }
const reviewSubmission = asyncHandler(async (req, res) => {
  if (!isValidId(req.params.id)) throw httpError(404, "Submission not found");
  const { action, reviewMessage = "" } = req.body;
  if (!["approve", "request_changes"].includes(action)) {
    throw httpError(400, "Action must be approve or request_changes");
  }
  if (action === "request_changes" && !String(reviewMessage).trim()) {
    throw httpError(400, "Please provide a feedback message when requesting changes");
  }

  const submission = await TaskSubmission.findById(req.params.id);
  if (!submission) throw httpError(404, "Submission not found");

  const { task, isSenior } = await findAccessibleTask(submission.task, req.user._id);
  if (!isSenior) {
    throw httpError(403, "Only Senior Developers can review or approve submissions.");
  }
  if (String(submission.submittedBy) === String(req.user._id) && task.team) {
    throw httpError(403, "You cannot approve your own submission.");
  }

  submission.reviewedBy = req.user._id;
  submission.reviewedAt = new Date();
  submission.reviewMessage = String(reviewMessage).trim();

  if (action === "approve") {
    submission.reviewStatus = "approved";
    task.status = "Completed";
  } else {
    submission.reviewStatus = "changes_requested";
    task.status = "In Progress";
  }

  await submission.save();
  await task.save();

  await logActivity(
    req.user._id,
    "submission",
    action === "approve" ? "approved" : "changes_requested",
    action === "approve"
      ? `Approved submission v${submission.version} for “${task.title}”`
      : `Requested changes on v${submission.version} for “${task.title}”`,
    task.team
  );

  await createNotification({
    owner: submission.submittedBy,
    type: "review",
    title: action === "approve" ? "Submission approved! 🎉" : "Changes requested on submission",
    message:
      action === "approve"
        ? `${req.user.name} approved your submission for “${task.title}”.`
        : `${req.user.name} requested changes on “${task.title}”: ${submission.reviewMessage.slice(0, 120)}`,
    link: `/tasks/${task._id}`,
    task: task._id,
    team: task.team || undefined,
  });

  res.json({ submission, taskStatus: task.status });
});

// ======================= ASSIGNED WORKSPACE =======================
// GET /api/tasks/assigned  - tasks assigned to me, plus ALL assigned tasks in teams I own (or created by me)
const getAssignedTasks = asyncHandler(async (req, res) => {
  const ownedTeamIds = await getOwnedTeamIds(req.user._id);
  const ownedSet = new Set(ownedTeamIds.map(String));
  const tasks = await Task.find({
    isArchived: { $ne: true },
    assignedTo: { $ne: null },
    $or: [
      { assignedTo: req.user._id },
      { owner: req.user._id },
      ...(ownedTeamIds.length ? [{ team: { $in: ownedTeamIds } }] : []),
    ],
  })
    .populate("project", "name status")
    .populate("team", "name")
    .populate("assignedTo", "name username avatar")
    .populate("assignedBy", "name username avatar")
    .sort({ dueDate: 1, createdAt: -1 });

  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const soon = new Date(todayStart.getTime() + 7 * 86400000);

  const summary = {
    total: tasks.length,
    planning: tasks.filter((t) => t.status === "Planning").length,
    todo: tasks.filter((t) => t.status === "To Do").length,
    inProgress: tasks.filter((t) => t.status === "In Progress").length,
    review: tasks.filter((t) => t.status === "Under Review" || t.status === "Review").length,
    completed: tasks.filter((t) => t.status === "Completed").length,
    overdue: tasks.filter((t) => t.status !== "Completed" && t.dueDate && t.dueDate < todayStart).length,
    upcoming: tasks.filter((t) => t.status !== "Completed" && t.dueDate && t.dueDate >= todayStart && t.dueDate <= soon).length,
  };

  const withFlags = tasks.map((t) => ({
    ...t.toObject(),
    canManage: String(t.owner) === String(req.user._id) || (t.team && ownedSet.has(String(t.team._id || t.team))),
  }));

  res.json({ tasks: withFlags, summary, isOwnerView: ownedTeamIds.length > 0 });
});

// ======================= TEAM DASHBOARD =======================
// GET /api/dashboard/team
const getTeamDashboard = asyncHandler(async (req, res) => {
  const teamIds = await getUserTeamIds(req.user._id);
  const [teamsCount, teamProjects, teamTasks, pendingReviews, teamActivity] = await Promise.all([
    Promise.resolve(teamIds.length),
    Project.find({ team: { $in: teamIds } }).populate("team", "name").sort({ createdAt: -1 }),
    Task.find({ team: { $in: teamIds } })
      .populate("project", "name")
      .populate("team", "name")
      .populate("assignedTo", "name username avatar")
      .sort({ dueDate: 1 }),
    TaskSubmission.countDocuments({ team: { $in: teamIds }, reviewStatus: "pending" }),
    Activity.find({ team: { $in: teamIds } }).populate("owner", "name username").populate("team", "name").sort({ createdAt: -1 }).limit(12),
  ]);

  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const completed = teamTasks.filter((t) => t.status === "Completed").length;

  const stats = {
    totalTeams: teamsCount,
    totalTeamProjects: teamProjects.length,
    totalTasks: teamTasks.length,
    pendingTasks: teamTasks.filter((t) => t.status !== "Completed").length,
    reviewTasks: teamTasks.filter((t) => t.status === "Under Review" || t.status === "Review").length,
    completedTasks: completed,
    overdueTasks: teamTasks.filter((t) => t.status !== "Completed" && t.dueDate && t.dueDate < todayStart).length,
    teamCompletionRate: teamTasks.length ? Math.round((completed / teamTasks.length) * 100) : 0,
    pendingReviews,
  };

  // Developer workload breakdown
  const workloadMap = {};
  for (const t of teamTasks) {
    if (!t.assignedTo) continue;
    const key = String(t.assignedTo._id);
    if (!workloadMap[key]) {
      workloadMap[key] = { user: t.assignedTo, total: 0, completed: 0, inProgress: 0, review: 0 };
    }
    workloadMap[key].total += 1;
    if (t.status === "Completed") workloadMap[key].completed += 1;
    if (t.status === "In Progress") workloadMap[key].inProgress += 1;
    if (t.status === "Under Review" || t.status === "Review") workloadMap[key].review += 1;
  }

  res.json({
    stats,
    workload: Object.values(workloadMap),
    activity: teamActivity,
  });
});

module.exports = {
  findAccessibleProject,
  findAccessibleTask,
  uploadProjectAttachments,
  downloadProjectAttachment,
  deleteProjectAttachment,
  getMilestones,
  createMilestone,
  updateMilestone,
  deleteMilestone,
  getTaskComments,
  addTaskComment,
  getTaskSubmissions,
  createTaskSubmission,
  downloadSubmissionFile,
  getReviewQueue,
  reviewSubmission,
  getAssignedTasks,
  getTeamDashboard,
};
