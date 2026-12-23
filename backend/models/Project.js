const mongoose = require("mongoose");

const attachmentSchema = new mongoose.Schema(
  {
    originalName: { type: String, required: true },
    storedName: { type: String, required: true },
    mimeType: { type: String, default: "application/octet-stream" },
    size: { type: Number, default: 0 },
    uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    uploadedAt: { type: Date, default: Date.now },
  },
  { _id: true }
);

const projectSchema = new mongoose.Schema(
  {
    owner: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    team: { type: mongoose.Schema.Types.ObjectId, ref: "Team", default: null, index: true },
    name: { type: String, required: [true, "Project name is required"], trim: true, maxlength: 100 },
    description: { type: String, default: "", maxlength: 1000 },
    requirements: { type: String, default: "", maxlength: 4000 },
    category: {
      type: String,
      enum: ["Web App", "Mobile App", "Full Stack", "Frontend", "Backend", "AI / ML", "Other"],
      default: "Web App",
    },
    technologies: [{ type: String, trim: true }],
    status: {
      type: String,
      enum: ["Planning", "In Progress", "On Hold", "Completed"],
      default: "Planning",
    },
    startDate: { type: Date, default: Date.now },
    deadline: { type: Date },
    attachments: [attachmentSchema],
    assignedMembers: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
    isArchived: { type: Boolean, default: false },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Project", projectSchema);
