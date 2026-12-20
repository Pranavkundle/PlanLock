const Plan = require("../models/Plan");
const Task = require("../models/Task");
const Verification = require("../models/Verification");
const AuditEvent = require("../models/AuditEvent");
const { asyncHandler } = require("../utils/asyncHandler");
const { HttpError } = require("../utils/httpError");
const { assertTransition, isEditable } = require("../services/workflow");
const { computeScopeDrift, normalizePath } = require("../services/scopeDrift");

function idsEqual(a, b) {
  return a && b && a.toString() === b.toString();
}

function cleanFiles(files = [], withAction = false) {
  if (!Array.isArray(files)) return [];
  const seen = new Set();
  const out = [];
  for (const f of files) {
    const path = normalizePath(typeof f === "string" ? f : f.path);
    if (!path) continue;
    const key = path.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    const item = { path, reason: (f && f.reason) || "" };
    if (withAction) {
      const action = f && f.action;
      item.action = ["added", "modified", "deleted"].includes(action) ? action : "modified";
    }
    out.push(item);
  }
  return out;
}

async function loadPlanOr404(id) {
  const plan = await Plan.findById(id).populate("author", "name email role").populate("reviewer", "name email role");
  if (!plan) throw new HttpError(404, "Plan not found");
  return plan;
}

function applyDrift(plan, computed) {
  const keepAck = plan.drift.status === "acknowledged" && computed.status === "detected";
  const extraUnchanged =
    keepAck &&
    JSON.stringify([...(plan.drift.extraFiles || [])].sort()) === JSON.stringify([...computed.extraFiles].sort());

  if (computed.status === "unknown") {
    plan.drift.status = "unknown";
    plan.drift.extraFiles = [];
    plan.drift.missingFiles = computed.missingFiles;
  } else if (computed.status === "none") {
    plan.drift.status = "none";
    plan.drift.extraFiles = [];
    plan.drift.missingFiles = computed.missingFiles;
    plan.drift.acknowledgmentNote = "";
    plan.drift.acknowledgedBy = undefined;
    plan.drift.acknowledgedAt = undefined;
  } else if (extraUnchanged) {
    plan.drift.extraFiles = computed.extraFiles;
    plan.drift.missingFiles = computed.missingFiles;
  } else {
    plan.drift.status = "detected";
    plan.drift.extraFiles = computed.extraFiles;
    plan.drift.missingFiles = computed.missingFiles;
    plan.drift.acknowledgmentNote = "";
    plan.drift.acknowledgedBy = undefined;
    plan.drift.acknowledgedAt = undefined;
  }
}

const listPlans = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.status) filter.status = req.query.status;
  if (req.query.mine === "1") filter.author = req.user._id;
  if (req.query.queue === "review") filter.status = "in_review";

  const plans = await Plan.find(filter)
    .populate("author", "name email role")
    .populate("reviewer", "name email role")
    .sort({ updatedAt: -1 });
  res.json({ plans });
});

const createPlan = asyncHandler(async (req, res) => {
  const { title, goal, risk, repos, plannedFiles, tasks } = req.body;
  if (!title || !goal) throw new HttpError(400, "Title and goal are required");

  const files = cleanFiles(plannedFiles);
  const plan = await Plan.create({
    title: title.trim(),
    goal: goal.trim(),
    risk: ["low", "medium", "high"].includes(risk) ? risk : "medium",
    repos: Array.isArray(repos) ? repos.map((r) => String(r).trim()).filter(Boolean) : [],
    plannedFiles: files,
    author: req.user._id,
    drift: { status: "unknown", extraFiles: [], missingFiles: files.map((f) => f.path) },
  });

  if (Array.isArray(tasks)) {
    const docs = tasks
      .map((t, i) => ({
        plan: plan._id,
        title: typeof t === "string" ? t : t.title,
        order: i,
      }))
      .filter((t) => t.title && t.title.trim());
    if (docs.length) await Task.insertMany(docs);
  }

  await AuditEvent.record(plan._id, req.user._id, "PLAN_CREATED", { title: plan.title });
  const created = await loadPlanOr404(plan._id);
  res.status(201).json({ plan: created });
});

const getPlan = asyncHandler(async (req, res) => {
  const plan = await loadPlanOr404(req.params.id);
  const [tasks, verifications, audit] = await Promise.all([
    Task.find({ plan: plan._id }).sort({ order: 1, createdAt: 1 }),
    Verification.find({ plan: plan._id }).populate("submittedBy", "name email").sort({ createdAt: -1 }),
    AuditEvent.find({ plan: plan._id }).populate("actor", "name email").sort({ createdAt: 1 }),
  ]);
  res.json({ plan, tasks, verifications, audit });
});

const updatePlan = asyncHandler(async (req, res) => {
  const plan = await loadPlanOr404(req.params.id);
  if (!idsEqual(plan.author._id, req.user._id)) {
    throw new HttpError(403, "Only the author can edit this plan");
  }
  if (!isEditable(plan.status)) {
    throw new HttpError(409, "Plan can only be edited in draft or changes_requested");
  }

  const { title, goal, risk, repos, plannedFiles } = req.body;
  if (title) plan.title = title.trim();
  if (goal) plan.goal = goal.trim();
  if (risk && ["low", "medium", "high"].includes(risk)) plan.risk = risk;
  if (Array.isArray(repos)) plan.repos = repos.map((r) => String(r).trim()).filter(Boolean);
  if (Array.isArray(plannedFiles)) {
    plan.plannedFiles = cleanFiles(plannedFiles);
    const computed = computeScopeDrift(plan.plannedFiles, plan.actualFiles);
    applyDrift(plan, computed);
  }
  await plan.save();
  await AuditEvent.record(plan._id, req.user._id, "PLAN_UPDATED", {});
  res.json({ plan: await loadPlanOr404(plan._id) });
});

const submitPlan = asyncHandler(async (req, res) => {
  const plan = await loadPlanOr404(req.params.id);
  if (!idsEqual(plan.author._id, req.user._id)) throw new HttpError(403, "Only the author can submit");
  if (!plan.plannedFiles.length) throw new HttpError(400, "Add at least one planned file before submitting");
  assertTransition(plan.status, "in_review");
  plan.status = "in_review";
  plan.submittedAt = new Date();
  await plan.save();
  await AuditEvent.record(plan._id, req.user._id, "SUBMITTED_FOR_REVIEW", {});
  res.json({ plan: await loadPlanOr404(plan._id) });
});

const reviewPlan = asyncHandler(async (req, res) => {
  const plan = await loadPlanOr404(req.params.id);
  if (req.user.role !== "reviewer") throw new HttpError(403, "Only reviewers can approve or reject plans");
  if (idsEqual(plan.author._id, req.user._id)) {
    throw new HttpError(403, "You cannot review your own plan");
  }

  const { decision, comment } = req.body;
  const map = {
    approve: "approved",
    changes_requested: "changes_requested",
    reject: "rejected",
  };
  const next = map[decision];
  if (!next) throw new HttpError(400, "decision must be approve, changes_requested, or reject");
  if (decision !== "approve" && (!comment || comment.trim().length < 10)) {
    throw new HttpError(400, "A comment of at least 10 characters is required");
  }
  assertTransition(plan.status, next);

  plan.status = next;
  plan.reviewer = req.user._id;
  plan.reviewComment = (comment || "").trim();
  if (next === "approved") plan.approvedAt = new Date();
  await plan.save();
  await AuditEvent.record(plan._id, req.user._id, `REVIEW_${decision.toUpperCase()}`, {
    comment: plan.reviewComment,
  });
  res.json({ plan: await loadPlanOr404(plan._id) });
});

const startPlan = asyncHandler(async (req, res) => {
  const plan = await loadPlanOr404(req.params.id);
  if (!idsEqual(plan.author._id, req.user._id)) throw new HttpError(403, "Only the author can start implementation");
  assertTransition(plan.status, "in_progress");
  plan.status = "in_progress";
  await plan.save();
  await AuditEvent.record(plan._id, req.user._id, "IMPLEMENTATION_STARTED", {});
  res.json({ plan: await loadPlanOr404(plan._id) });
});

const setActualFiles = asyncHandler(async (req, res) => {
  const plan = await loadPlanOr404(req.params.id);
  if (!idsEqual(plan.author._id, req.user._id)) throw new HttpError(403, "Only the author can report actual files");
  if (!["in_progress", "pending_verification"].includes(plan.status)) {
    throw new HttpError(409, "Actual files can be reported after implementation starts");
  }
  const files = cleanFiles(req.body.files, true);
  if (!files.length) throw new HttpError(400, "Provide at least one actual file");

  plan.actualFiles = files;
  const computed = computeScopeDrift(plan.plannedFiles, plan.actualFiles);
  applyDrift(plan, computed);
  await plan.save();
  await AuditEvent.record(plan._id, req.user._id, "ACTUAL_FILES_UPDATED", {
    drift: plan.drift.status,
    extraFiles: plan.drift.extraFiles,
  });
  res.json({ plan: await loadPlanOr404(plan._id), drift: plan.drift });
});

const acknowledgeDrift = asyncHandler(async (req, res) => {
  const plan = await loadPlanOr404(req.params.id);
  const isAuthor = idsEqual(plan.author._id, req.user._id);
  const isReviewer = req.user.role === "reviewer";
  if (!isAuthor && !isReviewer) throw new HttpError(403, "Not allowed to acknowledge drift");
  if (plan.drift.status !== "detected") {
    throw new HttpError(409, "There is no unacknowledged drift on this plan");
  }
  const note = (req.body.note || "").trim();
  if (note.length < 20) throw new HttpError(400, "Acknowledgment note must be at least 20 characters");

  plan.drift.status = "acknowledged";
  plan.drift.acknowledgmentNote = note;
  plan.drift.acknowledgedBy = req.user._id;
  plan.drift.acknowledgedAt = new Date();
  await plan.save();
  await AuditEvent.record(plan._id, req.user._id, "DRIFT_ACKNOWLEDGED", {
    extraFiles: plan.drift.extraFiles,
    note,
  });
  res.json({ plan: await loadPlanOr404(plan._id) });
});

const addVerification = asyncHandler(async (req, res) => {
  const plan = await loadPlanOr404(req.params.id);
  if (!idsEqual(plan.author._id, req.user._id)) {
    throw new HttpError(403, "Only the author can submit verification evidence");
  }
  if (!["in_progress", "pending_verification"].includes(plan.status)) {
    throw new HttpError(409, "Verification is only accepted during implementation");
  }
  if (!plan.actualFiles.length) {
    throw new HttpError(400, "Report actual files before submitting verification");
  }

  const { summary, outcomes, aiUsage } = req.body;
  if (!summary || summary.trim().length < 20) {
    throw new HttpError(400, "Verification summary must be at least 20 characters");
  }
  if (!Array.isArray(outcomes) || outcomes.length < 1) {
    throw new HttpError(400, "Add at least one test outcome");
  }
  const cleanedOutcomes = outcomes.filter((o) => o && o.item && ["pass", "fail", "skipped"].includes(o.result));
  if (!cleanedOutcomes.length) throw new HttpError(400, "Each outcome needs an item and a result");

  const verification = await Verification.create({
    plan: plan._id,
    summary: summary.trim(),
    outcomes: cleanedOutcomes,
    aiUsage: Array.isArray(aiUsage) ? aiUsage : [],
    submittedBy: req.user._id,
  });

  if (plan.status === "in_progress") {
    assertTransition(plan.status, "pending_verification");
    plan.status = "pending_verification";
    await plan.save();
  }

  await AuditEvent.record(plan._id, req.user._id, "VERIFICATION_SUBMITTED", { verificationId: verification._id });
  res.status(201).json({ verification, plan: await loadPlanOr404(plan._id) });
});

const verifyPlan = asyncHandler(async (req, res) => {
  const plan = await loadPlanOr404(req.params.id);
  if (req.user.role !== "reviewer") throw new HttpError(403, "Only reviewers can mark a plan verified");
  if (idsEqual(plan.author._id, req.user._id)) {
    throw new HttpError(403, "You cannot verify your own plan");
  }
  assertTransition(plan.status, "verified");

  const evidence = await Verification.findOne({ plan: plan._id });
  if (!evidence) throw new HttpError(409, "Verification evidence is required before verifying");
  if (plan.drift.status === "detected") {
    throw new HttpError(409, "Acknowledge scope drift before verifying this plan");
  }
  if (!["none", "acknowledged"].includes(plan.drift.status)) {
    throw new HttpError(409, "Report actual files and resolve scope before verifying");
  }

  plan.status = "verified";
  plan.verifiedAt = new Date();
  if (!plan.reviewer) plan.reviewer = req.user._id;
  await plan.save();
  await AuditEvent.record(plan._id, req.user._id, "PLAN_VERIFIED", {
    disclaimer: "Records scope and evidence only; does not certify correctness.",
  });
  res.json({ plan: await loadPlanOr404(plan._id) });
});

const getReceipt = asyncHandler(async (req, res) => {
  const plan = await loadPlanOr404(req.params.id);
  const [tasks, verifications, audit] = await Promise.all([
    Task.find({ plan: plan._id }).sort({ order: 1 }),
    Verification.find({ plan: plan._id }).populate("submittedBy", "name email").sort({ createdAt: -1 }),
    AuditEvent.find({ plan: plan._id }).populate("actor", "name email").sort({ createdAt: 1 }),
  ]);

  res.json({
    receipt: {
      planId: plan._id,
      title: plan.title,
      goal: plan.goal,
      risk: plan.risk,
      repos: plan.repos,
      status: plan.status,
      author: plan.author,
      reviewer: plan.reviewer,
      submittedAt: plan.submittedAt,
      approvedAt: plan.approvedAt,
      verifiedAt: plan.verifiedAt,
      plannedFiles: plan.plannedFiles,
      actualFiles: plan.actualFiles,
      drift: plan.drift,
      tasks,
      verification: verifications[0] || null,
      audit,
      generatedAt: new Date(),
      disclaimer:
        "This receipt records whether the implementation stayed within approved file scope and whether verification evidence was recorded. It does not certify that the code is correct or secure.",
    },
  });
});

module.exports = {
  listPlans,
  createPlan,
  getPlan,
  updatePlan,
  submitPlan,
  reviewPlan,
  startPlan,
  setActualFiles,
  acknowledgeDrift,
  addVerification,
  verifyPlan,
  getReceipt,
};
