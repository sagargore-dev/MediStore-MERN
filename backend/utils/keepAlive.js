const http = require("http");
const https = require("https");

const DEFAULT_BACKEND_URL = "https://medistore-mern.onrender.com";
const DEFAULT_HEALTH_PATH = "/api/health";
const DEFAULT_INTERVAL_MS = 10 * 60 * 1000; // 10 minutes
const DEFAULT_TIMEOUT_MS = 30 * 1000; // 30 seconds
const MAX_RESPONSE_BYTES = 4096;

/**
 * Parse a positive integer from an environment value, falling back safely.
 */
function parsePositiveInt(value, fallback, minValue = 1000) {
  if (value === undefined || value === null || value === "") {
    return fallback;
  }

  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed < minValue) {
    return fallback;
  }

  return Math.floor(parsed);
}

/**
 * Build a sanitized health-check URL (no credentials or query secrets).
 */
function buildHealthUrl(rawBackendUrl, healthPath = DEFAULT_HEALTH_PATH) {
  const candidate = (rawBackendUrl || DEFAULT_BACKEND_URL).trim();
  const parsed = new URL(candidate);

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    throw new Error(`Unsupported protocol: ${parsed.protocol}`);
  }

  // Strip any embedded credentials or query string before logging/requesting
  const normalizedPath = parsed.pathname.replace(/\/+$/, "");
  const normalizedHealthPath = healthPath.startsWith("/")
    ? healthPath
    : `/${healthPath}`;

  const finalPath = normalizedPath.endsWith(normalizedHealthPath)
    ? normalizedPath
    : `${normalizedPath}${normalizedHealthPath}`;

  return `${parsed.origin}${finalPath}`;
}

/**
 * Resolve keep-alive configuration from environment variables and optional overrides.
 */
function resolveConfig(overrides = {}) {
  const rawUrl =
    overrides.backendUrl ||
    process.env.BACKEND_URL ||
    process.env.KEEP_ALIVE_URL ||
    process.env.RENDER_EXTERNAL_URL ||
    DEFAULT_BACKEND_URL;

  const healthPath =
    overrides.healthPath ||
    process.env.KEEP_ALIVE_HEALTH_PATH ||
    DEFAULT_HEALTH_PATH;

  const intervalFromMinutes = process.env.KEEP_ALIVE_INTERVAL_MINUTES
    ? Number(process.env.KEEP_ALIVE_INTERVAL_MINUTES) * 60 * 1000
    : undefined;

  const intervalMs = parsePositiveInt(
    overrides.intervalMs ??
      process.env.KEEP_ALIVE_INTERVAL_MS ??
      intervalFromMinutes,
    DEFAULT_INTERVAL_MS,
    overrides.minIntervalMs ?? 1000
  );

  const timeoutMs = parsePositiveInt(
    overrides.timeoutMs ?? process.env.KEEP_ALIVE_TIMEOUT_MS,
    DEFAULT_TIMEOUT_MS,
    500
  );

  let healthUrl;
  try {
    healthUrl = buildHealthUrl(rawUrl, healthPath);
  } catch (error) {
    console.error(
      `[KeepAlive] Invalid BACKEND_URL configuration (${error.message}); using default URL.`
    );
    healthUrl = buildHealthUrl(DEFAULT_BACKEND_URL, healthPath);
  }

  return {
    healthUrl,
    intervalMs,
    timeoutMs,
  };
}

/**
 * Perform a single HTTP/HTTPS GET request to the target health URL.
 */
function sendHealthRequest(targetUrl, timeoutMs) {
  return new Promise((resolve) => {
    const startNs = process.hrtime.bigint();
    let settled = false;

    const finish = (result) => {
      if (settled) {
        return;
      }
      settled = true;
      const elapsedMs = Number(process.hrtime.bigint() - startNs) / 1e6;
      resolve({
        ...result,
        responseTimeMs: Math.round(elapsedMs),
        timestamp: new Date().toISOString(),
      });
    };

    let parsedUrl;
    try {
      parsedUrl = new URL(targetUrl);
    } catch (error) {
      finish({
        ok: false,
        status: "INVALID_URL",
        statusCode: null,
        error: error.message,
      });
      return;
    }

    const transport = parsedUrl.protocol === "https:" ? https : http;

    const req = transport.request(
      parsedUrl,
      {
        method: "GET",
        headers: {
          Accept: "application/json",
          "User-Agent": "MediStore-KeepAlive/1.0",
          "X-Keep-Alive-Monitor": "true",
        },
      },
      (res) => {
        let bodySize = 0;
        let bodyText = "";

        res.on("data", (chunk) => {
          if (bodySize < MAX_RESPONSE_BYTES) {
            const remaining = MAX_RESPONSE_BYTES - bodySize;
            bodyText += chunk.subarray(0, remaining).toString("utf8");
          }
          bodySize += chunk.length;
        });

        res.on("end", () => {
          const statusCode = res.statusCode || 0;
          const is2xx = statusCode >= 200 && statusCode < 300;
          let serverStatus = null;

          if (bodyText) {
            try {
              const parsed = JSON.parse(bodyText);
              if (parsed && typeof parsed.status === "string") {
                serverStatus = parsed.status;
              }
            } catch {
              // Non-JSON responses are still logged by statusCode
            }
          }

          finish({
            ok: is2xx,
            status: is2xx ? "UP" : "ERROR",
            statusCode,
            serverStatus,
            error: is2xx ? null : `HTTP ${statusCode}`,
          });
        });

        res.on("error", (error) => {
          finish({
            ok: false,
            status: "STREAM_ERROR",
            statusCode: res.statusCode || null,
            error: error.message,
          });
        });

        res.on("close", () => {
          if (!settled && !res.complete) {
            finish({
              ok: false,
              status: "CONNECTION_CLOSED",
              statusCode: res.statusCode || null,
              error: "Response stream closed prematurely",
            });
          }
        });
      }
    );

    req.setTimeout(timeoutMs, () => {
      req.destroy(new Error(`Request timed out after ${timeoutMs}ms`));
    });

    req.on("error", (error) => {
      const code = error.code || (error.message.includes("timed out") ? "TIMEOUT" : "NETWORK_ERROR");
      finish({
        ok: false,
        status: code,
        statusCode: null,
        error: error.message,
      });
    });

    req.end();
  });
}

/**
 * Create a self-contained keep-alive monitor instance.
 */
function createKeepAliveMonitor(options = {}) {
  const logger = options.logger || console;
  const config = resolveConfig(options);

  let timer = null;
  let running = false;
  let isChecking = false;
  let lastActivityAt = 0;
  let lastCheckResult = null;

  const markServerActivity = (req) => {
    // Ignore health-check probes so they do not suppress future keep-alive checks
    if (req) {
      const reqPath = req.path || "";
      if (
        reqPath === "/api/health" ||
        req.get?.("x-keep-alive-monitor") === "true"
      ) {
        return;
      }
    }
    lastActivityAt = Date.now();
  };

  const trackActivityMiddleware = (req, _res, next) => {
    markServerActivity(req);
    next();
  };

  const getNextDelayMs = () => {
    if (lastActivityAt <= 0) {
      return config.intervalMs;
    }

    const elapsedSinceActivity = Date.now() - lastActivityAt;
    if (elapsedSinceActivity < config.intervalMs) {
      const minDelay = Math.min(1000, config.intervalMs);
      return Math.max(minDelay, config.intervalMs - elapsedSinceActivity);
    }

    return config.intervalMs;
  };

  const scheduleNext = () => {
    if (!running) {
      return;
    }

    if (timer) {
      clearTimeout(timer);
    }

    const delayMs = getNextDelayMs();
    timer = setTimeout(() => {
      void runCheck({ reason: "interval" });
    }, delayMs);

    if (options.unrefTimer !== false && typeof timer.unref === "function") {
      timer.unref();
    }
  };

  const runCheck = async ({ reason = "manual" } = {}) => {
    if (isChecking) {
      logger.warn(
        `[KeepAlive] [${new Date().toISOString()}] SKIPPED | reason=Previous health check still in progress`
      );
      return { skipped: true, reason: "in_flight" };
    }

    // On scheduled checks, skip sending an HTTP request if real traffic already proved server responsiveness
    if (reason === "interval" && lastActivityAt > 0) {
      const idleMs = Date.now() - lastActivityAt;
      if (idleMs < config.intervalMs) {
        const nextCheckSec = Math.ceil((config.intervalMs - idleMs) / 1000);
        logger.log(
          `[KeepAlive] [${new Date().toISOString()}] SKIPPED | reason=Server already responding (${Math.floor(
            idleMs / 1000
          )}s since last request) | nextCheckIn=${nextCheckSec}s`
        );
        scheduleNext();
        return { skipped: true, reason: "recent_activity", idleMs };
      }
    }

    isChecking = true;
    try {
      const result = await sendHealthRequest(config.healthUrl, config.timeoutMs);
      lastCheckResult = result;

      const statusLabel = result.statusCode ?? result.status;
      const details = result.serverStatus ? ` (${result.serverStatus})` : "";

      if (result.ok) {
        logger.log(
          `[KeepAlive] [${result.timestamp}] UP | status=${statusLabel}${details} | responseTime=${result.responseTimeMs}ms | target=${config.healthUrl}`
        );
      } else {
        logger.error(
          `[KeepAlive] [${result.timestamp}] ${result.status} | status=${statusLabel} | responseTime=${result.responseTimeMs}ms | target=${config.healthUrl} | error=${result.error}`
        );
      }

      return result;
    } catch (error) {
      const timestamp = new Date().toISOString();
      logger.error(
        `[KeepAlive] [${timestamp}] ERROR | target=${config.healthUrl} | error=${error.message}`
      );
      return {
        ok: false,
        status: "UNEXPECTED_ERROR",
        statusCode: null,
        responseTimeMs: 0,
        timestamp,
        error: error.message,
      };
    } finally {
      isChecking = false;
      scheduleNext();
    }
  };

  const start = async () => {
    if (running) {
      return lastCheckResult;
    }

    running = true;
    logger.log(
      `[KeepAlive] [${new Date().toISOString()}] STARTED | target=${config.healthUrl} | intervalMs=${config.intervalMs} | timeoutMs=${config.timeoutMs}`
    );

    // Run initial health check immediately on startup (Req 3)
    return runCheck({ reason: "startup" });
  };

  const stop = () => {
    running = false;
    if (timer) {
      clearTimeout(timer);
      timer = null;
    }
    logger.log(`[KeepAlive] [${new Date().toISOString()}] STOPPED`);
  };

  return {
    config,
    start,
    stop,
    runCheck,
    markServerActivity,
    trackActivityMiddleware,
    getState: () => ({
      running,
      isChecking,
      lastActivityAt,
      lastCheckResult,
    }),
  };
}

/**
 * Determine whether in-process keep-alive should auto-start inside server.js.
 */
function shouldAutoStartInServer() {
  if (process.env.KEEP_ALIVE_ENABLED === "false") {
    return false;
  }

  if (process.env.KEEP_ALIVE_ENABLED === "true") {
    return true;
  }

  return (
    process.env.NODE_ENV === "production" || process.env.RENDER === "true"
  );
}

// Standalone CLI execution: `node utils/keepAlive.js`
if (require.main === module) {
  const path = require("path");
  require("dotenv").config({ path: path.join(__dirname, "..", ".env") });

  const monitor = createKeepAliveMonitor({ unrefTimer: false });

  const shutdown = (signal) => {
    console.log(`[KeepAlive] Received ${signal}, shutting down monitor...`);
    monitor.stop();
    process.exit(0);
  };

  process.on("SIGINT", () => shutdown("SIGINT"));
  process.on("SIGTERM", () => shutdown("SIGTERM"));

  void monitor.start();
}

module.exports = {
  DEFAULT_BACKEND_URL,
  DEFAULT_HEALTH_PATH,
  DEFAULT_INTERVAL_MS,
  DEFAULT_TIMEOUT_MS,
  buildHealthUrl,
  resolveConfig,
  sendHealthRequest,
  createKeepAliveMonitor,
  shouldAutoStartInServer,
};
