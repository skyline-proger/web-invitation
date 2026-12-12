/**
 * Idempotent PostgreSQL migration runner for MyShaqyru.kz
 * Tracks applied migration versions in `schema_migrations`.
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
  path.join(__dirname, "migrations", "004-admin-login-attempts.sql"),
];
export const DEFAULT_MIGRATION_PATH = MIGRATION_PATHS[0];

const CREATE_SCHEMA_MIGRATIONS_SQL = `
  CREATE TABLE IF NOT EXISTS schema_migrations (
    version VARCHAR(255) PRIMARY KEY,
    applied_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
  )
`;

/**
 * Execute pending SQL migration files using an existing pg Client (testable without live DB).
 * Records each executed filename in `schema_migrations` so already-applied files are skipped.
 * @param {import('pg').Client} client
 * @param {string|string[]} [migrationPaths]
 * @returns {Promise<{users: number, invitations: number, agenda: number, wishes: number, applied: string[], skipped: string[]}>}
 */
export async function runMigration(
  client,
  migrationPaths = MIGRATION_PATHS,
) {
  const paths = Array.isArray(migrationPaths)
    ? migrationPaths
    : [migrationPaths];

  await client.query(CREATE_SCHEMA_MIGRATIONS_SQL);

  const existing = await client.query(
    "SELECT version FROM schema_migrations ORDER BY version ASC",
  );
  const appliedSet = new Set(
    (existing?.rows || []).map((row) => String(row.version)),
  );

  const applied = [];
  const skipped = [];

  for (const migrationPath of paths) {
    const version = path.basename(migrationPath);
    if (appliedSet.has(version)) {
      skipped.push(version);
      continue;
    }

    const sql = await readFile(migrationPath, "utf8");
    if (!sql.trim()) {
      throw new Error(`Migration file is empty: ${migrationPath}`);
    }

    await client.query(sql);
    await client.query(
      "INSERT INTO schema_migrations (version) VALUES ($1) ON CONFLICT (version) DO NOTHING",
      [version],
    );
    appliedSet.add(version);
    applied.push(version);
  }

  const summary = await client.query(`
    SELECT
      (SELECT COUNT(*)::int FROM users) AS users,
      (SELECT COUNT(*)::int FROM invitations) AS invitations,
      (SELECT COUNT(*)::int FROM agenda) AS agenda,
      (SELECT COUNT(*)::int FROM wishes) AS wishes
  `);

  return {
    ...summary.rows[0],
    applied,
    skipped,
  };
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
    const { applied, skipped, ...counts } = await runMigration(
      client,
      MIGRATION_PATHS,
    );

    console.log(
      JSON.stringify({
        level: "info",
        operation: "db_migrate",
        status: "completed",
        durationMs: Date.now() - startedAt,
        applied,
        skipped,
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
