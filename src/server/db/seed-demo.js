/**
 * Idempotent Demo Invitation Seed Runner for MyShaqyru.kz
 * Usage: bun run db:seed:demo
 */

import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import pg from "pg";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const DEFAULT_DEMO_SEED_PATH = path.join(__dirname, "seed-demo.sql");

/**
 * Execute the idempotent demo seed SQL using an existing pg Client (testable without live DB).
 * @param {import('pg').Client} client
 * @param {string} [seedPath]
 * @returns {Promise<{uid: string, is_active: boolean, template_id: string, agenda: number, wishes: number}>}
 */
export async function runDemoSeed(client, seedPath = DEFAULT_DEMO_SEED_PATH) {
  const sql = await readFile(seedPath, "utf8");
  if (!sql.trim()) {
    throw new Error(`Demo seed file is empty: ${seedPath}`);
  }

  await client.query(sql);

  const summary = await client.query(`
    SELECT
      i.uid,
      i.is_active,
      i.template_id,
      (SELECT COUNT(*)::int FROM agenda a WHERE a.invitation_id = i.id) AS agenda,
      (SELECT COUNT(*)::int FROM wishes w WHERE w.invitation_id = i.id) AS wishes
    FROM invitations i
    WHERE i.uid = 'demo'
    LIMIT 1
  `);

  return summary.rows[0] || null;
}

async function main() {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    console.error(
      JSON.stringify({
        level: "error",
        operation: "db_seed_demo",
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
        operation: "db_seed_demo",
        status: "started",
        seed: path.basename(DEFAULT_DEMO_SEED_PATH),
      }),
    );

    await client.connect();
    const result = await runDemoSeed(client, DEFAULT_DEMO_SEED_PATH);

    console.log(
      JSON.stringify({
        level: "info",
        operation: "db_seed_demo",
        status: "completed",
        durationMs: Date.now() - startedAt,
        demo: result,
      }),
    );
  } catch (error) {
    console.error(
      JSON.stringify({
        level: "error",
        operation: "db_seed_demo",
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
