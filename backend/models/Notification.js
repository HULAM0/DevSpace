const mongoose = require("mongoose");

// In-app notifications stored in MongoDB (no email/SMTP).
const notificationSchema = new mongoose.Schema(
  {
    owner: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    type: {
      type: String,
      enum: [
        "project",
        "task",
        "bug",
        "deadline",
        "project_complete_prompt",
        "invitation",
        "team",
        "comment",
        "submission",
        "review",
      ],
      required: true,
    },
    title: { type: String, required: true, trim: true, maxlength: 140 },
    message: { type: String, required: true, trim: true, maxlength: 400 },
    link: { type: String, default: "/dashboard" },
    project: { type: mongoose.Schema.Types.ObjectId, ref: "Project" },
    team: { type: mongoose.Schema.Types.ObjectId, ref: "Team" },
    task: { type: mongoose.Schema.Types.ObjectId, ref: "Task" },
    dedupeKey: { type: String, default: undefined },
    read: { type: Boolean, default: false },
    dismissed: { type: Boolean, default: false },
    popupDismissed: { type: Boolean, default: false },
  },
  { timestamps: true }
);

notificationSchema.index(
  { owner: 1, dedupeKey: 1 },
  { unique: true, partialFilterExpression: { dedupeKey: { $type: "string" } } }
);

module.exports = mongoose.model("Notification", notificationSchema);
