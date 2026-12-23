const mongoose = require("mongoose");

const teamSchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, "Team name is required"], trim: true, maxlength: 100 },
    description: { type: String, default: "", maxlength: 600 },
    owner: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    // Stored explicitly in MongoDB (no random in-memory default that would never get saved)
    inviteCode: {
      type: String,
      unique: true,
      sparse: true,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Team", teamSchema);
