import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { getAppConfig } from "@/lib/auth";
import * as schema from "./schema";

export type AppDatabase = NodePgDatabase<typeof schema>;

const globalForDb = globalThis as typeof globalThis & {
  __bdcaPgPool?: Pool;
  __bdcaDrizzleDb?: AppDatabase;
};

export function hasDatabaseConfigured(): boolean {
  return getAppConfig().databaseUrl.length > 0;
}

export function getDb(): AppDatabase | null {
  const { databaseUrl } = getAppConfig();
  if (!databaseUrl) return null;

  if (!globalForDb.__bdcaPgPool) {
    globalForDb.__bdcaPgPool = new Pool({
      connectionString: databaseUrl,
      max: 10,
      idleTimeoutMillis: 30_000,
      connectionTimeoutMillis: 5_000,
    });
  }

  if (!globalForDb.__bdcaDrizzleDb) {
    globalForDb.__bdcaDrizzleDb = drizzle(globalForDb.__bdcaPgPool, { schema });
  }

  return globalForDb.__bdcaDrizzleDb;
}
