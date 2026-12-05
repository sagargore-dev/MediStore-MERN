const test = require("node:test");
const assert = require("node:assert/strict");
const http = require("node:http");
const express = require("express");

const {
  DEFAULT_BACKEND_URL,
  DEFAULT_INTERVAL_MS,
  buildHealthUrl,
  resolveConfig,
  createKeepAliveMonitor,
} = require("../utils/keepAlive");

function createSilentLogger() {
  const entries = { log: [], warn: [], error: [] };
  return {
    entries,
    log: (msg) => entries.log.push(msg),
    warn: (msg) => entries.warn.push(msg),
    error: (msg) => entries.error.push(msg),
  };
}

function listenServer(handler) {
  return new Promise((resolve) => {
    const server = http.createServer(handler);
    server.listen(0, "127.0.0.1", () => {
      const addr = server.address();
      resolve({
        server,
        baseUrl: `http://127.0.0.1:${addr.port}`,
        close: () => new Promise((done) => server.close(done)),
      });
    });
  });
}

test("resolveConfig defaults to Render backend URL and 10-minute interval", () => {
  const prevUrl = process.env.BACKEND_URL;
  const prevInterval = process.env.KEEP_ALIVE_INTERVAL_MS;
  delete process.env.BACKEND_URL;
  delete process.env.KEEP_ALIVE_INTERVAL_MS;

  try {
    const config = resolveConfig();
    assert.equal(config.healthUrl, `${DEFAULT_BACKEND_URL}/api/health`);
    assert.equal(config.intervalMs, 600000);
    assert.equal(DEFAULT_INTERVAL_MS, 10 * 60 * 1000);
  } finally {
    if (prevUrl !== undefined) process.env.BACKEND_URL = prevUrl;
    if (prevInterval !== undefined) process.env.KEEP_ALIVE_INTERVAL_MS = prevInterval;
  }
});

test("buildHealthUrl appends /api/health once and strips embedded credentials", () => {
  assert.equal(
    buildHealthUrl("https://secret:pass@medistore-mern.onrender.com/?token=abc"),
    "https://medistore-mern.onrender.com/api/health"
  );
  assert.equal(
    buildHealthUrl("https://medistore-mern.onrender.com/api/health"),
    "https://medistore-mern.onrender.com/api/health"
  );
});

test("monitor runs initial health check on start and logs status, responseTime, and timestamp", async () => {
  let healthHits = 0;
  const app = express();
  const logger = createSilentLogger();

  let monitor;
  app.use((req, res, next) => monitor.trackActivityMiddleware(req, res, next));
  app.get("/api/health", (_req, res) => {
    healthHits += 1;
    res.status(200).json({
      success: true,
      status: "ok",
      message: "MediStore API is healthy",
      database: "Connected",
      timestamp: new Date().toISOString(),
    });
  });

  const srv = await listenServer(app);
  monitor = createKeepAliveMonitor({
    backendUrl: srv.baseUrl,
    intervalMs: 5000,
    minIntervalMs: 100,
    logger,
  });

  try {
    const result = await monitor.start();
    assert.equal(result.ok, true);
    assert.equal(result.statusCode, 200);
    assert.equal(healthHits, 1);
    assert.ok(typeof result.responseTimeMs === "number");
    assert.ok(result.timestamp);

    const upLog = logger.entries.log.find((line) => line.includes("UP | status=200"));
    assert.ok(upLog, "Expected UP log entry with status=200");
    assert.match(upLog, /responseTime=\d+ms/);
  } finally {
    monitor.stop();
    await srv.close();
  }
});

test("monitor handles 500 errors, timeouts, and connection refused gracefully", async () => {
  const logger = createSilentLogger();

  // 1. Server 503 error
  const errSrv = await listenServer((_req, res) => {
    res.writeHead(503, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ success: false, status: "unavailable" }));
  });

  const errMonitor = createKeepAliveMonitor({
    backendUrl: errSrv.baseUrl,
    intervalMs: 60000,
    logger,
  });

  try {
    const errRes = await errMonitor.runCheck({ reason: "manual" });
    assert.equal(errRes.ok, false);
    assert.equal(errRes.statusCode, 503);
    assert.equal(errRes.status, "ERROR");
  } finally {
    errMonitor.stop();
    await errSrv.close();
  }

  // 2. Timeout
  const slowSrv = await listenServer((_req, res) => {
    setTimeout(() => {
      if (!res.writableEnded) {
        res.writeHead(200);
        res.end("ok");
      }
    }, 800);
  });

  const timeoutMonitor = createKeepAliveMonitor({
    backendUrl: slowSrv.baseUrl,
    intervalMs: 60000,
    timeoutMs: 500,
    logger,
  });

  try {
    const timeoutRes = await timeoutMonitor.runCheck({ reason: "manual" });
    assert.equal(timeoutRes.ok, false);
    assert.equal(timeoutRes.status, "TIMEOUT");
  } finally {
    timeoutMonitor.stop();
    await slowSrv.close();
  }

  // 3. Connection refused (closed port)
  const closedSrv = await listenServer((_req, res) => res.end("ok"));
  const closedUrl = closedSrv.baseUrl;
  await closedSrv.close();

  const downMonitor = createKeepAliveMonitor({
    backendUrl: closedUrl,
    intervalMs: 60000,
    logger,
  });

  try {
    const downRes = await downMonitor.runCheck({ reason: "manual" });
    assert.equal(downRes.ok, false);
    assert.ok(downRes.error);
  } finally {
    downMonitor.stop();
  }
});

test("monitor prevents overlapping requests when a check is in flight", async () => {
  const logger = createSilentLogger();
  let requestCount = 0;

  const slowSrv = await listenServer((_req, res) => {
    requestCount += 1;
    setTimeout(() => {
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ status: "ok" }));
    }, 250);
  });

  const monitor = createKeepAliveMonitor({
    backendUrl: slowSrv.baseUrl,
    intervalMs: 60000,
    timeoutMs: 2000,
    logger,
  });

  try {
    const firstPromise = monitor.runCheck({ reason: "manual" });
    const secondResult = await monitor.runCheck({ reason: "manual" });
    const firstResult = await firstPromise;

    assert.equal(secondResult.skipped, true);
    assert.equal(secondResult.reason, "in_flight");
    assert.equal(firstResult.ok, true);
    assert.equal(requestCount, 1);
  } finally {
    monitor.stop();
    await slowSrv.close();
  }
});

test("monitor skips unnecessary scheduled checks when server is already responding to traffic", async () => {
  const logger = createSilentLogger();
  let healthHits = 0;

  const app = express();
  let monitor;
  app.use((req, res, next) => monitor.trackActivityMiddleware(req, res, next));
  app.get("/api/ping", (_req, res) => res.status(200).json({ ok: true }));
  app.get("/api/health", (_req, res) => {
    healthHits += 1;
    res.status(200).json({ status: "ok" });
  });

  const srv = await listenServer(app);
  monitor = createKeepAliveMonitor({
    backendUrl: srv.baseUrl,
    intervalMs: 5000,
    minIntervalMs: 100,
    logger,
  });

  try {
    // Initial check runs at startup
    await monitor.start();
    assert.equal(healthHits, 1);

    // Simulate real client traffic hitting /api/ping
    await new Promise((resolve, reject) => {
      http.get(`${srv.baseUrl}/api/ping`, (res) => {
        res.resume();
        res.on("end", resolve);
      }).on("error", reject);
    });

    // Scheduled interval tick shortly after real traffic should skip
    const intervalRes = await monitor.runCheck({ reason: "interval" });
    assert.equal(intervalRes.skipped, true);
    assert.equal(intervalRes.reason, "recent_activity");
    assert.equal(healthHits, 1);
  } finally {
    monitor.stop();
    await srv.close();
  }
});
