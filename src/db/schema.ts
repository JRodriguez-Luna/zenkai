import * as p from "drizzle-orm/pg-core";
import { snakeCase } from "drizzle-orm/pg-core";
import {
  ELEMENTS,
  RARITIES,
  type Abilities,
  type Effect,
  type ZAbility,
} from "../lib/characters/data";

export const elementEnum = p.pgEnum("element", ELEMENTS);
export const rarityEnum = p.pgEnum("rarity", RARITIES);
export const tagKindEnum = p.pgEnum("tag_kind", ["tag", "episode", "element"]);
export const scrapeRunStatusEnum = p.pgEnum("scrape_run_status", [
  "running",
  "succeeded",
  "failed",
]);
export const userRoleEnum = p.pgEnum("user_role", ["player", "admin"]);
export const teamSideEnum = p.pgEnum("team_side", ["ally", "enemy"]);
export const teamPositionEnum = p.pgEnum("team_position", [
  "battle",
  "support",
]);

export const character = snakeCase.table("character", {
  id: p.text().primaryKey(),
  slug: p.text().notNull().unique(),
  name: p.text().notNull(),
  rarity: rarityEnum().notNull(),
  isLegendsLimited: p.boolean().notNull().default(false),
  element: elementEnum().notNull(),
  episode: p.text().notNull(),
  zAbility: p.jsonb().$type<ZAbility>().notNull(),
  abilities: p.jsonb().$type<Abilities>().notNull(),
  /** Structured abilities for the rules engine; null means not analyzed yet. */
  effects: p.jsonb().$type<Effect[]>(),
  imageUrl: p.text(),
  sourceUrl: p.text().notNull(),
  contentHash: p.text().notNull(),
  releasedAt: p.date({ mode: "string" }),
  updatedAt: p.timestamp({ withTimezone: true }).notNull().defaultNow(),
});

export const tag = snakeCase.table(
  "tag",
  {
    id: p.integer().primaryKey().generatedAlwaysAsIdentity(),
    kind: tagKindEnum().notNull(),
    name: p.text().notNull(),
  },
  (t) => [p.unique().on(t.kind, t.name)],
);

export const characterTag = snakeCase.table(
  "character_tag",
  {
    characterId: p
      .text()
      .notNull()
      .references(() => character.id, { onDelete: "cascade" }),
    tagId: p
      .integer()
      .notNull()
      .references(() => tag.id, { onDelete: "cascade" }),
  },
  (t) => [p.primaryKey({ columns: [t.characterId, t.tagId] })],
);

// Better Auth owns these four tables (SPEC section 7). The JS keys stay
// camelCase because the Drizzle adapter looks columns up by Better Auth's field
// names; snakeCase.table turns them into snake_case columns in Postgres.
export const user = snakeCase.table("user", {
  id: p.text().primaryKey(),
  name: p.text().notNull(),
  email: p.text().notNull().unique(),
  emailVerified: p.boolean().notNull().default(false),
  image: p.text(),
  role: userRoleEnum().notNull().default("player"),
  createdAt: p.timestamp({ withTimezone: true }).notNull().defaultNow(),
  updatedAt: p.timestamp({ withTimezone: true }).notNull().defaultNow(),
});

export const session = snakeCase.table(
  "session",
  {
    id: p.text().primaryKey(),
    userId: p
      .text()
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    token: p.text().notNull().unique(),
    expiresAt: p.timestamp({ withTimezone: true }).notNull(),
    ipAddress: p.text(),
    userAgent: p.text(),
    createdAt: p.timestamp({ withTimezone: true }).notNull().defaultNow(),
    updatedAt: p.timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [p.index("session_user_id_idx").on(t.userId)],
);

export const account = snakeCase.table(
  "account",
  {
    id: p.text().primaryKey(),
    userId: p
      .text()
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    providerId: p.text().notNull(),
    accountId: p.text().notNull(),
    password: p.text(),
    accessToken: p.text(),
    refreshToken: p.text(),
    idToken: p.text(),
    accessTokenExpiresAt: p.timestamp({ withTimezone: true }),
    refreshTokenExpiresAt: p.timestamp({ withTimezone: true }),
    scope: p.text(),
    createdAt: p.timestamp({ withTimezone: true }).notNull().defaultNow(),
    updatedAt: p.timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [p.index("account_user_id_idx").on(t.userId)],
);

export const verification = snakeCase.table("verification", {
  id: p.text().primaryKey(),
  identifier: p.text().notNull(),
  value: p.text().notNull(),
  expiresAt: p.timestamp({ withTimezone: true }).notNull(),
  createdAt: p.timestamp({ withTimezone: true }).notNull().defaultNow(),
  updatedAt: p.timestamp({ withTimezone: true }).notNull().defaultNow(),
});

export const team = snakeCase.table(
  "team",
  {
    id: p.integer().primaryKey().generatedAlwaysAsIdentity(),
    userId: p
      .text()
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    name: p.text().notNull(),
    leaderCharacterId: p
      .text()
      .notNull()
      .references(() => character.id),
    notes: p.text(),
    createdAt: p.timestamp({ withTimezone: true }).notNull().defaultNow(),
    updatedAt: p.timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [p.index("team_user_id_idx").on(t.userId)],
);

export const teamMember = snakeCase.table(
  "team_member",
  {
    teamId: p
      .integer()
      .notNull()
      .references(() => team.id, { onDelete: "cascade" }),
    side: teamSideEnum().notNull().default("ally"),
    slot: p.integer().notNull(),
    position: teamPositionEnum().notNull(),
    characterId: p
      .text()
      .notNull()
      .references(() => character.id),
    zAbilityLevel: p.integer().notNull(),
  },
  (t) => [p.primaryKey({ columns: [t.teamId, t.side, t.slot] })],
);

export const scrapeRun = snakeCase.table("scrape_run", {
  id: p.integer().primaryKey().generatedAlwaysAsIdentity(),
  startedAt: p.timestamp({ withTimezone: true }).notNull().defaultNow(),
  finishedAt: p.timestamp({ withTimezone: true }),
  status: scrapeRunStatusEnum().notNull().default("running"),
  addedCount: p.integer().notNull().default(0),
  updatedCount: p.integer().notNull().default(0),
  skippedCount: p.integer().notNull().default(0),
  error: p.text(),
});
