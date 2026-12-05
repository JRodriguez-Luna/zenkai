import "server-only";
import { drizzle } from "drizzle-orm/node-postgres";
import { relations } from "./relations";

const url = process.env.DATABASE_URL;
if (!url) {
  throw new Error("DATABASE_URL is not set. Copy .env.example to .env.local.");
}

export const db = drizzle(url, { relations });
