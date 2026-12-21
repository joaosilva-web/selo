// Aplica as migrações em ./drizzle antes do build. Sem DATABASE_URL, só pula.
import { drizzle } from "drizzle-orm/postgres-js";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import postgres from "postgres";

// Migrações preferem a conexão direta (sem pooler), quando existir.
const url = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL;
if (!url) {
  console.log("[migrate] DATABASE_URL ausente, pulando migrações.");
  process.exit(0);
}

const client = postgres(url, { max: 1, prepare: false });
try {
  await migrate(drizzle(client), { migrationsFolder: "./drizzle" });
  console.log("[migrate] banco atualizado.");
} finally {
  await client.end();
}
