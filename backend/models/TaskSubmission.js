const mongoose = require("mongoose");

const fileMetaSchema = new mongoose.Schema(
  {
    originalName: { type: String, required: true },
    storedName: { type: String, required: true },
    mimeType: { type: String, default: "application/octet-stream" },
    size: { type: Number, default: 0 },
  },
  { _id: true }
);

const taskSubmissionSchema = new mongoose.Schema(
  {
    task: { type: mongoose.Schema.Types.ObjectId, ref: "Task", required: true, index: true },
    team: { type: mongoose.Schema.Types.ObjectId, ref: "Team", index: true },
    submittedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    version: { type: Number, required: true, default: 1 },
    message: { type: String, default: "", maxlength: 1500 },
    files: [fileMetaSchema],
    reviewStatus: {
      type: String,
      enum: ["pending", "approved", "changes_requested"],
      default: "pending",
    },
    reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    reviewMessage: { type: String, default: "", maxlength: 1500 },
    submittedAt: { type: Date, default: Date.now },
    reviewedAt: { type: Date },
  },
  { timestamps: true }
);

module.exports = mongoose.model("TaskSubmission", taskSubmissionSchema);
