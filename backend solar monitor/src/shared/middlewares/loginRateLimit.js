function createLoginRateLimit({
  windowMs,
  maxAttempts,
  now = () => Date.now(),
  maxKeys = 5_000,
  cleanupIntervalMs = windowMs,
}) {
  const attemptsByIp = new Map();
  let lastCleanupAt = 0;

  function pruneExpiredAttempts(currentTime, force = false) {
    if (!force && currentTime - lastCleanupAt < cleanupIntervalMs) return;

    for (const [key, entry] of attemptsByIp) {
      if (entry.resetAt <= currentTime) attemptsByIp.delete(key);
    }
    lastCleanupAt = currentTime;
  }

  const middleware = function loginRateLimit(req, res, next) {
    const currentTime = now();
    pruneExpiredAttempts(currentTime, attemptsByIp.size >= maxKeys);

    const key = req.ip || req.socket?.remoteAddress || "unknown";
    const stored = attemptsByIp.get(key);
    const entry = !stored || stored.resetAt <= currentTime
      ? { count: 0, resetAt: currentTime + windowMs }
      : stored;

    const retryAfterSeconds = Math.max(1, Math.ceil((entry.resetAt - currentTime) / 1000));

    if ((!stored && attemptsByIp.size >= maxKeys) || entry.count >= maxAttempts) {
      res.set("Retry-After", String(retryAfterSeconds));
      res.set("RateLimit-Limit", String(maxAttempts));
      res.set("RateLimit-Remaining", "0");
      res.set("RateLimit-Reset", String(Math.ceil(entry.resetAt / 1000)));
      return res.status(429).json({
        message: "Demasiados intentos de inicio de sesion. Intenta nuevamente mas tarde.",
      });
    }

    entry.count += 1;
    attemptsByIp.set(key, entry);

    res.set("RateLimit-Limit", String(maxAttempts));
    res.set("RateLimit-Remaining", String(Math.max(0, maxAttempts - entry.count)));
    res.set("RateLimit-Reset", String(Math.ceil(entry.resetAt / 1000)));

    res.on("finish", () => {
      if (res.statusCode >= 200 && res.statusCode < 300) {
        attemptsByIp.delete(key);
      }
    });

    return next();
  };

  middleware.clear = () => attemptsByIp.clear();
  middleware.getBucketCount = () => attemptsByIp.size;

  return middleware;
}

module.exports = { createLoginRateLimit };
