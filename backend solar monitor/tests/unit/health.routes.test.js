const express = require("express");
const request = require("supertest");
const { buildHealthRoutes } = require("../../src/modules/health/health.routes");

function createApp(client, timeoutMs = 100) {
  const app = express();
  app.use("/api", buildHealthRoutes(client, timeoutMs));
  return app;
}

describe("health routes", () => {
  test("health confirma que el proceso HTTP esta vivo", async () => {
    const app = createApp({ $queryRaw: jest.fn() });
    const response = await request(app).get("/api/health");

    expect(response.status).toBe(200);
    expect(response.body.status).toBe("ok");
  });

  test("ready devuelve 200 cuando PostgreSQL responde", async () => {
    const client = { $queryRaw: jest.fn().mockResolvedValue([{ value: 1 }]) };
    const response = await request(createApp(client)).get("/api/ready");

    expect(response.status).toBe(200);
    expect(response.body).toEqual(expect.objectContaining({
      status: "ready",
      checks: { database: "up" },
    }));
    expect(client.$queryRaw).toHaveBeenCalledTimes(1);
  });

  test("ready devuelve 503 sin filtrar detalles cuando PostgreSQL falla", async () => {
    const client = { $queryRaw: jest.fn().mockRejectedValue(new Error("secret connection detail")) };
    const response = await request(createApp(client)).get("/api/ready");

    expect(response.status).toBe(503);
    expect(response.body).toEqual({
      status: "unavailable",
      service: "solar-monitor-backend",
      checks: { database: "down" },
    });
    expect(JSON.stringify(response.body)).not.toContain("secret connection detail");
  });

  test("ready aplica un tiempo maximo de espera", async () => {
    const client = { $queryRaw: jest.fn(() => new Promise(() => {})) };
    const response = await request(createApp(client, 5)).get("/api/ready");

    expect(response.status).toBe(503);
    expect(response.body.checks.database).toBe("down");
  });
});
