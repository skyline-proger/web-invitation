/**
 * Database connection helper
 * Supports Vercel/Node.js/Bun (process.env.DATABASE_URL) and Cloudflare Workers (Hyperdrive)
 */

/**
 * Get database client based on environment
 * @param {import('hono').Context} c - Hono context
 * @returns {Promise<import('pg').Pool>} Database pool
 */
export async function getDbClient(c) {
  // Check if running in Cloudflare Workers with Hyperdrive
  if (c?.env?.DB) {
    return c.env.DB;
  }

  // Get database URL from Hono context or Node.js/Bun process environment
  const dbUrl = c?.env?.DATABASE_URL || process.env.DATABASE_URL;

  if (dbUrl) {
    try {
      const pg = await import("pg");
      const { Pool } = pg.default || pg;

      const pool = new Pool({
        connectionString: dbUrl,
      });

      return pool;
    } catch (error) {
      console.error("Failed to create database connection:", error);
      throw new Error(
        "Database connection failed during Pool initialization. Check your DATABASE_URL.",
      );
    }
  }

  // Throw error if no database connection is available
  throw new Error(
    "No database connection available. Set DATABASE_URL in .env.local.",
  );
}
