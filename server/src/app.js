const express = require("express");
const cors = require("cors");
const authRoutes = require("./routes/auth");
const planRoutes = require("./routes/plans");
const dashboardRoutes = require("./routes/dashboard");
const { auth } = require("./middleware/auth");
const { errorHandler } = require("./middleware/errorHandler");

function createApp() {
  const app = express();
  app.use(
    cors({
      origin: process.env.CLIENT_ORIGIN || "http://localhost:5173",
      credentials: true,
    })
  );
  app.use(express.json({ limit: "1mb" }));

  app.get("/api/health", (_req, res) => {
    res.json({ ok: true, service: "planlock", disclaimer: "scope and evidence, not correctness" });
  });

  app.use("/api/auth", authRoutes);
  app.use("/api/plans", auth, planRoutes);
  app.use("/api/dashboard", auth, dashboardRoutes);

  app.use((_req, res) => {
    res.status(404).json({ message: "Route not found" });
  });
  app.use(errorHandler);
  return app;
}

module.exports = { createApp };
