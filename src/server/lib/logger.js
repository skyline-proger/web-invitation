/**
 * Structured request logging & error response helpers.
 * Never logs PII, request bodies, or secrets.
 */

import crypto from "node:crypto";

const isTestEnv = process.env.NODE_ENV === "test" || Boolean(process.env.VITEST);

function writeLog(level, payload) {
  if (isTestEnv && level === "info") {
    return;
  }
  const entry = JSON.stringify({
    timestamp: new Date().toISOString(),
    level,
    ...payload,
  });
  if (level === "error") {
    console.error(entry);
  } else if (level === "warn") {
    console.warn(entry);
  } else {
    console.log(entry);
  }
}

/**
 * Hono middleware attaching a correlationId and structured operation timing logs.
 */
export function requestObservability() {
  return async (c, next) => {
    const correlationId = c.req.header("x-request-id") || crypto.randomUUID();
    const startedAt = Date.now();
    const operation = `${c.req.method} ${c.req.path}`;

    c.set("correlationId", correlationId);
    c.header("X-Request-Id", correlationId);

    writeLog("info", {
      correlationId,
      operation,
      event: "request_started",
    });

    try {
      await next();

      const status = c.res?.status ?? 200;
      const level = status >= 500 ? "error" : status >= 400 ? "warn" : "info";
      writeLog(level, {
        correlationId,
        operation,
        event: "request_completed",
        status,
        durationMs: Date.now() - startedAt,
      });
    } catch (error) {
      writeLog("error", {
        correlationId,
        operation,
        event: "request_failed",
        durationMs: Date.now() - startedAt,
        error: error.message,
        code: error.code,
      });
      throw error;
    }
  };
}

/**
 * Log an internal operation error with correlation context (no PII/SQL exposure).
 */
export function logOperationError(c, operation, error, context = {}) {
  writeLog("error", {
    correlationId: c.get?.("correlationId"),
    operation,
    error: error?.message || "Unknown error",
    code: error?.code,
    ...context,
  });
}

/**
 * Consistent JSON error envelope compatible with existing frontend/tests.
 */
export function errorResponse(c, status, message, code) {
  const correlationId = c.get?.("correlationId");
  const body = {
    success: false,
    error: message,
    ...(code ? { code } : {}),
    ...(correlationId ? { correlationId } : {}),
  };
  return c.json(body, status);
}
