const { AppError } = require("../errors");

function createFixedWindowRateLimit({
  windowMs,
  max,
  keyGenerator,
  message,
  now = () => Date.now(),
  maxKeys = 10_000,
  cleanupIntervalMs = windowMs,
}) {
  if (!Number.isInteger(windowMs) || windowMs <= 0) {
    throw new TypeError("windowMs debe ser un entero positivo");
  }
  if (!Number.isInteger(max) || max <= 0) {
    throw new TypeError("max debe ser un entero positivo");
  }
  if (!Number.isInteger(maxKeys) || maxKeys <= 0) {
    throw new TypeError("maxKeys debe ser un entero positivo");
  }

  const buckets = new Map();
  let lastCleanupAt = 0;

  function pruneExpiredBuckets(currentTime, force = false) {
    if (!force && currentTime - lastCleanupAt < cleanupIntervalMs) return;

    for (const [key, bucket] of buckets) {
      if (bucket.resetAt <= currentTime) buckets.delete(key);
    }
    lastCleanupAt = currentTime;
  }

  function applyHeaders(res, remaining, resetAt, retryAfterSeconds = null) {
    res.set("RateLimit-Limit", String(max));
    res.set("RateLimit-Remaining", String(Math.max(0, remaining)));
    res.set("RateLimit-Reset", String(Math.ceil(resetAt / 1000)));
    if (retryAfterSeconds !== null) {
      res.set("Retry-After", String(retryAfterSeconds));
    }
  }

  const middleware = (req, res, next) => {
    const currentTime = now();
    pruneExpiredBuckets(currentTime, buckets.size >= maxKeys);

    const key = String(keyGenerator(req) || "unknown");
    const current = buckets.get(key);

    if (!current || current.resetAt <= currentTime) {
      if (!current && buckets.size >= maxKeys) {
        const resetAt = currentTime + windowMs;
        applyHeaders(res, 0, resetAt, Math.ceil(windowMs / 1000));
        return next(new AppError(message || "Demasiadas solicitudes", 429));
      }

      const resetAt = currentTime + windowMs;
      buckets.set(key, { count: 1, resetAt });
      applyHeaders(res, max - 1, resetAt);
      return next();
    }

    current.count += 1;
    if (current.count > max) {
      const retryAfterSeconds = Math.max(1, Math.ceil((current.resetAt - currentTime) / 1000));
      applyHeaders(res, 0, current.resetAt, retryAfterSeconds);
      return next(new AppError(message || "Demasiadas solicitudes", 429));
    }

    applyHeaders(res, max - current.count, current.resetAt);
    return next();
  };

  middleware.clear = () => buckets.clear();
  middleware.getBucketCount = () => buckets.size;

  return middleware;
}

module.exports = { createFixedWindowRateLimit };
