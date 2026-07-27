const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const morgan = require("morgan");
const { env } = require("./config/env");
const { attachUser } = require("./shared/middlewares/rbac");
const { errorHandler } = require("./shared/middlewares/errorHandler");
const { logger } = require("./shared/logger");
const { buildRoutes } = require("./routes");

function createApp() {
  const app = express();
  const routes = buildRoutes();
  const allowedOriginSuffixes = [".vercel.app", ".trycloudflare.com"];

  app.set("trust proxy", env.trustProxy);
  app.use(helmet());
  app.use(cors({
    origin(origin, callback) {
      if (!origin) return callback(null, true);
      if (env.corsOrigin.includes(origin)) return callback(null, true);

      try {
        const hostname = new URL(origin).hostname;
        if (allowedOriginSuffixes.some((suffix) => hostname.endsWith(suffix))) {
          return callback(null, true);
        }
      } catch {
        return callback(new Error("Origen CORS invalido."));
      }

      return callback(new Error("Origen CORS no permitido."));
    },
    credentials: true,
  }));
  app.use(express.json({ limit: "1mb" }));
  app.use(morgan("combined", {
    stream: {
      write: (message) => logger.info("http_request", { raw: message.trim() }),
    },
  }));

  app.use(attachUser);

  app.use("/api", routes);

  app.use((req, res) => {
    res.status(404).json({ message: "Ruta no encontrada" });
  });
  app.use(errorHandler);

  return app;
}

const app = createApp();

module.exports = { createApp, app };
