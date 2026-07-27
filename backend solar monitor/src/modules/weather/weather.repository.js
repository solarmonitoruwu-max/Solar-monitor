const { Prisma } = require("@prisma/client");
const bcrypt = require("bcryptjs");
const crypto = require("crypto");
const { prisma } = require("../../config/prisma");
const { startOfHour, startOfDay } = require("../ingestion/time-buckets");

const metricFields = [
  ["TEMPERATURE", "temperaturaC"],
  ["HUMIDITY", "humedadPorcentaje"],
  ["IRRADIANCE", "irradianciaWm2"],
  ["WIND_SPEED", "velocidadVientoMs"],
  ["WIND_DIRECTION", "direccionVientoGrados"],
  ["PRESSURE", "presionHpa"],
  ["RAINFALL", "precipitacionMm"],
];

function startOfBucket(date, granularity) {
  const value = new Date(date);
  if (granularity === "HOUR") return startOfHour(value);
  if (granularity === "DAY") return startOfDay(value);
  if (granularity === "MONTH") return new Date(value.getFullYear(), value.getMonth(), 1);
  return value;
}

async function upsertSummary(tx, { dispositivoId, metrica, granularidad, periodoInicio, value }) {
  await tx.$executeRaw`
    INSERT INTO "ResumenesMeteorologicos" (
      "dispositivoId", "metrica", "granularidad", "periodoInicio",
      "promedio", "minimo", "maximo", "muestras", "createdAt", "updatedAt"
    ) VALUES (
      ${dispositivoId}, ${metrica}::"WeatherMetric", ${granularidad}::"SummaryGranularity",
      ${periodoInicio}, ${Number(value)}, ${Number(value)}, ${Number(value)}, 1, NOW(), NOW()
    )
    ON CONFLICT ("dispositivoId", "metrica", "granularidad", "periodoInicio")
    DO UPDATE SET
      "promedio" = (("ResumenesMeteorologicos"."promedio" * "ResumenesMeteorologicos"."muestras") + EXCLUDED."promedio")
        / ("ResumenesMeteorologicos"."muestras" + 1),
      "minimo" = LEAST("ResumenesMeteorologicos"."minimo", EXCLUDED."minimo"),
      "maximo" = GREATEST("ResumenesMeteorologicos"."maximo", EXCLUDED."maximo"),
      "muestras" = "ResumenesMeteorologicos"."muestras" + 1,
      "updatedAt" = NOW()
  `;
}

class WeatherRepository {
  findUserByEmail(email) {
    return prisma.usuario.findFirst({
      where: { email: { equals: email.toLowerCase(), mode: "insensitive" } },
    });
  }

  async findOrCreateModbusWeatherDevice({ userId, deviceName }) {
    const existing = await prisma.dispositivo.findFirst({
      where: {
        usuarioId: userId,
        activo: true,
        OR: [
          { nombre: { equals: deviceName, mode: "insensitive" } },
          { nombre: { contains: "meteor", mode: "insensitive" } },
          { nombre: { contains: "weather", mode: "insensitive" } },
        ],
      },
      orderBy: { createdAt: "asc" },
    });
    if (existing) return existing;

    return prisma.dispositivo.create({
      data: {
        usuarioId: userId,
        nombre: deviceName,
        tipo: "OTHER",
        modelo: "Siemens LOGO! 12/24RCE",
        fuenteDatos: "BIDIRECTIONAL",
        estado: "OFFLINE",
        intervaloMuestreoSegundos: 5,
        claveIngestaHash: await bcrypt.hash(crypto.randomBytes(32).toString("hex"), 12),
        metadata: { source: "MODBUS_TCP", plc: "Siemens LOGO! 12/24RCE" },
      },
    });
  }

  findDevice(id) {
    return prisma.dispositivo.findUnique({ where: { id } });
  }

  findLatest(deviceId) {
    return prisma.ultimaLecturaMeteorologica.findUnique({ where: { dispositivoId: deviceId } });
  }

  async saveReading({ deviceId, protocol, reading }) {
    return prisma.$transaction(async (tx) => {
      const device = await tx.dispositivo.update({
        where: { id: deviceId },
        data: { estado: "ONLINE", ultimoContacto: reading.timestamp },
      });
      const raw = await tx.lecturaMeteorologica.create({
        data: {
          dispositivoId: deviceId,
          protocolo: protocol,
          ...reading,
        },
      });
      const latest = await tx.ultimaLecturaMeteorologica.upsert({
        where: { dispositivoId: deviceId },
        update: {
          temperaturaC: reading.temperaturaC,
          humedadPorcentaje: reading.humedadPorcentaje,
          irradianciaWm2: reading.irradianciaWm2,
          velocidadVientoMs: reading.velocidadVientoMs,
          direccionVientoGrados: reading.direccionVientoGrados,
          presionHpa: reading.presionHpa,
          precipitacionMm: reading.precipitacionMm,
          payload: reading.payload,
          fechaLectura: reading.timestamp,
        },
        create: {
          dispositivoId: deviceId,
          temperaturaC: reading.temperaturaC,
          humedadPorcentaje: reading.humedadPorcentaje,
          irradianciaWm2: reading.irradianciaWm2,
          velocidadVientoMs: reading.velocidadVientoMs,
          direccionVientoGrados: reading.direccionVientoGrados,
          presionHpa: reading.presionHpa,
          precipitacionMm: reading.precipitacionMm,
          payload: reading.payload,
          fechaLectura: reading.timestamp,
        },
      });

      for (const [metric, field] of metricFields) {
        const value = reading[field];
        if (value === null || value === undefined) continue;
        for (const granularity of ["HOUR", "DAY", "MONTH"]) {
          await upsertSummary(tx, {
            dispositivoId: deviceId,
            metrica: metric,
            granularidad: granularity,
            periodoInicio: startOfBucket(reading.timestamp, granularity),
            value,
          });
        }
      }

      return { device, raw, latest };
    });
  }

  async getDashboardData({ userId, start, end, granularity }) {
    const [latestRows, seriesRows] = await Promise.all([
      prisma.ultimaLecturaMeteorologica.findMany({
        where: { dispositivo: { usuarioId: userId, activo: true } },
        include: { dispositivo: true },
        orderBy: { fechaLectura: "desc" },
      }),
      granularity === "minute"
        ? this.findMinuteSeries(userId, start, end)
        : this.findSummarySeries(userId, start, end, granularity.toUpperCase()),
    ]);
    return { latestRows, seriesRows };
  }

  findMinuteSeries(userId, start, end) {
    return prisma.$queryRaw(Prisma.sql`
      SELECT
        date_trunc('minute', reading."timestamp") AS "timestamp",
        AVG(reading."temperaturaC"::double precision) AS "temperatureC",
        AVG(reading."humedadPorcentaje"::double precision) AS "humidityPct",
        AVG(reading."irradianciaWm2"::double precision) AS "irradianceWm2",
        AVG(reading."velocidadVientoMs"::double precision) AS "windSpeedMs",
        COUNT(*)::integer AS "samples"
      FROM "LecturasMeteorologicas" AS reading
      INNER JOIN "Dispositivos" AS device ON device."id" = reading."dispositivoId"
      WHERE device."usuarioId" = ${userId}
        AND device."activo" = TRUE
        AND reading."timestamp" AT TIME ZONE 'UTC' >= ${start}
        AND reading."timestamp" AT TIME ZONE 'UTC' <= ${end}
      GROUP BY 1
      ORDER BY 1 ASC
    `);
  }

  findSummarySeries(userId, start, end, granularity) {
    const periodStart = startOfBucket(start, granularity);
    return prisma.$queryRaw(Prisma.sql`
      SELECT
        summary."periodoInicio" AS "timestamp",
        summary."metrica"::text AS "metric",
        SUM(summary."promedio"::double precision * summary."muestras"::double precision)
          / NULLIF(SUM(summary."muestras")::double precision, 0) AS "average",
        SUM(summary."muestras")::integer AS "samples"
      FROM "ResumenesMeteorologicos" AS summary
      INNER JOIN "Dispositivos" AS device ON device."id" = summary."dispositivoId"
      WHERE device."usuarioId" = ${userId}
        AND device."activo" = TRUE
        AND summary."granularidad" = ${granularity}::"SummaryGranularity"
        AND summary."periodoInicio" >= ${periodStart}
        AND summary."periodoInicio" <= ${end}
      GROUP BY 1, 2
      ORDER BY 1 ASC, 2 ASC
    `);
  }
}

module.exports = { WeatherRepository, metricFields, startOfBucket };
