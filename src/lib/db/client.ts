import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import * as schema from "./schema";

/**
 * Creates a Neon HTTP client and wraps it with Drizzle ORM.
 * This is designed for serverless environments (Next.js API routes).
 */
function createDatabaseClient() {
  const databaseUrl = process.env.DATABASE_URL;

  if (!databaseUrl) {
    throw new Error(
      "DATABASE_URL is not defined. Please set it in your .env file."
    );
  }

  const sql = neon(databaseUrl);
  return drizzle(sql, { schema });
}

/** Singleton database client for the application. */
export const db = createDatabaseClient();

export type Database = typeof db;
