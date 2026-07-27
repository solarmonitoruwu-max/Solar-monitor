const { createApp } = require("./app");
const { env } = require("./config/env");
const { prisma } = require("./config/prisma");
const { startSimulator } = require("./modules/ingestion/simulator");
const { startWeatherModbusReader } = require("./modules/weather/weather-modbus.reader");

const app = createApp();
const simulator = startSimulator();
const weatherModbusReader = startWeatherModbusReader();

const server = app.listen(env.port, env.host, () => {
  console.log(`Solar Monitor API escuchando en http://${env.host}:${env.port}`);
});

async function shutdown() {
  if (simulator) clearInterval(simulator);
  if (weatherModbusReader) await weatherModbusReader.stop();
  server.close(async () => {
    await prisma.$disconnect();
    process.exit(0);
  });
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
