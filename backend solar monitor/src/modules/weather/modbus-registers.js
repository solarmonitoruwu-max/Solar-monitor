const { AppError } = require("../../shared/errors");

const LIMITS = {
  windSpeedMs: [0, 100],
  irradianceWm2: [0, 2000],
  temperatureC: [-40, 80],
  humidityPct: [0, 100],
};

function signedInt16(value) {
  return value > 32767 ? value - 65536 : value;
}

function assertFiniteInRange(name, value) {
  const [min, max] = LIMITS[name];
  if (!Number.isFinite(value) || value < min || value > max) {
    throw new AppError(`Lectura Modbus fuera de rango: ${name}`, 400);
  }
}

function mapWeatherRegisters(registers, timestamp = new Date()) {
  if (!Array.isArray(registers) || registers.length < 4) {
    throw new AppError("La respuesta Modbus debe incluir cuatro registros.", 400);
  }

  const [windSpeedMs, irradianceWm2, rawTemperature, humidityPct] = registers.map(Number);
  const temperatureC = signedInt16(rawTemperature);
  const reading = { windSpeedMs, irradianceWm2, temperatureC, humidityPct, timestamp };

  for (const [name, value] of Object.entries({
    windSpeedMs,
    irradianceWm2,
    temperatureC,
    humidityPct,
  })) {
    assertFiniteInRange(name, value);
  }

  return reading;
}

function averageWeatherReadings(readings, timestamp = new Date()) {
  if (!Array.isArray(readings) || readings.length === 0) {
    throw new AppError("No hay lecturas Modbus validas para promediar.", 400);
  }

  const sum = readings.reduce((acc, reading) => ({
    temperatureC: acc.temperatureC + reading.temperatureC,
    humidityPct: acc.humidityPct + reading.humidityPct,
    irradianceWm2: acc.irradianceWm2 + reading.irradianceWm2,
    windSpeedMs: acc.windSpeedMs + reading.windSpeedMs,
  }), { temperatureC: 0, humidityPct: 0, irradianceWm2: 0, windSpeedMs: 0 });

  const count = readings.length;
  return {
    temperatureC: Number((sum.temperatureC / count).toFixed(3)),
    humidityPct: Number((sum.humidityPct / count).toFixed(3)),
    irradianceWm2: Number((sum.irradianceWm2 / count).toFixed(3)),
    windSpeedMs: Number((sum.windSpeedMs / count).toFixed(3)),
    timestamp,
  };
}

module.exports = { mapWeatherRegisters, averageWeatherReadings, signedInt16 };
