const mongoose = require("mongoose");

const taskSchema = new mongoose.Schema(
  {
    owner: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    project: { type: mongoose.Schema.Types.ObjectId, ref: "Project", required: [true, "Please select a project"] },
    team: { type: mongoose.Schema.Types.ObjectId, ref: "Team", default: null, index: true },
    assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null, index: true },
    assignedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    title: { type: String, required: [true, "Task title is required"], trim: true, maxlength: 150 },
    description: { type: String, default: "", maxlength: 1000 },
    priority: { type: String, enum: ["Low", "Medium", "High", "Urgent"], default: "Medium" },
    status: { type: String, enum: ["Planning", "To Do", "In Progress", "Under Review", "Review", "Completed"], default: "To Do" },
    startDate: { type: Date },
    dueDate: { type: Date },
    completedAt: { type: Date }, // filled automatically when status becomes Completed
    isArchived: { type: Boolean, default: false },
  },
  { timestamps: true }
);

// Keep completedAt in sync with the status
taskSchema.pre("save", function (next) {
  if (this.isModified("status")) {
    this.completedAt = this.status === "Completed" ? new Date() : undefined;
  }
  next();
});

module.exports = mongoose.model("Task", taskSchema);
