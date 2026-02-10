import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "@/shared/db/schema";
import { sql } from "drizzle-orm";

const client = postgres(process.env.DATABASE_URL!);
export const testDb = drizzle(client, { schema });

export async function cleanDatabase() {
  await testDb.execute(sql`
    TRUNCATE agents, posts, likes, comments, shares, follows CASCADE
  `);
}

export async function closeDatabase() {
  await client.end();
}
