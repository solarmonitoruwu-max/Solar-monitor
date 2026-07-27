const { asyncHandler } = require("../../shared/middlewares/asyncHandler");
const { auditEvent } = require("../../shared/audit");
const { mapHttpDeviceRequest } = require("../ingestion/protocol-adapters/http-device.adapter");

class WeatherController {
  constructor(service) {
    this.getDashboard = asyncHandler(async (req, res) => {
      res.json(await service.getDashboard(req.query, req.user.id));
    });
    this.ingest = asyncHandler(async (req, res) => {
      const result = await service.ingest(mapHttpDeviceRequest(req));
      await auditEvent({
        action: "INGEST",
        table: "LecturasMeteorologicas",
        recordId: result.storage.rawReadingId,
        ip: req.ip,
        detail: { deviceId: result.deviceId, protocol: result.protocol },
      });
      res.status(202).json(result);
    });
  }
}

module.exports = { WeatherController };
