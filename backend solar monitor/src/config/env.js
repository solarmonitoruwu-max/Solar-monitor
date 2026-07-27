require("dotenv").config();

const DEVELOPMENT_JWT_FALLBACK = "dev-local-jwt-secret-change-before-production";

function configurationError(message) {
  const error = new Error(`[env] ${message}`);
  error.name = "ConfigurationError";
  return error;
}

function requireDatabaseUrl(nodeEnv) {
  const databaseUrl = process.env.DATABASE_URL?.trim();
  if (!databaseUrl) {
    throw configurationError(
      'DATABASE_URL no esta definida. Configura la conexion PostgreSQL, por ejemplo: DATABASE_URL="postgresql://postgres:password@localhost:5432/solar_monitor?schema=public"',
    );
  }

  let parsedUrl;
  try {
    parsedUrl = new URL(databaseUrl);
  } catch {
    throw configurationError("DATABASE_URL no contiene una URL valida.");
  }
  if (!["postgresql:", "postgres:"].includes(parsedUrl.protocol)) {
    throw configurationError("DATABASE_URL debe usar el protocolo postgresql:// o postgres://.");
  }
  if (nodeEnv === "production") {
    const databaseUser = decodeURIComponent(parsedUrl.username).toLowerCase();
    const databasePassword = decodeURIComponent(parsedUrl.password);
    if (databaseUser === "postgres") {
      throw configurationError("DATABASE_URL no puede usar el superusuario postgres en produccion.");
    }
    if (!databasePassword || /reemplazar|change[_-]?me|password/i.test(databasePassword)) {
      throw configurationError("DATABASE_URL contiene una contrasena vacia o de ejemplo.");
    }
  }

  return databaseUrl;
}

function parsePort() {
  const rawPort = process.env.PORT?.trim();
  if (!rawPort) return 3000;

  const parsedPort = Number(rawPort);
  if (!Number.isInteger(parsedPort) || parsedPort <= 0 || parsedPort > 65_535) {
    throw configurationError(`PORT invalido: "${rawPort}". Usa un puerto entre 1 y 65535.`);
  }

  return parsedPort;
}

function parsePositiveInteger(name, fallback) {
  const rawValue = process.env[name]?.trim();
  if (!rawValue) return fallback;

  const parsedValue = Number(rawValue);
  if (!Number.isInteger(parsedValue) || parsedValue <= 0) {
    throw configurationError(`${name} invalido: "${rawValue}". Usa un numero entero positivo.`);
  }

  return parsedValue;
}

function parseNonNegativeInteger(name, fallback) {
  const rawValue = process.env[name]?.trim();
  if (!rawValue) return fallback;

  const parsedValue = Number(rawValue);
  if (!Number.isInteger(parsedValue) || parsedValue < 0) {
    throw configurationError(`${name} invalido: "${rawValue}". Usa un numero entero mayor o igual a cero.`);
  }

  return parsedValue;
}

function parseBoolean(name, fallback = false) {
  const rawValue = process.env[name]?.trim();
  if (!rawValue) return fallback;

  const normalized = rawValue.toLowerCase();
  if (["true", "1", "on", "yes"].includes(normalized)) return true;
  if (["false", "0", "off", "no"].includes(normalized)) return false;
  throw configurationError(`${name} invalido: "${rawValue}". Usa true o false.`);
}

function parseTrustProxy(nodeEnv) {
  const rawValue = process.env.TRUST_PROXY?.trim();
  if (!rawValue) return nodeEnv === "production" ? "loopback" : false;

  if (["false", "0", "off"].includes(rawValue.toLowerCase())) return false;
  if (/^\d+$/.test(rawValue)) return Number(rawValue);
  return rawValue;
}

function resolveJwtSecret(nodeEnv) {
  const jwtSecret = process.env.JWT_SECRET?.trim();

  if (!jwtSecret) {
    if (nodeEnv === "production") {
      throw configurationError("JWT_SECRET no esta definida. En produccion es obligatoria y no puede quedar vacia.");
    }

    console.warn(
      "[env] JWT_SECRET no esta definida. Se usara un fallback temporal solo para desarrollo local. Configura JWT_SECRET antes de desplegar.",
    );
    return DEVELOPMENT_JWT_FALLBACK;
  }

  if (nodeEnv === "production" && jwtSecret === DEVELOPMENT_JWT_FALLBACK) {
    throw configurationError("JWT_SECRET usa el fallback de desarrollo. Debes configurar un secreto real antes de produccion.");
  }

  if (nodeEnv === "production" && jwtSecret === "change_this_secret") {
    throw configurationError('JWT_SECRET usa un placeholder inseguro ("change_this_secret"). Debes reemplazarlo antes de produccion.');
  }

  if (nodeEnv === "production" && jwtSecret.length < 32) {
    throw configurationError("JWT_SECRET debe tener al menos 32 caracteres en produccion.");
  }
  if (nodeEnv === "production" && /reemplazar|change[_-]?me|<.*>/i.test(jwtSecret)) {
    throw configurationError("JWT_SECRET contiene un valor de ejemplo. Debes generar un secreto aleatorio.");
  }

  if (nodeEnv !== "production" && jwtSecret === "change_this_secret") {
    console.warn("[env] JWT_SECRET sigue con el placeholder \"change_this_secret\". Cambialo antes de compartir o desplegar.");
  }

  return jwtSecret;
}

function parseNodeEnv() {
  const value = process.env.NODE_ENV?.trim() || "development";
  if (!["development", "test", "production"].includes(value)) {
    throw configurationError(`NODE_ENV invalido: "${value}". Usa development, test o production.`);
  }
  return value;
}

function parseCorsOrigin() {
  const value = process.env.CORS_ORIGIN?.trim() || "http://localhost:5173";
  if (value === "*") {
    throw configurationError("CORS_ORIGIN no puede ser * cuando las credenciales estan habilitadas.");
  }

  try {
    const url = new URL(value);
    if (!["http:", "https:"].includes(url.protocol)) throw new Error();
  } catch {
    throw configurationError("CORS_ORIGIN debe ser un origen HTTP o HTTPS valido.");
  }
  return value;
}

const nodeEnv = parseNodeEnv();
const legacyApiEnabled = parseBoolean("LEGACY_API_ENABLED");
const simulationEnabled = parseBoolean("SIMULATION_ENABLED");
const host = process.env.HOST?.trim() || (nodeEnv === "production" ? "127.0.0.1" : "0.0.0.0");

if (nodeEnv === "production" && ["0.0.0.0", "::"].includes(host)) {
  throw configurationError("HOST no puede publicar Express directamente en produccion. Usa 127.0.0.1 detras del proxy local.");
}
if (nodeEnv === "production" && legacyApiEnabled) {
  throw configurationError("LEGACY_API_ENABLED debe permanecer desactivado en produccion.");
}
if (nodeEnv === "production" && simulationEnabled) {
  throw configurationError("SIMULATION_ENABLED debe permanecer desactivado en produccion.");
}

const env = {
  port: parsePort(),
  host,
  nodeEnv,
  databaseUrl: requireDatabaseUrl(nodeEnv),
  corsOrigin: parseCorsOrigin(),
  trustProxy: parseTrustProxy(nodeEnv),
  legacyApiEnabled,
  simulationEnabled,
  simulationIntervalMs: parsePositiveInteger("SIMULATION_INTERVAL_MS", 3000),
  jwtSecret: resolveJwtSecret(nodeEnv),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || "8h",
  loginRateLimitWindowMs: parsePositiveInteger("LOGIN_RATE_LIMIT_WINDOW_MS", 15 * 60 * 1000),
  loginRateLimitMax: parsePositiveInteger("LOGIN_RATE_LIMIT_MAX", 5),
  rbacCacheTtlMs: parseNonNegativeInteger("RBAC_CACHE_TTL_MS", 30000),
  deviceIngestionRateLimitWindowMs: parsePositiveInteger("DEVICE_INGESTION_RATE_LIMIT_WINDOW_MS", 60000),
  deviceIngestionRateLimitMax: parsePositiveInteger("DEVICE_INGESTION_RATE_LIMIT_MAX", 120),
  readinessTimeoutMs: parsePositiveInteger("READINESS_TIMEOUT_MS", 3000),
  googleClientId: process.env.GOOGLE_CLIENT_ID?.trim() || "",
};

module.exports = { env };
