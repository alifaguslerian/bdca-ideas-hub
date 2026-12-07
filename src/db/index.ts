import dns from "dns";
import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { getAppConfig } from "@/lib/auth";
import * as schema from "./schema";

// Prevent intermittent IPv6-first DNS lookup timeouts (EAI_AGAIN) on Windows/Node
try {
  dns.setDefaultResultOrder("ipv4first");
} catch {
  // Ignore on runtimes that do not support setDefaultResultOrder
}

export type AppDatabase = NodePgDatabase<typeof schema>;

const globalForDb = globalThis as typeof globalThis & {
  __bdcaPgPool?: Pool;
  __bdcaDrizzleDb?: AppDatabase;
};

export function hasDatabaseConfigured(): boolean {
  return getAppConfig().databaseUrl.length > 0;
}

function shouldUseSsl(connectionString: string): boolean {
  const lower = connectionString.toLowerCase();
  if (lower.includes("sslmode=disable")) return false;
  if (lower.includes("localhost") || lower.includes("127.0.0.1")) return false;
  return true;
}

export function getDb(): AppDatabase | null {
  const { databaseUrl } = getAppConfig();
  if (!databaseUrl) return null;

  if (!globalForDb.__bdcaPgPool) {
    globalForDb.__bdcaPgPool = new Pool({
      connectionString: databaseUrl,
      // Conservative pool size for serverless (Vercel) + Supabase Free Tier
      max: process.env.NODE_ENV === "production" ? 3 : 5,
      idleTimeoutMillis: 20_000,
      connectionTimeoutMillis: 10_000,
      allowExitOnIdle: true,
      ssl: shouldUseSsl(databaseUrl) ? { rejectUnauthorized: false } : undefined,
    });
  }

  if (!globalForDb.__bdcaDrizzleDb) {
    globalForDb.__bdcaDrizzleDb = drizzle(globalForDb.__bdcaPgPool, { schema });
  }

  return globalForDb.__bdcaDrizzleDb;
}
