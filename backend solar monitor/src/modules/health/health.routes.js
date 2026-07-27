const { Router } = require("express");
const { prisma } = require("../../config/prisma");
const { env } = require("../../config/env");
const { logger } = require("../../shared/logger");

function withTimeout(promise, timeoutMs) {
  let timeout;
  const timedOut = new Promise((resolve, reject) => {
    timeout = setTimeout(() => reject(new Error("Database readiness check timed out")), timeoutMs);
  });

  return Promise.race([promise, timedOut]).finally(() => clearTimeout(timeout));
}

function buildHealthRoutes(client = prisma, timeoutMs = env.readinessTimeoutMs) {
  const router = Router();

  router.get("/health", (req, res) => {
    res.json({ status: "ok", service: "solar-monitor-backend" });
  });

  router.get("/ready", async (req, res) => {
    const startedAt = Date.now();
    try {
      await withTimeout(client.$queryRaw`SELECT 1`, timeoutMs);
      return res.json({
        status: "ready",
        service: "solar-monitor-backend",
        checks: { database: "up" },
        responseTimeMs: Date.now() - startedAt,
      });
    } catch (error) {
      logger.warn("Database readiness check failed", {
        errorMessage: error.message,
      });
      return res.status(503).json({
        status: "unavailable",
        service: "solar-monitor-backend",
        checks: { database: "down" },
      });
    }
  });

  return router;
}

module.exports = { buildHealthRoutes, withTimeout };
