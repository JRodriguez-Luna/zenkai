import * as p from "drizzle-orm/pg-core";
import { snakeCase } from "drizzle-orm/pg-core";
import {
  ELEMENTS,
  RARITIES,
  type Abilities,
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
