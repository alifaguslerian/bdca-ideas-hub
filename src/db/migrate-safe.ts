import fs from "fs";
import path from "path";
import { Pool } from "pg";

function loadLocalEnv() {
  for (const filename of [".env.local", ".env"]) {
    const fullPath = path.resolve(process.cwd(), filename);
    if (!fs.existsSync(fullPath)) continue;
    const content = fs.readFileSync(fullPath, "utf8");
    for (const line of content.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("#")) continue;
      const eqIdx = trimmed.indexOf("=");
      if (eqIdx === -1) continue;
      const key = trimmed.slice(0, eqIdx).trim();
      const val = trimmed.slice(eqIdx + 1).trim().replace(/^["']|["']$/g, "");
      if (!process.env[key]) {
        process.env[key] = val;
      }
    }
  }
}

async function main() {
  loadLocalEnv();
  const databaseUrl = process.env.DATABASE_URL?.trim();
  if (!databaseUrl) {
    console.error("DATABASE_URL is empty in .env.local");
    process.exit(1);
  }

  const useSsl =
    !databaseUrl.toLowerCase().includes("localhost") &&
    !databaseUrl.toLowerCase().includes("127.0.0.1") &&
    !databaseUrl.toLowerCase().includes("sslmode=disable");

  const pool = new Pool({
    connectionString: databaseUrl,
    connectionTimeoutMillis: 12_000,
    ssl: useSsl ? { rejectUnauthorized: false } : undefined,
  });

  try {
    const existingRes = await pool.query<{ tablename: string }>(
      `SELECT tablename FROM pg_tables WHERE schemaname = 'public' ORDER BY tablename`
    );
    const existingTables = existingRes.rows.map((r) => r.tablename);
    console.log("EXISTING_PUBLIC_TABLES:", existingTables.join(", ") || "(none)");

    const sqlPath = path.resolve(
      process.cwd(),
      "drizzle/0000_init_bdca_ideas_hub.sql"
    );
    const migrationSql = fs.readFileSync(sqlPath, "utf8");
    await pool.query(migrationSql);
    console.log("SAFE_MIGRATION_APPLIED=True");

    const verifyRes = await pool.query<{ tablename: string; rowsecurity: boolean }>(
      `SELECT tablename, rowsecurity FROM pg_tables WHERE schemaname = 'public' AND tablename IN ('ideas', 'idea_votes', 'idea_comments') ORDER BY tablename`
    );
    console.log(
      "VERIFIED_TABLES_RLS:",
      verifyRes.rows.map((r) => `${r.tablename}(rls=${r.rowsecurity})`).join(", ")
    );

    const countRes = await pool.query<{ count: string }>(
      `SELECT count(*)::text AS count FROM ideas`
    );
    console.log("IDEAS_ROW_COUNT:", countRes.rows[0]?.count ?? "0");
  } finally {
    await pool.end();
  }
}

main().catch((err) => {
  console.error("MIGRATION_ERROR:", err instanceof Error ? err.message : err);
  process.exit(1);
});
