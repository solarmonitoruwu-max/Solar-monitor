const { AppError } = require("../../src/shared/errors");
const { averageWeatherReadings, mapWeatherRegisters, signedInt16 } = require("../../src/modules/weather/modbus-registers");

describe("Modbus meteorologico - registros", () => {
  test("mapea los cuatro registros del LOGO", () => {
    expect(mapWeatherRegisters([3, 850, 24, 55], new Date("2026-07-27T00:00:00Z"))).toEqual({
      windSpeedMs: 3,
      irradianceWm2: 850,
      temperatureC: 24,
      humidityPct: 55,
      timestamp: new Date("2026-07-27T00:00:00Z"),
    });
  });

  test("convierte temperatura signed int16", () => {
    expect(signedInt16(65535)).toBe(-1);
    expect(mapWeatherRegisters([1, 100, 65531, 50]).temperatureC).toBe(-5);
  });

  test("calcula promedios", () => {
    const result = averageWeatherReadings([
      { temperatureC: 20, humidityPct: 50, irradianceWm2: 800, windSpeedMs: 2 },
      { temperatureC: 22, humidityPct: 60, irradianceWm2: 1000, windSpeedMs: 4 },
    ], new Date("2026-07-27T00:00:30Z"));
    expect(result).toEqual(expect.objectContaining({
      temperatureC: 21,
      humidityPct: 55,
      irradianceWm2: 900,
      windSpeedMs: 3,
    }));
  });

  test("rechaza lecturas incompletas", () => {
    expect(() => mapWeatherRegisters([1, 2, 3])).toThrow(AppError);
  });

  test("rechaza valores fuera de rango", () => {
    expect(() => mapWeatherRegisters([101, 800, 24, 55])).toThrow(AppError);
    expect(() => mapWeatherRegisters([3, 2500, 24, 55])).toThrow(AppError);
    expect(() => mapWeatherRegisters([3, 800, 100, 55])).toThrow(AppError);
    expect(() => mapWeatherRegisters([3, 800, 24, 120])).toThrow(AppError);
  });
});
