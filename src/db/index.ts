import "server-only";
import { drizzle, type PostgresJsDatabase } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

let instance: PostgresJsDatabase<typeof schema> | undefined;

// Conexão preguiçosa: o build não precisa de DATABASE_URL.
export function db() {
  if (!instance) {
    const url = process.env.DATABASE_URL;
    if (!url) throw new Error("DATABASE_URL não configurada");
    const client = postgres(url, { prepare: false, max: 5 });
    instance = drizzle(client, { schema });
  }
  return instance;
}

export * from "./schema";
