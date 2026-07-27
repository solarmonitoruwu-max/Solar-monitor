const ModbusRTU = require("modbus-serial");
const { env } = require("../../config/env");
const { logger } = require("../../shared/logger");
const { WeatherRepository } = require("./weather.repository");
const { WeatherService } = require("./weather.service");
const { averageWeatherReadings, mapWeatherRegisters } = require("./modbus-registers");

const STATES = {
  CONNECTED: "conectado",
  DISCONNECTED: "desconectado",
  RECONNECTING: "reconectando",
};

class WeatherModbusReader {
  constructor({
    config = env.weatherModbus,
    repository = new WeatherRepository(),
    service = new WeatherService(repository),
    clientFactory = () => new ModbusRTU(),
    log = logger,
  } = {}) {
    this.config = config;
    this.repository = repository;
    this.service = service;
    this.clientFactory = clientFactory;
    this.log = log;
    this.client = null;
    this.deviceId = null;
    this.userId = null;
    this.state = STATES.DISCONNECTED;
    this.lastValidReading = null;
    this.samples = [];
    this.pollTimer = null;
    this.saveTimer = null;
    this.reconnectTimer = null;
    this.stopped = true;
    this.polling = false;
    this.reconnectDelayMs = 1000;
    this.lastConnectionLogAt = 0;
  }

  getStatus() {
    return {
      state: this.state,
      userId: this.userId,
      deviceId: this.deviceId,
      lastValidReading: this.lastValidReading,
    };
  }

  async start() {
    if (!this.config.enabled || !this.stopped) return this.getStatus();
    this.stopped = false;

    const user = await this.repository.findUserByEmail(this.config.accountEmail);
    if (!user) {
      this.state = STATES.DISCONNECTED;
      this.log.error("weather_modbus_account_missing", { email: this.config.accountEmail });
      this.stopped = true;
      return this.getStatus();
    }

    const device = await this.repository.findOrCreateModbusWeatherDevice({
      userId: user.id,
      deviceName: this.config.deviceName,
    });
    this.userId = user.id;
    this.deviceId = device.id;

    this.saveTimer = setInterval(() => this.flushSamples(), this.config.saveIntervalMs);
    await this.connect();
    return this.getStatus();
  }

  async connect() {
    if (this.stopped) return;
    this.state = STATES.RECONNECTING;
    this.client = this.clientFactory();
    this.client.setID(this.config.unitId);
    this.client.setTimeout(this.config.timeoutMs);

    try {
      await this.client.connectTCP(this.config.host, { port: this.config.port });
      this.state = STATES.CONNECTED;
      this.reconnectDelayMs = 1000;
      this.log.info("weather_modbus_connected", { host: this.config.host, port: this.config.port, unitId: this.config.unitId });
      this.schedulePoll(0);
    } catch (error) {
      this.handleDisconnect(error);
    }
  }

  schedulePoll(delay = this.config.pollIntervalMs) {
    if (this.stopped) return;
    clearTimeout(this.pollTimer);
    this.pollTimer = setTimeout(() => this.pollOnce(), delay);
  }

  async pollOnce() {
    if (this.stopped || this.polling) return;
    this.polling = true;
    try {
      const response = await this.client.readHoldingRegisters(this.config.startAddress, this.config.quantity);
      const data = response?.data;
      const reading = mapWeatherRegisters(data, new Date());
      this.samples.push(reading);
      this.lastValidReading = reading;
      this.state = STATES.CONNECTED;
      this.schedulePoll();
    } catch (error) {
      this.handleDisconnect(error);
    } finally {
      this.polling = false;
    }
  }

  async flushSamples() {
    if (this.stopped || !this.deviceId || this.samples.length === 0) return;
    const batch = this.samples.splice(0);
    try {
      await this.service.saveWeatherReading(this.deviceId, averageWeatherReadings(batch), "MODBUS_TCP");
      this.log.info("weather_modbus_saved", { deviceId: this.deviceId, samples: batch.length });
    } catch (error) {
      this.log.error("weather_modbus_save_failed", { errorMessage: error.message });
    }
  }

  handleDisconnect(error) {
    this.state = STATES.RECONNECTING;
    this.closeClient();
    const now = Date.now();
    if (now - this.lastConnectionLogAt > 30000) {
      this.lastConnectionLogAt = now;
      this.log.warn("weather_modbus_disconnected", { errorMessage: error.message, nextRetryMs: this.reconnectDelayMs });
    }
    clearTimeout(this.reconnectTimer);
    this.reconnectTimer = setTimeout(() => this.connect(), this.reconnectDelayMs);
    this.reconnectDelayMs = Math.min(this.reconnectDelayMs * 2, 30000);
  }

  closeClient() {
    try {
      if (this.client?.isOpen) this.client.close();
    } catch {
      // Best effort cleanup.
    }
    this.client = null;
  }

  async stop() {
    this.stopped = true;
    clearTimeout(this.pollTimer);
    clearTimeout(this.reconnectTimer);
    clearInterval(this.saveTimer);
    await this.flushSamples();
    this.closeClient();
    this.state = STATES.DISCONNECTED;
  }
}

function startWeatherModbusReader() {
  const reader = new WeatherModbusReader();
  reader.start().catch((error) => {
    logger.error("weather_modbus_start_failed", { errorMessage: error.message });
  });
  return reader;
}

module.exports = { WeatherModbusReader, startWeatherModbusReader, STATES };
