const { Router } = require("express");
const { env } = require("../../config/env");
const { createFixedWindowRateLimit } = require("../../shared/middlewares/rateLimit");
const { WeatherRepository } = require("./weather.repository");
const { WeatherService } = require("./weather.service");
const { WeatherController } = require("./weather.controller");

const router = Router();
const controller = new WeatherController(new WeatherService(new WeatherRepository()));
const limiter = createFixedWindowRateLimit({
  windowMs: env.deviceIngestionRateLimitWindowMs,
  max: env.deviceIngestionRateLimitMax,
  keyGenerator: (req) => req.ip || req.socket?.remoteAddress || "unknown",
  message: "Demasiadas lecturas meteorologicas. Revisa el intervalo de envio.",
});

router.post("/devices/:deviceId/weather-readings", limiter, controller.ingest);

module.exports = { weatherIngestionRoutes: router };
