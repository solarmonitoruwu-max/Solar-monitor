describe("configuracion de despliegue", () => {
  const originalNodeEnv = process.env.NODE_ENV;
  const originalHost = process.env.HOST;
  const originalTrustProxy = process.env.TRUST_PROXY;
  const originalJwtSecret = process.env.JWT_SECRET;
  const originalLegacyApiEnabled = process.env.LEGACY_API_ENABLED;
  const originalSimulationEnabled = process.env.SIMULATION_ENABLED;
  const originalDeviceRateLimitMax = process.env.DEVICE_INGESTION_RATE_LIMIT_MAX;
  const originalDatabaseUrl = process.env.DATABASE_URL;

  afterEach(() => {
    jest.resetModules();
    restoreEnvironmentVariable("NODE_ENV", originalNodeEnv);
    restoreEnvironmentVariable("HOST", originalHost);
    restoreEnvironmentVariable("TRUST_PROXY", originalTrustProxy);
    restoreEnvironmentVariable("JWT_SECRET", originalJwtSecret);
    restoreEnvironmentVariable("LEGACY_API_ENABLED", originalLegacyApiEnabled);
    restoreEnvironmentVariable("SIMULATION_ENABLED", originalSimulationEnabled);
    restoreEnvironmentVariable("DEVICE_INGESTION_RATE_LIMIT_MAX", originalDeviceRateLimitMax);
    restoreEnvironmentVariable("DATABASE_URL", originalDatabaseUrl);
  });

  test("limita Express al loopback y confia solo en el proxy local en produccion", () => {
    process.env.NODE_ENV = "production";
    process.env.DATABASE_URL = "postgresql://solar_monitor_app:ClaveSegura@127.0.0.1:5432/solar_monitor?schema=public";
    delete process.env.HOST;
    delete process.env.TRUST_PROXY;
    jest.resetModules();

    const { env } = require("../../src/config/env");
    const { createApp } = require("../../src/app");
    const app = createApp();

    expect(env.host).toBe("127.0.0.1");
    expect(env.trustProxy).toBe("loopback");
    expect(app.get("trust proxy")).toBe("loopback");
  });

  test("rechaza secretos JWT cortos en produccion", () => {
    process.env.NODE_ENV = "production";
    process.env.DATABASE_URL = "postgresql://solar_monitor_app:ClaveSegura@127.0.0.1:5432/solar_monitor?schema=public";
    process.env.JWT_SECRET = "demasiado-corto";
    process.env.LEGACY_API_ENABLED = "false";
    process.env.SIMULATION_ENABLED = "false";
    jest.resetModules();

    expect(() => require("../../src/config/env")).toThrow("JWT_SECRET debe tener al menos 32 caracteres");
  });

  test("rechaza publicar Express directamente en todas las interfaces", () => {
    process.env.NODE_ENV = "production";
    process.env.DATABASE_URL = "postgresql://solar_monitor_app:ClaveSegura@127.0.0.1:5432/solar_monitor?schema=public";
    process.env.HOST = "0.0.0.0";
    process.env.LEGACY_API_ENABLED = "false";
    process.env.SIMULATION_ENABLED = "false";
    jest.resetModules();

    expect(() => require("../../src/config/env")).toThrow("HOST no puede publicar Express directamente");
  });

  test("rechaza limites numericos invalidos", () => {
    process.env.NODE_ENV = "development";
    process.env.DEVICE_INGESTION_RATE_LIMIT_MAX = "sin-limite";
    jest.resetModules();

    expect(() => require("../../src/config/env")).toThrow("DEVICE_INGESTION_RATE_LIMIT_MAX invalido");
  });

  test("rechaza el superusuario postgres en produccion", () => {
    process.env.NODE_ENV = "production";
    process.env.DATABASE_URL = "postgresql://postgres:ClaveSegura@127.0.0.1:5432/solar_monitor?schema=public";
    process.env.LEGACY_API_ENABLED = "false";
    process.env.SIMULATION_ENABLED = "false";
    jest.resetModules();

    expect(() => require("../../src/config/env")).toThrow("no puede usar el superusuario postgres");
  });
});

function restoreEnvironmentVariable(name, value) {
  if (value === undefined) {
    delete process.env[name];
  } else {
    process.env[name] = value;
  }
}
