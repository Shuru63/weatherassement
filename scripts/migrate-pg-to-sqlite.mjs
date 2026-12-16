#!/usr/bin/env node
/**
 * PostgreSQL → SQLite data migration script.
 *
 * 1. Backs up every row of PostgreSQL `saved_locations` to scripts/backup-pg-saved_locations.json
 * 2. Migrates all rows into SQLite (via Prisma), preserving IDs, nulls and timestamps
 * 3. Verifies record counts and field-level integrity
 *
 * Usage:
 *   PG_DATABASE_URL=postgresql://... node scripts/migrate-pg-to-sqlite.mjs
 *   (DATABASE_URL must point at the SQLite file, e.g. "file:./dev.db")
 *
 * The PostgreSQL database is NEVER modified or deleted by this script.
 */
import { Pool } from "pg";
import { PrismaClient } from "@prisma/client";
import { writeFileSync, mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const PG_URL = process.env.PG_DATABASE_URL || process.env.POSTGRES_URL;
const BACKUP_PATH = `${__dirname}/backup-pg-saved_locations.json`;

if (!PG_URL) {
  console.error("ERROR: PG_DATABASE_URL (or POSTGRES_URL) is required — the source PostgreSQL connection string.");
  process.exit(1);
}

const pg = new Pool({ connectionString: PG_URL });
const prisma = new PrismaClient();

async function main() {
  console.log("=== PostgreSQL → SQLite Migration ===\n");

  // ---- 1. Backup + read from PostgreSQL (read-only) ----
  const { rows } = await pg.query(
    `SELECT id, name, country, latitude, longitude, timezone, created_at
       FROM saved_locations ORDER BY id ASC`
  );
  console.log(`[1/4] PostgreSQL backup: ${rows.length} row(s) read from saved_locations`);

  mkdirSync(__dirname, { recursive: true });
  writeFileSync(BACKUP_PATH, JSON.stringify({ exportedAt: new Date().toISOString(), table: "saved_locations", rows }, null, 2));
  console.log(`      Backup written to ${BACKUP_PATH}`);

  // ---- 2. Migrate into SQLite, preserving IDs ----
  let migrated = 0;
  for (const r of rows) {
    await prisma.savedLocation.upsert({
      where: { id: r.id },
      update: {
        name: r.name,
        country: r.country ?? null,
        latitude: Number(r.latitude),
        longitude: Number(r.longitude),
        timezone: r.timezone ?? "UTC",
        createdAt: new Date(r.created_at),
      },
      create: {
        id: r.id,
        name: r.name,
        country: r.country ?? null,
        latitude: Number(r.latitude),
        longitude: Number(r.longitude),
        timezone: r.timezone ?? "UTC",
        createdAt: new Date(r.created_at),
      },
    });
    migrated++;
  }
  console.log(`[2/4] SQLite migration: ${migrated} row(s) upserted (IDs preserved)`);

  // ---- 3. Verify counts ----
  const sqliteCount = await prisma.savedLocation.count();
  const pgCount = rows.length;
  console.log(`[3/4] Verification: PostgreSQL=${pgCount} rows, SQLite=${sqliteCount} rows`);
  if (sqliteCount < pgCount) {
    console.error(`ERROR: SQLite has fewer rows (${sqliteCount}) than PostgreSQL (${pgCount}). Migration FAILED.`);
    process.exit(1);
  }

  // ---- 4. Field-level integrity check ----
  let mismatches = 0;
  for (const r of rows) {
    const s = await prisma.savedLocation.findUnique({ where: { id: r.id } });
    if (!s) { console.error(`  MISSING id=${r.id} in SQLite`); mismatches++; continue; }
    const same =
      s.name === r.name &&
      (s.country ?? null) === (r.country ?? null) &&
      Math.abs(s.latitude - Number(r.latitude)) < 1e-9 &&
      Math.abs(s.longitude - Number(r.longitude)) < 1e-9 &&
      s.timezone === (r.timezone ?? "UTC") &&
      s.createdAt.getTime() === new Date(r.created_at).getTime();
    if (!same) { console.error(`  MISMATCH id=${r.id}`); mismatches++; }
  }
  console.log(`[4/4] Field-level check: ${mismatches} mismatch(es)`);
  if (mismatches > 0) { console.error("ERROR: Integrity check FAILED."); process.exit(1); }

  console.log("\n✅ Migration complete and verified. PostgreSQL database was not modified.");
}

main()
  .catch((e) => { console.error("Migration failed:", e); process.exit(1); })
  .finally(async () => { await pg.end(); await prisma.$disconnect(); });
