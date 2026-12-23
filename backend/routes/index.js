const express = require("express");
const { protect, requireAdmin } = require("../middleware/auth");
const createRateLimiter = require("../middleware/rateLimit");
const auth = require("../controllers/authController");
const users = require("../controllers/userController");
const projects = require("../controllers/projectController");
const tasks = require("../controllers/taskController");
const bugs = require("../controllers/bugController");
const admin = require("../controllers/adminController");
const teams = require("../controllers/teamController");
const collab = require("../controllers/collaborationController");
const { getDashboard } = require("../controllers/dashboardController");
const Subscriber = require("../models/Subscriber");
const { asyncHandler, httpError } = require("../utils/helpers");

const router = express.Router();

const authLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 30,
  message: "Too many login or registration attempts. Please try again in 15 minutes.",
});
const newsletterLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 15,
  message: "Too many subscription requests. Please try again later.",
});

// ---------- Auth (public) ----------
router.post("/auth/register", authLimiter, auth.register);
router.post("/auth/login", authLimiter, auth.login);
router.get("/auth/me", protect, auth.me);

// ---------- Newsletter (public, used on the landing page) ----------
router.post(
  "/newsletter",
  newsletterLimiter,
  asyncHandler(async (req, res) => {
    const firstName = String(req.body.firstName || "").trim().slice(0, 60);
    const email = String(req.body.email || "").toLowerCase().trim();
    if (!/^\S+@\S+\.\S+$/.test(email)) {
      throw httpError(400, "Please enter a valid email address");
    }
    const exists = await Subscriber.findOne({ email });
    if (exists) return res.json({ message: "You are already subscribed. Thank you!" });
    await Subscriber.create({ firstName, email });
    res.status(201).json({ message: "Thanks for subscribing!" });
  })
);

// Everything below needs a valid login token and an active account
router.use(protect);

// ---------- User / profile ----------
router.put("/users/me", users.updateProfile);
router.put("/users/me/password", users.changePassword);
router.get("/users/me/notifications", users.getNotifications);
router.patch("/users/me/notifications/read", users.markNotificationsRead);
router.patch("/users/me/notifications/:id/read", users.toggleNotificationRead);
router.patch("/users/me/notifications/:id/dismiss-popup", users.dismissNotificationPopup);
router.delete("/users/me/notifications/:id", users.dismissNotification);
router.delete("/users/me/notifications", users.clearNotifications);

// ---------- Dashboard ----------
router.get("/dashboard", getDashboard);
router.get("/dashboard/team", collab.getTeamDashboard);

// ---------- Teams & Invitations ----------
router.get("/teams/members-map", teams.getMembersMap);
router.post("/teams/join/:code", teams.joinTeamByCode);
router.route("/teams").get(teams.getMyTeams).post(teams.createTeam);
router.route("/teams/:id").get(teams.getTeamDetails).put(teams.updateTeam).delete(teams.deleteTeam);
router.post("/teams/:id/invite", teams.inviteMember);
router.post("/teams/:id/leave", teams.leaveTeam);
router.post("/teams/:id/transfer-ownership", teams.transferOwnership);
router.patch("/teams/:id/members/:userId/role", teams.updateMemberRole);
router.delete("/teams/:id/members/:userId", teams.removeMember);
router.get("/invitations", teams.getMyInvitations);
router.post("/invitations/:id/respond", teams.respondInvitation);
router.get("/activity/teams", teams.getTeamActivity);

// ---------- Projects, Attachments & Milestones ----------
router.get("/projects/assigned", projects.getAssignedProjects);
router.route("/projects").get(projects.getProjects).post(projects.createProject);
router.route("/projects/:id").get(projects.getProject).put(projects.updateProject).delete(projects.deleteProject);
router.patch("/projects/:id/archive", projects.archiveProject);
router.post("/projects/:id/attachments", collab.uploadProjectAttachments);
router.get("/projects/:id/attachments/:fileId", collab.downloadProjectAttachment);
router.delete("/projects/:id/attachments/:fileId", collab.deleteProjectAttachment);
router.route("/projects/:id/milestones").get(collab.getMilestones).post(collab.createMilestone);
router.route("/milestones/:id").put(collab.updateMilestone).delete(collab.deleteMilestone);

// ---------- Tasks, Comments, Submissions & Reviews ----------
router.get("/tasks/assigned", collab.getAssignedTasks);
router.route("/tasks").get(tasks.getTasks).post(tasks.createTask);
router.route("/tasks/:id").get(tasks.getTask).put(tasks.updateTask).delete(tasks.deleteTask);
router.patch("/tasks/:id/status", tasks.updateTaskStatus);
router.patch("/tasks/:id/archive", tasks.archiveTask);
router.route("/tasks/:id/comments").get(collab.getTaskComments).post(collab.addTaskComment);
router.route("/tasks/:id/submissions").get(collab.getTaskSubmissions).post(collab.createTaskSubmission);

router.get("/submissions/review-queue", collab.getReviewQueue);
router.post("/submissions/:id/review", collab.reviewSubmission);
router.get("/submissions/:id/files/:fileId", collab.downloadSubmissionFile);

// ---------- Bugs ----------
router.get("/bugs/assigned", bugs.getAssignedBugs);
router.route("/bugs").get(bugs.getBugs).post(bugs.createBug);
router.route("/bugs/:id").get(bugs.getBug).put(bugs.updateBug).delete(bugs.deleteBug);
router.patch("/bugs/:id/status", bugs.updateBugStatus);
router.patch("/bugs/:id/archive", bugs.archiveBug);

// ---------- Admin (strictly protected by requireAdmin) ----------
router.get("/admin/stats", requireAdmin, admin.getAdminStats);
router.get("/admin/users", requireAdmin, admin.getUsers);
router.get("/admin/users/:id", requireAdmin, admin.getUserById);
router.patch("/admin/users/:id/status", requireAdmin, admin.setUserStatus);
router.delete("/admin/users/:id", requireAdmin, admin.deleteUser);

module.exports = router;
