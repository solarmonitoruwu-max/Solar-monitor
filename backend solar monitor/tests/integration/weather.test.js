const request = require("supertest");

const mockGetDashboard = jest.fn();
const mockIngest = jest.fn();

jest.mock("../../src/modules/weather/weather.service", () => ({
  WeatherService: jest.fn().mockImplementation(() => ({
    getDashboard: mockGetDashboard,
    ingest: mockIngest,
  })),
}));
jest.mock("../../src/shared/audit", () => ({ auditEvent: jest.fn() }));
jest.mock("../../src/shared/middlewares/rbac", () => ({
  attachUser: (req, res, next) => {
    req.user = { id: "user-1", permissions: ["dashboard:read"] };
    next();
  },
  authorize: () => (req, res, next) => next(),
  userWithRole: {},
  invalidateRbacUser: jest.fn(),
  clearRbacCache: jest.fn(),
}));

const { app } = require("../../src/app");

describe("Meteorologia API", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockGetDashboard.mockResolvedValue({
      metrics: { temperatureC: null, humidityPct: null, irradianceWm2: null, windSpeedMs: null },
      health: { status: "empty", lastSync: null, totalDevices: 0, onlineDevices: 0 },
      chart: [],
    });
    mockIngest.mockResolvedValue({
      deviceId: "device-1",
      protocol: "HTTP_REST",
      storage: { rawReadingId: "1" },
    });
  });

  test("consulta el dashboard meteorologico", async () => {
    const response = await request(app).get("/api/weather/dashboard").query({ range: "24h", granularity: "hour" });
    expect(response.status).toBe(200);
    expect(mockGetDashboard).toHaveBeenCalledWith({ range: "24h", granularity: "hour" }, "user-1");
  });

  test("recibe lecturas por el endpoint del dispositivo", async () => {
    const response = await request(app)
      .post("/api/ingestion/devices/device-1/weather-readings")
      .set("x-device-key", "weather-key")
      .send({ temperatureC: 23.4, humidityPct: 58 });
    expect(response.status).toBe(202);
    expect(mockIngest).toHaveBeenCalledWith(expect.objectContaining({
      deviceId: "device-1",
      deviceKey: "weather-key",
    }));
  });
});
