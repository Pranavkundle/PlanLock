const mongoose = require("mongoose");

const fileSchema = new mongoose.Schema(
  {
    path: { type: String, required: true, trim: true },
    reason: { type: String, default: "" },
    action: { type: String, enum: ["added", "modified", "deleted", "unchanged"], default: "modified" },
  },
  { _id: false }
);

const planSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    goal: { type: String, required: true, trim: true },
    risk: { type: String, enum: ["low", "medium", "high"], default: "medium" },
    repos: [{ type: String, trim: true }],
    plannedFiles: [fileSchema],
    actualFiles: [fileSchema],
    status: {
      type: String,
      enum: [
        "draft",
        "in_review",
        "changes_requested",
        "approved",
        "in_progress",
        "pending_verification",
        "verified",
        "rejected",
      ],
      default: "draft",
    },
    author: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    reviewer: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    reviewComment: { type: String, default: "" },
    drift: {
      status: {
        type: String,
        enum: ["unknown", "none", "detected", "acknowledged"],
        default: "unknown",
      },
      extraFiles: [{ type: String }],
      missingFiles: [{ type: String }],
      acknowledgedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
      acknowledgedAt: Date,
      acknowledgmentNote: { type: String, default: "" },
    },
    submittedAt: Date,
    approvedAt: Date,
    verifiedAt: Date,
  },
  { timestamps: true }
);

module.exports = mongoose.model("Plan", planSchema);
