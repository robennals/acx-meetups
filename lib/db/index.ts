import { drizzle, type LibSQLDatabase } from "drizzle-orm/libsql";
import { createClient } from "@libsql/client";
import { isDbConfigured } from "../env";
import * as schema from "./schema";

export { schema };
export { isDbConfigured };

let cached: LibSQLDatabase<typeof schema> | null = null;

/**
 * Returns the Drizzle/Turso client, or null when no database is configured.
 * Callers must handle null so the app degrades gracefully without a DB.
 */
export function getDb(): LibSQLDatabase<typeof schema> | null {
  if (!isDbConfigured) return null;
  if (!cached) {
    const client = createClient({
      url: process.env.TURSO_DATABASE_URL!,
      authToken: process.env.TURSO_AUTH_TOKEN,
    });
    cached = drizzle(client, { schema });
  }
  return cached;
}
