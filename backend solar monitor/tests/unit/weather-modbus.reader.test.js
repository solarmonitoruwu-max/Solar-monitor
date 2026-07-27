const { WeatherModbusReader, STATES } = require("../../src/modules/weather/weather-modbus.reader");

function config(overrides = {}) {
  return {
    enabled: true,
    host: "192.168.18.3",
    port: 502,
    unitId: 1,
    startAddress: 0,
    quantity: 4,
    pollIntervalMs: 5000,
    saveIntervalMs: 30000,
    timeoutMs: 3000,
    accountEmail: "monitoreometeorologico@gmail.com",
    deviceName: "Estación meteorológica PLC",
    ...overrides,
  };
}

function loggerMock() {
  return { info: jest.fn(), warn: jest.fn(), error: jest.fn() };
}

function clientMock({ connectReject, readReject, data = [2, 800, 24, 55] } = {}) {
  return {
    isOpen: true,
    setID: jest.fn(),
    setTimeout: jest.fn(),
    connectTCP: jest.fn().mockImplementation(() => connectReject ? Promise.reject(connectReject) : Promise.resolve()),
    readHoldingRegisters: jest.fn().mockImplementation(() => readReject ? Promise.reject(readReject) : Promise.resolve({ data })),
    close: jest.fn(),
  };
}

describe("WeatherModbusReader", () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  test("desactiva el lector si la cuenta no existe", async () => {
    const log = loggerMock();
    const reader = new WeatherModbusReader({
      config: config(),
      repository: { findUserByEmail: jest.fn().mockResolvedValue(null) },
      service: {},
      clientFactory: jest.fn(),
      log,
    });

    await reader.start();

    expect(reader.getStatus().state).toBe(STATES.DISCONNECTED);
    expect(log.error).toHaveBeenCalledWith("weather_modbus_account_missing", expect.any(Object));
  });

  test("crea o reutiliza un solo dispositivo al iniciar", async () => {
    const repository = {
      findUserByEmail: jest.fn().mockResolvedValue({ id: "user-weather" }),
      findOrCreateModbusWeatherDevice: jest.fn().mockResolvedValue({ id: "device-weather" }),
    };
    const client = clientMock();
    const reader = new WeatherModbusReader({
      config: config(),
      repository,
      service: { saveWeatherReading: jest.fn() },
      clientFactory: () => client,
      log: loggerMock(),
    });

    await reader.start();

    expect(repository.findUserByEmail).toHaveBeenCalledWith("monitoreometeorologico@gmail.com");
    expect(repository.findOrCreateModbusWeatherDevice).toHaveBeenCalledTimes(1);
    expect(reader.getStatus().deviceId).toBe("device-weather");
    await reader.stop();
  });

  test("lee y guarda promedio sin ciclos superpuestos", async () => {
    const service = { saveWeatherReading: jest.fn().mockResolvedValue({}) };
    const client = clientMock({ data: [2, 800, 24, 55] });
    const reader = new WeatherModbusReader({
      config: config(),
      repository: {
        findUserByEmail: jest.fn().mockResolvedValue({ id: "user-weather" }),
        findOrCreateModbusWeatherDevice: jest.fn().mockResolvedValue({ id: "device-weather" }),
      },
      service,
      clientFactory: () => client,
      log: loggerMock(),
    });

    await reader.start();
    await jest.runOnlyPendingTimersAsync();
    await reader.flushSamples();

    expect(client.readHoldingRegisters).toHaveBeenCalledWith(0, 4);
    expect(service.saveWeatherReading).toHaveBeenCalledWith("device-weather", expect.objectContaining({
      temperatureC: 24,
      humidityPct: 55,
      irradianceWm2: 800,
      windSpeedMs: 2,
    }), "MODBUS_TCP");
    await reader.stop();
  });

  test("reconecta cuando el PLC esta desconectado", async () => {
    const firstClient = clientMock({ connectReject: new Error("offline") });
    const secondClient = clientMock();
    const clientFactory = jest.fn()
      .mockReturnValueOnce(firstClient)
      .mockReturnValueOnce(secondClient);
    const reader = new WeatherModbusReader({
      config: config(),
      repository: {
        findUserByEmail: jest.fn().mockResolvedValue({ id: "user-weather" }),
        findOrCreateModbusWeatherDevice: jest.fn().mockResolvedValue({ id: "device-weather" }),
      },
      service: { saveWeatherReading: jest.fn() },
      clientFactory,
      log: loggerMock(),
    });

    await reader.start();
    expect(reader.getStatus().state).toBe(STATES.RECONNECTING);
    await jest.advanceTimersByTimeAsync(1000);

    expect(clientFactory).toHaveBeenCalledTimes(2);
    expect(reader.getStatus().state).toBe(STATES.CONNECTED);
    await reader.stop();
  });
});
