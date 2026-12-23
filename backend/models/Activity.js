const mongoose = require("mongoose");

// A small log of what users did, shown in "Recent Activity" and "Team Activity"
const activitySchema = new mongoose.Schema(
  {
    owner: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    team: { type: mongoose.Schema.Types.ObjectId, ref: "Team", default: null, index: true },
    type: {
      type: String,
      enum: ["project", "task", "bug", "team", "comment", "submission", "milestone"],
      required: true,
    },
    action: { type: String, required: true, trim: true, maxlength: 40 },
    message: { type: String, required: true },
    read: { type: Boolean, default: false },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Activity", activitySchema);
