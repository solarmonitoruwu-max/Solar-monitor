const { buildDeviceEndpoints, mapDevice } = require("../../src/modules/devices/device.mapper");

function deviceFixture(overrides = {}) {
  return {
    id: "device-1",
    nombre: "ESP32 prueba",
    tipo: "ESP32",
    modelo: "ESP32 DevKit",
    fuenteDatos: "BIDIRECTIONAL",
    intervaloMuestreoSegundos: 5,
    ultimoContacto: null,
    ultimaLecturas: [],
    activo: true,
    ...overrides,
  };
}

describe("device mapper", () => {
  test("construye endpoints completos con la URL publica del backend", () => {
    const endpoints = buildDeviceEndpoints("device-1", "https://solar.trycloudflare.com");

    expect(endpoints).toEqual({
      solar: "https://solar.trycloudflare.com/api/ingestion/devices/device-1/readings",
      weather: "https://solar.trycloudflare.com/api/ingestion/devices/device-1/weather-readings",
    });
  });

  test("entrega backendUrl y endpoints al frontend", () => {
    const result = mapDevice(deviceFixture(), { publicApiUrl: "https://solar.trycloudflare.com" });

    expect(result.backendUrl).toBe("https://solar.trycloudflare.com");
    expect(result.endpoints.solar).toBe("https://solar.trycloudflare.com/api/ingestion/devices/device-1/readings");
    expect(result.endpoints.weather).toBe("https://solar.trycloudflare.com/api/ingestion/devices/device-1/weather-readings");
  });
});
