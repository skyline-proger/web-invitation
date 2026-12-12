/**
 * Lean tests for the PostgreSQL migration runner (`schema_migrations` tracking)
 * and SQL migration artifacts. Runs purely against a mocked pg Client.
 */

import { describe, it, expect, vi } from "vitest";
import { access, readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  DEFAULT_MIGRATION_PATH,
  MIGRATION_PATHS,
  runMigration,
} from "./migrate.js";
import { DEFAULT_DEMO_SEED_PATH, runDemoSeed } from "./seed-demo.js";

const dbDir = path.dirname(fileURLToPath(import.meta.url));

describe("db migration runner & SQL scripts", () => {
  it("tracks versions in schema_migrations, runs pending SQL files, and skips already-applied ones", async () => {
    const appliedVersions = new Set();
    const mockClient = {
      query: vi.fn(async (sql, params) => {
        if (sql.includes("SELECT version FROM schema_migrations")) {
          return {
            rows: [...appliedVersions].map((version) => ({ version })),
          };
        }
        if (sql.includes("INSERT INTO schema_migrations")) {
          appliedVersions.add(params[0]);
          return { rows: [] };
        }
        if (sql.includes("AS invitations")) {
          return {
            rows: [{ users: 0, invitations: 1, agenda: 4, wishes: 9 }],
          };
        }
        return { rows: [] };
      }),
    };

    // First run applies all registered migrations
    const firstRun = await runMigration(mockClient, MIGRATION_PATHS);

    expect(firstRun).toEqual({
      users: 0,
      invitations: 1,
      agenda: 4,
      wishes: 9,
      applied: [
        "002-saas-schema-refactor.sql",
        "003-stats-token.sql",
        "004-admin-login-attempts.sql",
      ],
      skipped: [],
    });

    // Verify bootstrap + each SQL file ran
    const executedSql = mockClient.query.mock.calls.map(([sql]) => sql);
    expect(
      executedSql.some((sql) =>
        sql.includes("CREATE TABLE IF NOT EXISTS schema_migrations"),
      ),
    ).toBe(true);
    expect(
      executedSql.some((sql) =>
        sql.includes("CREATE TABLE IF NOT EXISTS users"),
      ),
    ).toBe(true);
    expect(executedSql.some((sql) => sql.includes("stats_token"))).toBe(true);
    expect(
      executedSql.some((sql) => sql.includes("admin_login_attempts")),
    ).toBe(true);

    // Second run skips every recorded version cleanly
    mockClient.query.mockClear();
    const secondRun = await runMigration(mockClient, MIGRATION_PATHS);

    expect(secondRun.applied).toEqual([]);
    expect(secondRun.skipped).toEqual([
      "002-saas-schema-refactor.sql",
      "003-stats-token.sql",
      "004-admin-login-attempts.sql",
    ]);
    // Only bootstrap + SELECT schema_migrations + summary COUNT query
    expect(mockClient.query).toHaveBeenCalledTimes(3);
  });

  it("keeps migration and schema SQL atomic, idempotent, cascade-safe, and removes legacy 001", async () => {
    const [
      migrationSql,
      tokenMigrationSql,
      rateLimitMigrationSql,
      schemaSql,
      seedSql,
    ] = await Promise.all([
      readFile(DEFAULT_MIGRATION_PATH, "utf8"),
      readFile(MIGRATION_PATHS[1], "utf8"),
      readFile(MIGRATION_PATHS[2], "utf8"),
      readFile(path.join(dbDir, "schema.sql"), "utf8"),
      readFile(path.join(dbDir, "seed-example.sql"), "utf8"),
    ]);

    for (const sql of [
      migrationSql,
      tokenMigrationSql,
      rateLimitMigrationSql,
      schemaSql,
      seedSql,
    ]) {
      expect(sql).toContain("BEGIN;");
      expect(sql).toContain("COMMIT;");
    }

    expect(migrationSql).toContain("REFERENCES invitations(id) ON DELETE CASCADE");
    expect(migrationSql).toContain("uq_wishes_invitation_idempotency");
    expect(migrationSql).toContain("idx_wishes_rate_limit");
    expect(tokenMigrationSql).toContain("ADD COLUMN IF NOT EXISTS stats_token");
    expect(tokenMigrationSql).toContain(
      "replace(gen_random_uuid()::text, '-', '')",
    );
    expect(tokenMigrationSql).toContain("SET NOT NULL");
    expect(rateLimitMigrationSql).toContain(
      "CREATE TABLE IF NOT EXISTS admin_login_attempts",
    );
    expect(rateLimitMigrationSql).toContain(
      "idx_admin_login_attempts_hash_time",
    );
    expect(schemaSql).toContain("CREATE TABLE IF NOT EXISTS users");
    expect(schemaSql).toContain("stats_token TEXT NOT NULL");
    expect(schemaSql).toContain("CREATE TABLE IF NOT EXISTS schema_migrations");
    expect(schemaSql).toContain(
      "CREATE TABLE IF NOT EXISTS admin_login_attempts",
    );

    await expect(
      access(
        path.join(dbDir, "migrations", "001-add-unique-wish-constraint.sql"),
      ),
    ).rejects.toThrow();
  });

  it("executes idempotent demo seed SQL and returns demo summary", async () => {
    const mockClient = {
      query: vi
        .fn()
        .mockResolvedValueOnce({ rows: [] })
        .mockResolvedValueOnce({
          rows: [
            {
              uid: "demo",
              is_active: true,
              template_id: "classic-floral",
              agenda: 4,
              wishes: 0,
            },
          ],
        }),
    };

    const summary = await runDemoSeed(mockClient, DEFAULT_DEMO_SEED_PATH);

    expect(mockClient.query).toHaveBeenCalledTimes(2);
    expect(mockClient.query.mock.calls[0][0]).toContain("'demo-uzatu'");
    expect(mockClient.query.mock.calls[0][0]).toContain("'demo-sundet'");
    expect(summary).toEqual({
      uid: "demo",
      is_active: true,
      template_id: "classic-floral",
      agenda: 4,
      wishes: 0,
    });

    const demoSql = await readFile(DEFAULT_DEMO_SEED_PATH, "utf8");
    expect(demoSql).toContain("BEGIN;");
    expect(demoSql).toContain("COMMIT;");
    expect(demoSql).toContain("ON CONFLICT (uid) DO UPDATE");
    expect(demoSql).toContain("'classic-floral'");
    expect(demoSql).toContain("'kazakh-royal'");
    expect(demoSql).toContain("'minimal-editorial'");
    expect(demoSql).toContain("INSERT INTO wishes");
  });
});
