const mongoose = require("mongoose");

// Links a User to a Team with a team-specific role (senior or junior).
// A user can be senior in Team A and junior in Team B.
const teamMembershipSchema = new mongoose.Schema(
  {
    team: { type: mongoose.Schema.Types.ObjectId, ref: "Team", required: true, index: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    teamRole: { type: String, enum: ["senior", "junior"], default: "junior" },
    joinedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

// Guarantee one membership record per user per team
teamMembershipSchema.index({ team: 1, user: 1 }, { unique: true });

module.exports = mongoose.model("TeamMembership", teamMembershipSchema);
