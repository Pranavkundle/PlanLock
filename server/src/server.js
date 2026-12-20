require("dotenv").config({ override: true });
const { createApp } = require("./app");
const { connectDb } = require("./config/db");

const port = process.env.PORT || 5000;

async function start() {
  if (!process.env.JWT_SECRET) {
    console.error("JWT_SECRET is required");
    process.exit(1);
  }
  await connectDb();
  const app = createApp();
  app.listen(port, () => {
    console.log(`PlanLock API on http://localhost:${port}`);
  });
}

start().catch((err) => {
  console.error("Failed to start", err);
  process.exit(1);
});
