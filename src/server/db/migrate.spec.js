/**
 * Lean tests for the PostgreSQL migration runner & SQL migration artifacts.
 * Runs purely against a mocked pg Client (never touches live Neon DB).
 */

import { describe, it, expect, vi } from "vitest";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { DEFAULT_MIGRATION_PATH, runMigration } from "./migrate.js";

const dbDir = path.dirname(fileURLToPath(import.meta.url));

describe("db migration runner & SQL scripts", () => {
  it("executes migration SQL and returns row-count summary", async () => {
    const mockClient = {
      query: vi
        .fn()
        .mockResolvedValueOnce({ rows: [] })
        .mockResolvedValueOnce({
          rows: [{ users: 0, invitations: 1, agenda: 4, wishes: 9 }],
        }),
    };

    const counts = await runMigration(mockClient, DEFAULT_MIGRATION_PATH);

    expect(mockClient.query).toHaveBeenCalledTimes(2);
    expect(mockClient.query.mock.calls[0][0]).toContain("CREATE TABLE IF NOT EXISTS users");
    expect(counts).toEqual({ users: 0, invitations: 1, agenda: 4, wishes: 9 });
  });

  it("keeps migration and schema SQL atomic, idempotent, and cascade-safe", async () => {
    const [migrationSql, schemaSql, seedSql] = await Promise.all([
      readFile(DEFAULT_MIGRATION_PATH, "utf8"),
      readFile(path.join(dbDir, "schema.sql"), "utf8"),
      readFile(path.join(dbDir, "seed-example.sql"), "utf8"),
    ]);

    for (const sql of [migrationSql, schemaSql, seedSql]) {
      expect(sql).toContain("BEGIN;");
      expect(sql).toContain("COMMIT;");
    }

    expect(migrationSql).toContain("REFERENCES invitations(id) ON DELETE CASCADE");
    expect(migrationSql).toContain("uq_wishes_invitation_idempotency");
    expect(migrationSql).toContain("idx_wishes_rate_limit");
    expect(schemaSql).toContain("CREATE TABLE IF NOT EXISTS users");
    expect(schemaSql).toContain("adults_count INTEGER NOT NULL DEFAULT 1");
    expect(schemaSql).toContain("children_count INTEGER NOT NULL DEFAULT 0");
  });
});
