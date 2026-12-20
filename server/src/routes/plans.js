const express = require("express");
const plan = require("../controllers/planController");
const task = require("../controllers/taskController");

const router = express.Router();

router.get("/", plan.listPlans);
router.post("/", plan.createPlan);
router.get("/:id", plan.getPlan);
router.patch("/:id", plan.updatePlan);
router.post("/:id/submit", plan.submitPlan);
router.post("/:id/review", plan.reviewPlan);
router.post("/:id/start", plan.startPlan);
router.put("/:id/actual-files", plan.setActualFiles);
router.post("/:id/drift/acknowledge", plan.acknowledgeDrift);
router.post("/:id/verifications", plan.addVerification);
router.post("/:id/verify", plan.verifyPlan);
router.get("/:id/receipt", plan.getReceipt);

router.get("/:id/tasks", task.listTasks);
router.post("/:id/tasks", task.addTask);
router.patch("/:id/tasks/:taskId", task.updateTask);

module.exports = router;
