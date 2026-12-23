const crypto = require("crypto");
const Team = require("../models/Team");
const TeamMembership = require("../models/TeamMembership");
const TeamInvitation = require("../models/TeamInvitation");
const User = require("../models/User");
const Project = require("../models/Project");
const Task = require("../models/Task");
const Activity = require("../models/Activity");
const { asyncHandler, httpError, isValidId, logActivity } = require("../utils/helpers");
const { createNotification } = require("../utils/notifications");

// ---------- Permission Helpers ----------
async function getMembership(teamId, userId) {
  if (!isValidId(teamId) || !userId) return null;
  return TeamMembership.findOne({ team: teamId, user: userId });
}

async function getUserTeamIds(userId) {
  const rows = await TeamMembership.find({ user: userId }, "team teamRole");
  return rows.map((r) => r.team);
}

async function getOwnedTeamIds(userId) {
  const rows = await Team.find({ owner: userId }, "_id");
  return rows.map((r) => r._id);
}

async function requireTeamMember(teamId, userId) {
  if (!isValidId(teamId)) throw httpError(404, "Team not found");
  const team = await Team.findById(teamId);
  if (!team) throw httpError(404, "Team not found");
  const membership = await getMembership(teamId, userId);
  const isOwner = String(team.owner) === String(userId);
  if (!membership && !isOwner) {
    throw httpError(403, "You are not a member of this team.");
  }
  return { team, membership, isOwner, isSenior: isOwner || membership?.teamRole === "senior" };
}

async function requireTeamSenior(teamId, userId) {
  const ctx = await requireTeamMember(teamId, userId);
  if (!ctx.isSenior) {
    throw httpError(403, "Only Team Owners or Senior Developers can perform this action.");
  }
  return ctx;
}

async function requireTeamOwner(teamId, userId) {
  const ctx = await requireTeamMember(teamId, userId);
  if (!ctx.isOwner) {
    throw httpError(403, "Only the Team Owner can perform this action.");
  }
  return ctx;
}

// GET /api/teams  - list all teams the logged-in user belongs to
const getMyTeams = asyncHandler(async (req, res) => {
  const memberships = await TeamMembership.find({ user: req.user._id }).populate({
    path: "team",
    populate: { path: "owner", select: "name username email avatar" },
  });

  const valid = memberships.filter((m) => m.team);
  const teamIds = valid.map((m) => m.team._id);

  const [memberCounts, projectCounts] = await Promise.all([
    TeamMembership.aggregate([{ $match: { team: { $in: teamIds } } }, { $group: { _id: "$team", count: { $sum: 1 } } }]),
    Project.aggregate([{ $match: { team: { $in: teamIds } } }, { $group: { _id: "$team", count: { $sum: 1 } } }]),
  ]);

  const mMap = Object.fromEntries(memberCounts.map((c) => [String(c._id), c.count]));
  const pMap = Object.fromEntries(projectCounts.map((c) => [String(c._id), c.count]));

  // Always persist inviteCode to MongoDB for teams that don't have one yet
  for (const m of valid) {
    if (!m.team.inviteCode) {
      const code = crypto.randomBytes(10).toString("hex");
      await Team.updateOne({ _id: m.team._id }, { $set: { inviteCode: code } });
      m.team.inviteCode = code;
    }
  }

  const teams = valid.map((m) => ({
    _id: m.team._id,
    name: m.team.name,
    description: m.team.description,
    owner: m.team.owner,
    inviteCode: m.team.inviteCode,
    isOwner: String(m.team.owner?._id || m.team.owner) === String(req.user._id),
    myRole: m.teamRole,
    memberCount: mMap[String(m.team._id)] || 1,
    projectCount: pMap[String(m.team._id)] || 0,
    createdAt: m.team.createdAt,
  }));

  res.json({ teams });
});

// POST /api/teams  - create a new team (creator becomes Owner + Senior)
const createTeam = asyncHandler(async (req, res) => {
  const name = String(req.body.name || "").trim();
  const description = String(req.body.description || "").trim();
  if (!name) throw httpError(400, "Team name is required");

  const team = await Team.create({
    name,
    description,
    owner: req.user._id,
    inviteCode: crypto.randomBytes(10).toString("hex"),
  });

  await TeamMembership.create({
    team: team._id,
    user: req.user._id,
    teamRole: "senior",
  });

  await logActivity(req.user._id, "team", "created", `Created team “${team.name}”`, team._id);
  res.status(201).json({ team });
});

// GET /api/teams/:id  - full team details for members
const getTeamDetails = asyncHandler(async (req, res) => {
  const { team, membership, isOwner, isSenior } = await requireTeamMember(req.params.id, req.user._id);
  if (!team.inviteCode) {
    const code = crypto.randomBytes(10).toString("hex");
    await Team.updateOne({ _id: team._id }, { $set: { inviteCode: code } });
    team.inviteCode = code;
  }
  await team.populate("owner", "name username email avatar");

  const [memberships, projects, tasks, invitations, activities] = await Promise.all([
    TeamMembership.find({ team: team._id }).populate("user", "name username email avatar jobTitle"),
    Project.find({ team: team._id }).sort({ createdAt: -1 }),
    Task.find({ team: team._id })
      .populate("project", "name")
      .populate("assignedTo", "name username avatar")
      .populate("assignedBy", "name username")
      .sort({ createdAt: -1 }),
    isSenior
      ? TeamInvitation.find({ team: team._id, status: "pending" })
          .populate("invitedUser", "name username email avatar")
          .populate("invitedBy", "name username")
          .sort({ createdAt: -1 })
      : [],
    Activity.find({ team: team._id }).populate("owner", "name username").sort({ createdAt: -1 }).limit(20),
  ]);

  res.json({
    team,
    myRole: membership?.teamRole || (isOwner ? "senior" : "junior"),
    isOwner,
    isSenior,
    members: memberships
      .filter((m) => m.user)
      .map((m) => ({
        membershipId: m._id,
        user: m.user,
        teamRole: m.teamRole,
        isOwner: String(m.user._id) === String(team.owner?._id || team.owner),
        joinedAt: m.joinedAt,
      })),
    projects,
    tasks,
    invitations,
    activities,
  });
});

// PUT /api/teams/:id  - update team settings (owner only)
const updateTeam = asyncHandler(async (req, res) => {
  const { team } = await requireTeamOwner(req.params.id, req.user._id);
  if (req.body.name !== undefined) {
    const clean = String(req.body.name).trim();
    if (!clean) throw httpError(400, "Team name cannot be empty");
    team.name = clean;
  }
  if (req.body.description !== undefined) {
    team.description = String(req.body.description).trim();
  }
  await team.save();
  await logActivity(req.user._id, "team", "updated", `Updated team “${team.name}”`, team._id);
  res.json({ team });
});

// POST /api/teams/:id/transfer-ownership  { newOwnerId }
const transferOwnership = asyncHandler(async (req, res) => {
  const { team } = await requireTeamOwner(req.params.id, req.user._id);
  const { newOwnerId } = req.body;
  if (!isValidId(newOwnerId)) throw httpError(400, "Please select a valid team member");
  if (String(newOwnerId) === String(team.owner)) {
    throw httpError(400, "This user is already the team owner");
  }
  const targetMember = await TeamMembership.findOne({ team: team._id, user: newOwnerId }).populate("user", "name");
  if (!targetMember) throw httpError(404, "Selected user is not a member of this team");

  targetMember.teamRole = "senior";
  await targetMember.save();
  team.owner = newOwnerId;
  await team.save();

  await logActivity(req.user._id, "team", "ownership", `Transferred ownership of “${team.name}” to ${targetMember.user.name}`, team._id);
  await createNotification({
    owner: newOwnerId,
    type: "team",
    title: "You are now Team Owner",
    message: `Ownership of team “${team.name}” was transferred to you.`,
    link: `/teams/${team._id}`,
    team: team._id,
  });

  res.json({ team, message: "Team ownership transferred successfully" });
});

// POST /api/teams/:id/invite  { email, assignedTeamRole }
const inviteMember = asyncHandler(async (req, res) => {
  const { team } = await requireTeamSenior(req.params.id, req.user._id);
  const email = String(req.body.email || "").toLowerCase().trim();
  const assignedTeamRole = req.body.assignedTeamRole === "senior" ? "senior" : "junior";

  if (!email) throw httpError(400, "Please enter a registered developer email");
  const targetUser = await User.findOne({ email });
  if (!targetUser) {
    throw httpError(404, "No registered DevSpace account found with that email. Ask them to register first.");
  }

  const existingMember = await TeamMembership.findOne({ team: team._id, user: targetUser._id });
  if (existingMember) {
    throw httpError(400, "This developer is already a member of the team");
  }

  const existingInvite = await TeamInvitation.findOne({ team: team._id, invitedUser: targetUser._id, status: "pending" });
  if (existingInvite) {
    throw httpError(400, "A pending invitation already exists for this developer");
  }

  const invitation = await TeamInvitation.create({
    team: team._id,
    invitedUser: targetUser._id,
    invitedBy: req.user._id,
    assignedTeamRole,
    status: "pending",
  });

  await logActivity(
    req.user._id,
    "team",
    "invited",
    `Invited ${targetUser.name} to “${team.name}” as ${assignedTeamRole === "senior" ? "Senior" : "Junior"}`,
    team._id
  );
  await createNotification({
    owner: targetUser._id,
    type: "invitation",
    title: "Team invitation",
    message: `${req.user.name} invited you to join “${team.name}” as a ${assignedTeamRole === "senior" ? "Senior" : "Junior"} Developer.`,
    link: "/teams",
    team: team._id,
  });

  res.status(201).json({ invitation });
});

// GET /api/invitations  - pending invitations for the logged-in user
const getMyInvitations = asyncHandler(async (req, res) => {
  const invitations = await TeamInvitation.find({ invitedUser: req.user._id, status: "pending" })
    .populate("team", "name description")
    .populate("invitedBy", "name username avatar")
    .sort({ createdAt: -1 });
  res.json({ invitations });
});

// POST /api/invitations/:id/respond  { action: "accept" | "reject" }
const respondInvitation = asyncHandler(async (req, res) => {
  if (!isValidId(req.params.id)) throw httpError(404, "Invitation not found");
  const action = req.body.action;
  if (!["accept", "reject"].includes(action)) {
    throw httpError(400, "Action must be accept or reject");
  }

  const invite = await TeamInvitation.findOne({ _id: req.params.id, invitedUser: req.user._id }).populate("team", "name");
  if (!invite) throw httpError(404, "Invitation not found");
  if (invite.status !== "pending") {
    throw httpError(400, `This invitation has already been ${invite.status}`);
  }

  if (action === "accept") {
    const existing = await TeamMembership.findOne({ team: invite.team._id, user: req.user._id });
    if (!existing) {
      await TeamMembership.create({
        team: invite.team._id,
        user: req.user._id,
        teamRole: invite.assignedTeamRole,
      });
    }
    invite.status = "accepted";
    await invite.save();

    await logActivity(req.user._id, "team", "joined", `${req.user.name} joined team “${invite.team.name}”`, invite.team._id);
    await createNotification({
      owner: invite.invitedBy,
      type: "team",
      title: "Invitation accepted",
      message: `${req.user.name} accepted your invitation to join “${invite.team.name}”.`,
      link: `/teams/${invite.team._id}`,
      team: invite.team._id,
    });
    return res.json({ message: `You joined “${invite.team.name}”`, teamId: invite.team._id });
  }

  invite.status = "rejected";
  await invite.save();
  res.json({ message: "Invitation rejected" });
});

// PATCH /api/teams/:id/members/:userId/role  { teamRole }
const updateMemberRole = asyncHandler(async (req, res) => {
  const { team } = await requireTeamOwner(req.params.id, req.user._id);
  const { userId } = req.params;
  const { teamRole } = req.body;
  if (!isValidId(userId)) throw httpError(404, "Member not found");
  if (!["senior", "junior"].includes(teamRole)) {
    throw httpError(400, "teamRole must be senior or junior");
  }
  if (String(userId) === String(team.owner) && teamRole !== "senior") {
    throw httpError(400, "The Team Owner must remain a Senior Developer.");
  }

  const membership = await TeamMembership.findOne({ team: team._id, user: userId }).populate("user", "name");
  if (!membership) throw httpError(404, "Member not found in this team");

  membership.teamRole = teamRole;
  await membership.save();

  await logActivity(
    req.user._id,
    "team",
    "role_changed",
    `Changed ${membership.user.name}'s role to ${teamRole === "senior" ? "Senior" : "Junior"} in “${team.name}”`,
    team._id
  );
  res.json({ membership });
});

// DELETE /api/teams/:id/members/:userId
const removeMember = asyncHandler(async (req, res) => {
  const { team } = await requireTeamOwner(req.params.id, req.user._id);
  const { userId } = req.params;
  if (!isValidId(userId)) throw httpError(404, "Member not found");
  if (String(userId) === String(team.owner)) {
    throw httpError(400, "The Team Owner cannot be removed from the team. Transfer ownership first.");
  }

  const membership = await TeamMembership.findOne({ team: team._id, user: userId }).populate("user", "name");
  if (!membership) throw httpError(404, "Member not found in this team");

  await membership.deleteOne();
  await logActivity(req.user._id, "team", "removed", `Removed ${membership.user.name} from “${team.name}”`, team._id);
  res.json({ message: "Member removed from team" });
});

// GET /api/activity/teams  - combined activity across all teams the user belongs to
const getTeamActivity = asyncHandler(async (req, res) => {
  const teamIds = await getUserTeamIds(req.user._id);
  const activities = await Activity.find({ team: { $in: teamIds } })
    .populate("owner", "name username avatar")
    .populate("team", "name")
    .sort({ createdAt: -1 })
    .limit(50);
  res.json({ activities });
});

// DELETE /api/teams/:id  - delete team (owner only)
const deleteTeam = asyncHandler(async (req, res) => {
  const { team } = await requireTeamOwner(req.params.id, req.user._id);
  await Promise.all([
    TeamMembership.deleteMany({ team: team._id }),
    TeamInvitation.deleteMany({ team: team._id }),
    Activity.deleteMany({ team: team._id }),
    Project.updateMany({ team: team._id }, { $set: { team: null } }),
    Task.updateMany({ team: team._id }, { $set: { team: null } }),
  ]);
  await team.deleteOne();
  res.json({ message: `Team “${team.name}” deleted.` });
});

// POST /api/teams/join/:code  - any logged-in DevSpace user can join via shareable invite link
const joinTeamByCode = asyncHandler(async (req, res) => {
  const code = String(req.params.code || "").trim();
  if (!code) throw httpError(400, "Invalid invite link");

  const team = await Team.findOne({ inviteCode: code });
  if (!team) throw httpError(404, "This team invite link is invalid or has expired.");

  const existing = await TeamMembership.findOne({ team: team._id, user: req.user._id });
  if (existing) {
    return res.json({ teamId: team._id, teamName: team.name, alreadyMember: true, message: `You are already a member of “${team.name}”.` });
  }

  await TeamMembership.create({
    team: team._id,
    user: req.user._id,
    teamRole: "junior",
  });

  await logActivity(req.user._id, "team", "joined", `${req.user.name} joined “${team.name}” via invite link`, team._id);
  await createNotification({
    owner: team.owner,
    type: "team",
    title: "New member joined via link",
    message: `${req.user.name} joined team “${team.name}” as a Junior Developer.`,
    link: `/teams/${team._id}`,
    team: team._id,
  });

  res.status(201).json({ teamId: team._id, teamName: team.name, alreadyMember: false, message: `Welcome to “${team.name}”!` });
});

// POST /api/teams/:id/leave  - joined member leaves their own team (owner must transfer first)
const leaveTeam = asyncHandler(async (req, res) => {
  const { team, membership, isOwner } = await requireTeamMember(req.params.id, req.user._id);
  if (isOwner) {
    throw httpError(400, "The Team Owner cannot leave while still owning the team. Transfer ownership first.");
  }
  if (!membership) throw httpError(404, "You are not a member of this team");

  await membership.deleteOne();
  await logActivity(req.user._id, "team", "left", `${req.user.name} left team “${team.name}”`, team._id);
  res.json({ message: `You have left “${team.name}”.` });
});

// GET /api/teams/members-map  - returns active members for all teams the user belongs to
const getMembersMap = asyncHandler(async (req, res) => {
  const memberships = await TeamMembership.find({ user: req.user._id }, "team teamRole");
  const ownedTeams = await Team.find({ owner: req.user._id }, "_id name owner");
  const teamIds = Array.from(new Set([
    ...memberships.map((m) => String(m.team)),
    ...ownedTeams.map((t) => String(t._id)),
  ]));
  if (!teamIds.length) return res.json({ teams: [], membersByTeam: {} });

  const [teams, allMembers] = await Promise.all([
    Team.find({ _id: { $in: teamIds } }, "name owner").lean(),
    TeamMembership.find({ team: { $in: teamIds } })
      .populate("user", "name username email avatar")
      .lean(),
  ]);

  const ownerByTeam = Object.fromEntries(teams.map((t) => [String(t._id), String(t.owner)]));
  const membersByTeam = {};
  for (const tid of teamIds) membersByTeam[tid] = [];
  for (const m of allMembers) {
    if (!m.user) continue;
    const tid = String(m.team);
    membersByTeam[tid].push({
      _id: String(m.user._id),
      name: m.user.name,
      username: m.user.username,
      teamRole: m.teamRole,
      isOwner: ownerByTeam[tid] === String(m.user._id),
    });
  }
  res.json({ teams, membersByTeam });
});

module.exports = {
  getMembership,
  getUserTeamIds,
  getOwnedTeamIds,
  requireTeamMember,
  requireTeamSenior,
  requireTeamOwner,
  getMyTeams,
  getMembersMap,
  createTeam,
  getTeamDetails,
  updateTeam,
  deleteTeam,
  leaveTeam,
  joinTeamByCode,
  transferOwnership,
  inviteMember,
  getMyInvitations,
  respondInvitation,
  updateMemberRole,
  removeMember,
  getTeamActivity,
};
