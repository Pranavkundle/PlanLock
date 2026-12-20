const mongoose = require("mongoose");

const auditEventSchema = new mongoose.Schema(
  {
    plan: { type: mongoose.Schema.Types.ObjectId, ref: "Plan", required: true, index: true },
    actor: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    action: { type: String, required: true },
    metadata: { type: mongoose.Schema.Types.Mixed, default: {} },
  },
  { timestamps: true }
);

auditEventSchema.statics.record = async function record(planId, actorId, action, metadata = {}) {
  return this.create({ plan: planId, actor: actorId, action, metadata });
};

module.exports = mongoose.model("AuditEvent", auditEventSchema);
