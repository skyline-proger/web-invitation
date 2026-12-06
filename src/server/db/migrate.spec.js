/**
 * Lean tests for the PostgreSQL migration runner & SQL migration artifacts.
 * Runs purely against a mocked pg Client (never touches live Neon DB).
 */

import { describe, it, expect, vi } from "vitest";
import { readFile } from "node:fs/promises";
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
  it("executes all ordered migration SQL files and returns row-count summary", async () => {
    const mockClient = {
      query: vi
        .fn()
        .mockResolvedValueOnce({ rows: [] })
        .mockResolvedValueOnce({ rows: [] })
        .mockResolvedValueOnce({
          rows: [{ users: 0, invitations: 1, agenda: 4, wishes: 9 }],
        }),
    };

    const counts = await runMigration(mockClient, MIGRATION_PATHS);

    expect(mockClient.query).toHaveBeenCalledTimes(3);
    expect(mockClient.query.mock.calls[0][0]).toContain(
      "CREATE TABLE IF NOT EXISTS users",
    );
    expect(mockClient.query.mock.calls[1][0]).toContain("stats_token");
    expect(counts).toEqual({ users: 0, invitations: 1, agenda: 4, wishes: 9 });
  });

  it("keeps migration and schema SQL atomic, idempotent, and cascade-safe", async () => {
    const [migrationSql, tokenMigrationSql, schemaSql, seedSql] =
      await Promise.all([
        readFile(DEFAULT_MIGRATION_PATH, "utf8"),
        readFile(MIGRATION_PATHS[1], "utf8"),
        readFile(path.join(dbDir, "schema.sql"), "utf8"),
        readFile(path.join(dbDir, "seed-example.sql"), "utf8"),
      ]);

    for (const sql of [migrationSql, tokenMigrationSql, schemaSql, seedSql]) {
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
    expect(schemaSql).toContain("CREATE TABLE IF NOT EXISTS users");
    expect(schemaSql).toContain("stats_token TEXT NOT NULL");
    expect(schemaSql).toContain("adults_count INTEGER NOT NULL DEFAULT 1");
    expect(schemaSql).toContain("children_count INTEGER NOT NULL DEFAULT 0");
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
