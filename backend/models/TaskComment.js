const mongoose = require("mongoose");

const taskCommentSchema = new mongoose.Schema(
  {
    task: { type: mongoose.Schema.Types.ObjectId, ref: "Task", required: true, index: true },
    author: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    parentComment: { type: mongoose.Schema.Types.ObjectId, ref: "TaskComment", default: null },
    message: { type: String, required: [true, "Comment cannot be empty"], trim: true, maxlength: 1500 },
  },
  { timestamps: true }
);

module.exports = mongoose.model("TaskComment", taskCommentSchema);
