const mongoose = require("mongoose");

const bugSchema = new mongoose.Schema(
  {
    owner: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    project: { type: mongoose.Schema.Types.ObjectId, ref: "Project", required: [true, "Please select a project"] },
    team: { type: mongoose.Schema.Types.ObjectId, ref: "Team", default: null, index: true },
    assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null, index: true },
    title: { type: String, required: [true, "Bug title is required"], trim: true, maxlength: 150 },
    description: { type: String, required: [true, "Bug description is required"], maxlength: 2000 },
    stepsToReproduce: { type: String, default: "", maxlength: 2000 },
    expectedResult: { type: String, default: "", maxlength: 1000 },
    actualResult: { type: String, default: "", maxlength: 1000 },
    severity: { type: String, enum: ["Low", "Medium", "High", "Critical"], default: "Medium" },
    priority: { type: String, enum: ["Low", "Medium", "High", "Urgent"], default: "Medium" },
    status: { type: String, enum: ["Open", "In Progress", "Resolved", "Closed"], default: "Open" },
    resolvedAt: { type: Date },
    isArchived: { type: Boolean, default: false },
  },
  { timestamps: true }
);

bugSchema.pre("save", function (next) {
  if (this.isModified("status")) {
    const done = this.status === "Resolved" || this.status === "Closed";
    if (done && !this.resolvedAt) this.resolvedAt = new Date();
    if (!done) this.resolvedAt = undefined;
  }
  next();
});

module.exports = mongoose.model("Bug", bugSchema);
