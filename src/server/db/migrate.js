/**
 * Idempotent PostgreSQL migration runner for MyShaqyru.kz
 * Usage: bun run db:migrate
 */

import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import pg from "pg";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const MIGRATION_PATHS = [
  path.join(__dirname, "migrations", "002-saas-schema-refactor.sql"),
  path.join(__dirname, "migrations", "003-stats-token.sql"),
];
export const DEFAULT_MIGRATION_PATH = MIGRATION_PATHS[0];

/**
 * Execute one or more SQL migration files using an existing pg Client (testable without live DB).
 * @param {import('pg').Client} client
 * @param {string|string[]} [migrationPaths]
 * @returns {Promise<{users: number, invitations: number, agenda: number, wishes: number}>}
 */
export async function runMigration(
  client,
  migrationPaths = MIGRATION_PATHS,
) {
  const paths = Array.isArray(migrationPaths)
    ? migrationPaths
    : [migrationPaths];

  for (const migrationPath of paths) {
    const sql = await readFile(migrationPath, "utf8");
    if (!sql.trim()) {
      throw new Error(`Migration file is empty: ${migrationPath}`);
    }

    await client.query(sql);
  }

  const summary = await client.query(`
    SELECT
      (SELECT COUNT(*)::int FROM users) AS users,
      (SELECT COUNT(*)::int FROM invitations) AS invitations,
      (SELECT COUNT(*)::int FROM agenda) AS agenda,
      (SELECT COUNT(*)::int FROM wishes) AS wishes
  `);

  return summary.rows[0];
}

async function main() {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    console.error(
      JSON.stringify({
        level: "error",
        operation: "db_migrate",
        error: "DATABASE_URL is required (set in .env.local or environment)",
      }),
    );
    process.exit(1);
  }

  const { Client } = pg;
  const client = new Client({
    connectionString: databaseUrl,
    connectionTimeoutMillis: 15_000,
  });

  const startedAt = Date.now();
  try {
    console.log(
      JSON.stringify({
        level: "info",
        operation: "db_migrate",
        status: "started",
        migrations: MIGRATION_PATHS.map((p) => path.basename(p)),
      }),
    );

    await client.connect();
    const counts = await runMigration(client, MIGRATION_PATHS);

    console.log(
      JSON.stringify({
        level: "info",
        operation: "db_migrate",
        status: "completed",
        durationMs: Date.now() - startedAt,
        counts,
      }),
    );
  } catch (error) {
    console.error(
      JSON.stringify({
        level: "error",
        operation: "db_migrate",
        status: "failed",
        durationMs: Date.now() - startedAt,
        error: error.message,
      }),
    );
    process.exitCode = 1;
  } finally {
    await client.end().catch(() => {});
  }
}

const isDirectExecution =
  process.argv[1] &&
  path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));

if (isDirectExecution) {
  await main();
}
