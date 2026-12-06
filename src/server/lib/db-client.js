/**
 * Database connection helper
 * Reuses a cached pg.Pool per connection string across warm serverless
 * invocations and local Bun/Node requests to prevent connection leaks.
 */

const poolCache = new Map();

const DEFAULT_POOL_CONFIG = {
  max: 5,
  idleTimeoutMillis: 10_000,
  connectionTimeoutMillis: 10_000,
};

/**
 * Get database pool based on environment.
 * @param {import('hono').Context} c - Hono context
 * @returns {Promise<import('pg').Pool>} Database pool
 */
export async function getDbClient(c) {
  // Support injected test/mock pools or platform bindings
  if (c?.env?.DB) {
    return c.env.DB;
  }

  const dbUrl = c?.env?.DATABASE_URL || process.env.DATABASE_URL;
  if (!dbUrl) {
    throw new Error(
      "No database connection available. Set DATABASE_URL in .env.local.",
    );
  }

  if (poolCache.has(dbUrl)) {
    return poolCache.get(dbUrl);
  }

  try {
    const pg = await import("pg");
    const { Pool } = pg.default || pg;

    const pool = new Pool({
      connectionString: dbUrl,
      ...DEFAULT_POOL_CONFIG,
    });

    pool.on("error", (err) => {
      console.error(
        JSON.stringify({
          level: "error",
          operation: "db_pool_idle_error",
          error: err.message,
          code: err.code,
        }),
      );
    });

    poolCache.set(dbUrl, pool);
    return pool;
  } catch (error) {
    console.error(
      JSON.stringify({
        level: "error",
        operation: "db_pool_init_failed",
        error: error.message,
      }),
    );
    throw new Error(
      "Database connection failed during Pool initialization. Check your DATABASE_URL.",
    );
  }
}

/**
 * Gracefully close all cached database pools (shutdown / test teardown).
 */
export async function closeAllPools() {
  const closers = [];
  for (const [key, pool] of poolCache.entries()) {
    poolCache.delete(key);
    if (typeof pool.end === "function") {
      closers.push(pool.end().catch(() => {}));
    }
  }
  await Promise.all(closers);
}
