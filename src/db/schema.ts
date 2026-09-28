import * as p from "drizzle-orm/pg-core";

//  Alternative:
// import { snakeCase, camelCase } from 'drizzle-orm/pg-core'

// export const users = snakeCase.table("users", {})

export const usersTable = p.pgTable("users", {
  id: p.integer().primaryKey().generatedAlwaysAsIdentity(),
  name: p.varchar({ length: 255 }).notNull(),
  age: p.integer().notNull(),
  email: p.varchar({ length: 255 }).notNull().unique(),
});
