const { AppError } = require("../../src/shared/errors");
const { createFixedWindowRateLimit } = require("../../src/shared/middlewares/rateLimit");

function createResponse() {
  return {
    headers: {},
    set(name, value) {
      this.headers[name] = value;
      return this;
    },
  };
}

describe("createFixedWindowRateLimit", () => {
  test("limita por IP aunque cambie el identificador solicitado", () => {
    let currentTime = 1_000;
    const middleware = createFixedWindowRateLimit({
      windowMs: 60_000,
      max: 2,
      keyGenerator: (req) => req.ip,
      now: () => currentTime,
    });
    const next = jest.fn();

    middleware({ ip: "127.0.0.1", params: { deviceId: "device-1" } }, createResponse(), next);
    middleware({ ip: "127.0.0.1", params: { deviceId: "device-2" } }, createResponse(), next);
    const blockedResponse = createResponse();
    middleware({ ip: "127.0.0.1", params: { deviceId: "device-3" } }, blockedResponse, next);

    expect(next).toHaveBeenCalledTimes(3);
    expect(next.mock.calls[2][0]).toEqual(expect.any(AppError));
    expect(next.mock.calls[2][0].statusCode).toBe(429);
    expect(blockedResponse.headers["Retry-After"]).toBe("60");
    expect(middleware.getBucketCount()).toBe(1);

    currentTime += 60_001;
    middleware({ ip: "127.0.0.1" }, createResponse(), next);
    expect(next.mock.calls[3][0]).toBeUndefined();
  });

  test("elimina claves expiradas antes de admitir nuevas direcciones", () => {
    let currentTime = 1_000;
    const middleware = createFixedWindowRateLimit({
      windowMs: 60_000,
      max: 2,
      maxKeys: 2,
      keyGenerator: (req) => req.ip,
      now: () => currentTime,
    });

    middleware({ ip: "10.0.0.1" }, createResponse(), jest.fn());
    middleware({ ip: "10.0.0.2" }, createResponse(), jest.fn());
    expect(middleware.getBucketCount()).toBe(2);

    currentTime += 60_001;
    middleware({ ip: "10.0.0.3" }, createResponse(), jest.fn());
    expect(middleware.getBucketCount()).toBe(1);
  });

  test("rechaza claves nuevas si alcanza el limite de memoria", () => {
    const middleware = createFixedWindowRateLimit({
      windowMs: 60_000,
      max: 2,
      maxKeys: 1,
      keyGenerator: (req) => req.ip,
      now: () => 1_000,
    });

    middleware({ ip: "10.0.0.1" }, createResponse(), jest.fn());
    const next = jest.fn();
    middleware({ ip: "10.0.0.2" }, createResponse(), next);

    expect(next.mock.calls[0][0]).toEqual(expect.any(AppError));
    expect(next.mock.calls[0][0].statusCode).toBe(429);
    expect(middleware.getBucketCount()).toBe(1);
  });
});
