const bcrypt = require("bcryptjs");
const { z } = require("zod");
const { AppError } = require("../../shared/errors");
const { normalizeWeatherReading } = require("./weather-reading.normalizer");

const weatherQuerySchema = z.object({
  range: z.enum(["today", "24h", "7d", "30d"]).default("24h"),
  granularity: z.enum(["minute", "hour", "day", "month"]).default("hour"),
});

const metricToField = {
  TEMPERATURE: "temperatureC",
  HUMIDITY: "humidityPct",
  IRRADIANCE: "irradianceWm2",
  WIND_SPEED: "windSpeedMs",
};

function getRangeBounds(range, now = new Date()) {
  const end = new Date(now);
  const start = new Date(now);
  if (range === "today") start.setUTCHours(0, 0, 0, 0);
  if (range === "24h") start.setUTCHours(start.getUTCHours() - 24);
  if (range === "7d") start.setUTCDate(start.getUTCDate() - 7);
  if (range === "30d") start.setUTCDate(start.getUTCDate() - 30);
  return { start, end };
}

function numberOrNull(value) {
  if (value === null || value === undefined) return null;
  const number = Number(value);
  return Number.isFinite(number) ? Number(number.toFixed(3)) : null;
}

function serializeSeries(rows, granularity) {
  if (granularity === "minute") {
    return rows.map((row) => ({
      timestamp: new Date(row.timestamp).toISOString(),
      temperatureC: numberOrNull(row.temperatureC),
      humidityPct: numberOrNull(row.humidityPct),
      irradianceWm2: numberOrNull(row.irradianceWm2),
      windSpeedMs: numberOrNull(row.windSpeedMs),
      samples: Number(row.samples ?? 0),
    }));
  }

  const buckets = new Map();
  for (const row of rows) {
    const timestamp = new Date(row.timestamp).toISOString();
    const bucket = buckets.get(timestamp) ?? {
      timestamp,
      temperatureC: null,
      humidityPct: null,
      irradianceWm2: null,
      windSpeedMs: null,
      samples: 0,
    };
    const field = metricToField[row.metric];
    if (field) bucket[field] = numberOrNull(row.average);
    bucket.samples = Math.max(bucket.samples, Number(row.samples ?? 0));
    buckets.set(timestamp, bucket);
  }
  return Array.from(buckets.values()).sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));
}

function isOnline(row, now = new Date()) {
  if (!row) return false;
  const toleranceSeconds = Math.max(Number(row.dispositivo.intervaloMuestreoSegundos) * 3, 120);
  return now.getTime() - row.fechaLectura.getTime() <= toleranceSeconds * 1000;
}

class WeatherService {
  constructor(repository) {
    this.repository = repository;
  }

  async ingest({ deviceId, deviceKey, payload, protocol = "UNKNOWN" }) {
    if (!deviceKey) throw new AppError("Falta la clave del dispositivo", 401);
    const device = await this.repository.findDevice(deviceId);
    if (!device || !device.activo) throw new AppError("Dispositivo no encontrado o inactivo", 404);
    if (!(await bcrypt.compare(deviceKey, device.claveIngestaHash))) {
      throw new AppError("Clave de dispositivo invalida", 401);
    }

    return this.saveWeatherReading(deviceId, payload, protocol);
  }

  async saveWeatherReading(deviceId, payload, protocol = "UNKNOWN") {
    const reading = normalizeWeatherReading(payload);
    const now = new Date();
    if (reading.timestamp.getTime() > now.getTime() + 5 * 60 * 1000) {
      throw new AppError("El timestamp no puede estar mas de 5 minutos en el futuro", 400);
    }
    const previous = await this.repository.findLatest(deviceId);
    if (previous && reading.timestamp <= previous.fechaLectura) {
      throw new AppError("La lectura es anterior o igual a la ultima recibida", 409);
    }

    const result = await this.repository.saveReading({ deviceId, protocol, reading });
    return {
      deviceId,
      source: result.device.tipo,
      protocol,
      receivedAt: result.latest.fechaLectura,
      reading: {
        temperatureC: numberOrNull(result.latest.temperaturaC),
        humidityPct: numberOrNull(result.latest.humedadPorcentaje),
        irradianceWm2: numberOrNull(result.latest.irradianciaWm2),
        windSpeedMs: numberOrNull(result.latest.velocidadVientoMs),
        windDirectionDeg: numberOrNull(result.latest.direccionVientoGrados),
        pressureHpa: numberOrNull(result.latest.presionHpa),
        rainfallMm: numberOrNull(result.latest.precipitacionMm),
      },
      storage: { rawReadingId: result.raw.id.toString() },
    };
  }

  async getDashboard(query, userId) {
    const filters = weatherQuerySchema.parse(query);
    const bounds = getRangeBounds(filters.range);
    const { latestRows, seriesRows } = await this.repository.getDashboardData({
      userId,
      ...filters,
      ...bounds,
    });
    const latest = latestRows[0] ?? null;
    const onlineDevices = latestRows.filter((row) => isOnline(row)).length;
    return {
      metrics: {
        temperatureC: numberOrNull(latest?.temperaturaC),
        humidityPct: numberOrNull(latest?.humedadPorcentaje),
        irradianceWm2: numberOrNull(latest?.irradianciaWm2),
        windSpeedMs: numberOrNull(latest?.velocidadVientoMs),
      },
      health: {
        status: !latestRows.length ? "empty" : onlineDevices ? "online" : "offline",
        lastSync: latest?.fechaLectura ?? null,
        deviceId: latest?.dispositivoId ?? null,
        deviceName: latest?.dispositivo?.nombre ?? null,
        onlineDevices,
        totalDevices: latestRows.length,
      },
      selection: { range: filters.range, granularity: filters.granularity, ...bounds },
      chart: serializeSeries(seriesRows, filters.granularity),
    };
  }
}

module.exports = { WeatherService, weatherQuerySchema, getRangeBounds, serializeSeries, isOnline };
