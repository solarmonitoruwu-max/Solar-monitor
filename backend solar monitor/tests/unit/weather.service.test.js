const bcrypt = require("bcryptjs");
const { WeatherService } = require("../../src/modules/weather/weather.service");

function repositoryMock() {
  const key = "weather-key-test";
  return {
    key,
    findDevice: jest.fn().mockResolvedValue({
      id: "device-weather-1",
      activo: true,
      tipo: "ESP32",
      claveIngestaHash: bcrypt.hashSync(key, 10),
    }),
    findLatest: jest.fn().mockResolvedValue(null),
    saveReading: jest.fn().mockImplementation(async ({ reading }) => ({
      device: { tipo: "ESP32" },
      raw: { id: BigInt(7) },
      latest: {
        ...reading,
        fechaLectura: reading.timestamp,
      },
    })),
    getDashboardData: jest.fn().mockResolvedValue({
      latestRows: [],
      seriesRows: [],
    }),
  };
}

describe("WeatherService", () => {
  test("guarda una lectura meteorologica autenticada", async () => {
    const repository = repositoryMock();
    const service = new WeatherService(repository);
    const result = await service.ingest({
      deviceId: "device-weather-1",
      deviceKey: repository.key,
      protocol: "HTTP_REST",
      payload: {
        timestamp: "2026-07-17T14:00:00.000Z",
        temperatureC: 24.6,
        humidityPct: 61,
        irradianceWm2: 712,
        windSpeedMs: 2.4,
      },
    });

    expect(result.storage.rawReadingId).toBe("7");
    expect(result.reading).toEqual(expect.objectContaining({
      temperatureC: 24.6,
      humidityPct: 61,
      irradianceWm2: 712,
      windSpeedMs: 2.4,
    }));
    expect(repository.saveReading).toHaveBeenCalledTimes(1);
  });

  test("rechaza un payload sin mediciones", async () => {
    const repository = repositoryMock();
    const service = new WeatherService(repository);
    await expect(service.ingest({
      deviceId: "device-weather-1",
      deviceKey: repository.key,
      payload: { timestamp: "2026-07-17T14:00:00.000Z" },
    })).rejects.toMatchObject({ statusCode: 400 });
  });

  test("filtra el dashboard por usuario, rango y granularidad", async () => {
    const repository = repositoryMock();
    const service = new WeatherService(repository);
    const result = await service.getDashboard({ range: "7d", granularity: "day" }, "user-1");

    expect(result.health.status).toBe("empty");
    expect(result.chart).toEqual([]);
    expect(repository.getDashboardData).toHaveBeenCalledWith(expect.objectContaining({
      userId: "user-1",
      range: "7d",
      granularity: "day",
    }));
  });
});
