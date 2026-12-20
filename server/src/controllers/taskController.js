const Task = require("../models/Task");
const Plan = require("../models/Plan");
const AuditEvent = require("../models/AuditEvent");
const { asyncHandler } = require("../utils/asyncHandler");
const { HttpError } = require("../utils/httpError");
const { isEditable } = require("../services/workflow");

async function getOwnedPlan(id, user) {
  const plan = await Plan.findById(id);
  if (!plan) throw new HttpError(404, "Plan not found");
  if (plan.author.toString() !== user._id.toString()) {
    throw new HttpError(403, "Only the author can manage tasks");
  }
  return plan;
}

const addTask = asyncHandler(async (req, res) => {
  const plan = await getOwnedPlan(req.params.id, req.user);
  if (!isEditable(plan.status) && plan.status !== "in_progress" && plan.status !== "approved") {
    throw new HttpError(409, "Tasks cannot be added in the current status");
  }
  const title = (req.body.title || "").trim();
  if (!title) throw new HttpError(400, "Task title is required");
  const count = await Task.countDocuments({ plan: plan._id });
  const task = await Task.create({ plan: plan._id, title, order: count });
  await AuditEvent.record(plan._id, req.user._id, "TASK_ADDED", { title });
  res.status(201).json({ task });
});

const listTasks = asyncHandler(async (req, res) => {
  const plan = await Plan.findById(req.params.id);
  if (!plan) throw new HttpError(404, "Plan not found");
  const tasks = await Task.find({ plan: plan._id }).sort({ order: 1, createdAt: 1 });
  res.json({ tasks });
});

const updateTask = asyncHandler(async (req, res) => {
  const plan = await getOwnedPlan(req.params.id, req.user);
  const task = await Task.findOne({ _id: req.params.taskId, plan: plan._id });
  if (!task) throw new HttpError(404, "Task not found");
  if (typeof req.body.done === "boolean") task.done = req.body.done;
  if (req.body.title) task.title = req.body.title.trim();
  await task.save();
  res.json({ task });
});

module.exports = { addTask, listTasks, updateTask };
