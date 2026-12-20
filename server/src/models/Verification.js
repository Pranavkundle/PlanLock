const mongoose = require("mongoose");

const verificationSchema = new mongoose.Schema(
  {
    plan: { type: mongoose.Schema.Types.ObjectId, ref: "Plan", required: true, index: true },
    summary: { type: String, required: true, trim: true },
    outcomes: [
      {
        item: { type: String, required: true },
        result: { type: String, enum: ["pass", "fail", "skipped"], required: true },
      },
    ],
    aiUsage: [
      {
        tool: { type: String, default: "Code0" },
        task: String,
        independentlyVerified: { type: Boolean, default: false },
        notes: String,
      },
    ],
    submittedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Verification", verificationSchema);
