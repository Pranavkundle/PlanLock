require("dotenv").config({ override: true });
const { connectDb } = require("./config/db");
const User = require("./models/User");
const Plan = require("./models/Plan");
const Task = require("./models/Task");
const AuditEvent = require("./models/AuditEvent");

async function seed() {
  await connectDb();

  await Promise.all([User.deleteMany({}), Plan.deleteMany({}), Task.deleteMany({}), AuditEvent.deleteMany({})]);

  const engineer = await User.create({
    name: "Asha Engineer",
    email: "engineer@planlock.dev",
    passwordHash: await User.hashPassword("password123"),
    role: "engineer",
  });
  const reviewer = await User.create({
    name: "Rohan Reviewer",
    email: "reviewer@planlock.dev",
    passwordHash: await User.hashPassword("password123"),
    role: "reviewer",
  });

  const plan = await Plan.create({
    title: "Tighten JWT expiry handling",
    goal: "Reject expired tokens with a consistent 401 body and document the client retry path.",
    risk: "medium",
    repos: ["planlock/server", "planlock/client"],
    plannedFiles: [
      { path: "server/src/middleware/auth.js", reason: "Verify expiry branch" },
      { path: "client/src/api.js", reason: "Surface 401 to login" },
    ],
    author: engineer._id,
    status: "draft",
    drift: { status: "unknown", extraFiles: [], missingFiles: [] },
  });

  await Task.create([
    { plan: plan._id, title: "Cover expired token in API tests", order: 0 },
    { plan: plan._id, title: "Redirect the client to /login on 401", order: 1 },
  ]);
  await AuditEvent.record(plan._id, engineer._id, "PLAN_CREATED", { seeded: true });

  console.log("Seeded users:");
  console.log("  engineer@planlock.dev / password123");
  console.log("  reviewer@planlock.dev / password123");
  process.exit(0);
}

seed().catch((err) => {
  console.error(err);
  process.exit(1);
});
