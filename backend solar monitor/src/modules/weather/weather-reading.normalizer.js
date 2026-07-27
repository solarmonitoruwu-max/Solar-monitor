const { z } = require("zod");
const { AppError } = require("../../shared/errors");

const weatherReadingSchema = z.object({
  timestamp: z.coerce.date().optional(),
  temperatureC: z.coerce.number().min(-80).max(80).optional(),
  temperaturaC: z.coerce.number().min(-80).max(80).optional(),
  temperature: z.coerce.number().min(-80).max(80).optional(),
  temperatura: z.coerce.number().min(-80).max(80).optional(),
  humidityPct: z.coerce.number().min(0).max(100).optional(),
  humedadPorcentaje: z.coerce.number().min(0).max(100).optional(),
  humidity: z.coerce.number().min(0).max(100).optional(),
  humedad: z.coerce.number().min(0).max(100).optional(),
  irradianceWm2: z.coerce.number().min(0).max(2500).optional(),
  irradianciaWm2: z.coerce.number().min(0).max(2500).optional(),
  irradiance: z.coerce.number().min(0).max(2500).optional(),
  irradiancia: z.coerce.number().min(0).max(2500).optional(),
  windSpeedMs: z.coerce.number().min(0).max(150).optional(),
  velocidadVientoMs: z.coerce.number().min(0).max(150).optional(),
  windSpeed: z.coerce.number().min(0).max(150).optional(),
  velocidadViento: z.coerce.number().min(0).max(150).optional(),
  windDirectionDeg: z.coerce.number().min(0).max(360).optional(),
  direccionVientoGrados: z.coerce.number().min(0).max(360).optional(),
  pressureHpa: z.coerce.number().min(300).max(1200).optional(),
  presionHpa: z.coerce.number().min(300).max(1200).optional(),
  rainfallMm: z.coerce.number().min(0).max(1000).optional(),
  precipitacionMm: z.coerce.number().min(0).max(1000).optional(),
});

function firstDefined(...values) {
  return values.find((value) => value !== undefined && value !== null) ?? null;
}

function normalizeWeatherReading(payload) {
  const parsed = weatherReadingSchema.parse(payload);
  const reading = {
    temperaturaC: firstDefined(parsed.temperatureC, parsed.temperaturaC, parsed.temperature, parsed.temperatura),
    humedadPorcentaje: firstDefined(parsed.humidityPct, parsed.humedadPorcentaje, parsed.humidity, parsed.humedad),
    irradianciaWm2: firstDefined(parsed.irradianceWm2, parsed.irradianciaWm2, parsed.irradiance, parsed.irradiancia),
    velocidadVientoMs: firstDefined(parsed.windSpeedMs, parsed.velocidadVientoMs, parsed.windSpeed, parsed.velocidadViento),
    direccionVientoGrados: firstDefined(parsed.windDirectionDeg, parsed.direccionVientoGrados),
    presionHpa: firstDefined(parsed.pressureHpa, parsed.presionHpa),
    precipitacionMm: firstDefined(parsed.rainfallMm, parsed.precipitacionMm),
    timestamp: parsed.timestamp ?? new Date(),
    payload,
  };

  const hasMeasurement = Object.entries(reading)
    .some(([key, value]) => !["timestamp", "payload"].includes(key) && value !== null);
  if (!hasMeasurement) {
    throw new AppError("La lectura meteorologica debe incluir al menos una medicion", 400);
  }

  return reading;
}

module.exports = { normalizeWeatherReading, weatherReadingSchema };
