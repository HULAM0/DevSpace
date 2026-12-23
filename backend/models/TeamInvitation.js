const mongoose = require("mongoose");

const teamInvitationSchema = new mongoose.Schema(
  {
    team: { type: mongoose.Schema.Types.ObjectId, ref: "Team", required: true, index: true },
    invitedUser: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    invitedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    assignedTeamRole: { type: String, enum: ["senior", "junior"], default: "junior" },
    status: { type: String, enum: ["pending", "accepted", "rejected"], default: "pending" },
  },
  { timestamps: true }
);

// Prevent duplicate pending invitations for the same user & team
teamInvitationSchema.index(
  { team: 1, invitedUser: 1, status: 1 },
  { unique: true, partialFilterExpression: { status: "pending" } }
);

module.exports = mongoose.model("TeamInvitation", teamInvitationSchema);
