const mongoose = require("mongoose");

const projectMilestoneSchema = new mongoose.Schema(
  {
    project: { type: mongoose.Schema.Types.ObjectId, ref: "Project", required: true, index: true },
    title: { type: String, required: [true, "Milestone title is required"], trim: true, maxlength: 120 },
    description: { type: String, default: "", maxlength: 600 },
    targetDate: { type: Date },
    status: { type: String, enum: ["Pending", "In Progress", "Completed"], default: "Pending" },
  },
  { timestamps: true }
);

module.exports = mongoose.model("ProjectMilestone", projectMilestoneSchema);
