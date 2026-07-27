const { Router } = require("express");
const { authorize } = require("../../shared/middlewares/rbac");
const { WeatherRepository } = require("./weather.repository");
const { WeatherService } = require("./weather.service");
const { WeatherController } = require("./weather.controller");

const router = Router();
const controller = new WeatherController(new WeatherService(new WeatherRepository()));

router.get("/dashboard", authorize("dashboard:read"), controller.getDashboard);

module.exports = { weatherRoutes: router };
