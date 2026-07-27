-- CreateEnum
CREATE TYPE "WeatherMetric" AS ENUM (
  'TEMPERATURE',
  'HUMIDITY',
  'IRRADIANCE',
  'WIND_SPEED',
  'WIND_DIRECTION',
  'PRESSURE',
  'RAINFALL'
);

-- CreateTable
CREATE TABLE "LecturasMeteorologicas" (
  "id" BIGSERIAL NOT NULL,
  "dispositivoId" TEXT NOT NULL,
  "protocolo" "IngestionProtocol" NOT NULL DEFAULT 'HTTP_REST',
  "temperaturaC" DECIMAL(6,2),
  "humedadPorcentaje" DECIMAL(5,2),
  "irradianciaWm2" DECIMAL(10,3),
  "velocidadVientoMs" DECIMAL(8,3),
  "direccionVientoGrados" DECIMAL(6,2),
  "presionHpa" DECIMAL(8,2),
  "precipitacionMm" DECIMAL(10,3),
  "payload" JSONB,
  "timestamp" TIMESTAMP(3) NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "LecturasMeteorologicas_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "LecturasMeteorologicas_humedad_check" CHECK ("humedadPorcentaje" IS NULL OR ("humedadPorcentaje" >= 0 AND "humedadPorcentaje" <= 100)),
  CONSTRAINT "LecturasMeteorologicas_irradiancia_check" CHECK ("irradianciaWm2" IS NULL OR "irradianciaWm2" >= 0),
  CONSTRAINT "LecturasMeteorologicas_viento_check" CHECK ("velocidadVientoMs" IS NULL OR "velocidadVientoMs" >= 0)
);

-- CreateTable
CREATE TABLE "UltimasLecturasMeteorologicas" (
  "id" TEXT NOT NULL,
  "dispositivoId" TEXT NOT NULL,
  "temperaturaC" DECIMAL(6,2),
  "humedadPorcentaje" DECIMAL(5,2),
  "irradianciaWm2" DECIMAL(10,3),
  "velocidadVientoMs" DECIMAL(8,3),
  "direccionVientoGrados" DECIMAL(6,2),
  "presionHpa" DECIMAL(8,2),
  "precipitacionMm" DECIMAL(10,3),
  "payload" JSONB,
  "fechaLectura" TIMESTAMP(3) NOT NULL,

  CONSTRAINT "UltimasLecturasMeteorologicas_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ResumenesMeteorologicos" (
  "id" BIGSERIAL NOT NULL,
  "dispositivoId" TEXT NOT NULL,
  "metrica" "WeatherMetric" NOT NULL,
  "granularidad" "SummaryGranularity" NOT NULL,
  "periodoInicio" TIMESTAMP(3) NOT NULL,
  "promedio" DECIMAL(12,3) NOT NULL,
  "minimo" DECIMAL(12,3) NOT NULL,
  "maximo" DECIMAL(12,3) NOT NULL,
  "muestras" INTEGER NOT NULL DEFAULT 0,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,

  CONSTRAINT "ResumenesMeteorologicos_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "LecturasMeteorologicas_dispositivoId_timestamp_idx" ON "LecturasMeteorologicas"("dispositivoId", "timestamp" DESC);
CREATE INDEX "LecturasMeteorologicas_timestamp_idx" ON "LecturasMeteorologicas"("timestamp" DESC);
CREATE UNIQUE INDEX "UltimasLecturasMeteorologicas_dispositivoId_key" ON "UltimasLecturasMeteorologicas"("dispositivoId");
CREATE INDEX "UltimasLecturasMeteorologicas_fechaLectura_idx" ON "UltimasLecturasMeteorologicas"("fechaLectura" DESC);
CREATE UNIQUE INDEX "ResumenMeteorologico_metrica_periodo_key" ON "ResumenesMeteorologicos"("dispositivoId", "metrica", "granularidad", "periodoInicio");
CREATE INDEX "ResumenesMeteorologicos_granularidad_periodoInicio_idx" ON "ResumenesMeteorologicos"("granularidad", "periodoInicio" DESC);
CREATE INDEX "ResumenesMeteorologicos_metrica_granularidad_periodoInicio_idx" ON "ResumenesMeteorologicos"("metrica", "granularidad", "periodoInicio" DESC);

-- AddForeignKey
ALTER TABLE "LecturasMeteorologicas" ADD CONSTRAINT "LecturasMeteorologicas_dispositivoId_fkey" FOREIGN KEY ("dispositivoId") REFERENCES "Dispositivos"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "UltimasLecturasMeteorologicas" ADD CONSTRAINT "UltimasLecturasMeteorologicas_dispositivoId_fkey" FOREIGN KEY ("dispositivoId") REFERENCES "Dispositivos"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ResumenesMeteorologicos" ADD CONSTRAINT "ResumenesMeteorologicos_dispositivoId_fkey" FOREIGN KEY ("dispositivoId") REFERENCES "Dispositivos"("id") ON DELETE CASCADE ON UPDATE CASCADE;
