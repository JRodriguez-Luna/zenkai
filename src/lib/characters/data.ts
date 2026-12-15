import { z } from "zod";

export const ELEMENTS = [
  "RED",
  "YEL",
  "PUR",
  "GRN",
  "BLU",
  "LGT",
  "DRK",
] as const;
export type Element = (typeof ELEMENTS)[number];

export const RARITIES = ["HERO", "EXTREME", "SPARKING", "ULTRA"] as const;
export type Rarity = (typeof RARITIES)[number];

const text = z.string().trim().min(1);

/** The game's unit code, e.g. "DBL09-01S". URL-safe and dot-free: team URLs join IDs with ".". */
export const characterIdSchema = z.string().regex(/^[A-Za-z0-9_-]+$/);

const abilitySchema = z.strictObject({ name: text, text });

export const zAbilitySchema = z.strictObject({
  I: text,
  II: text,
  III: text,
  IV: text,
});
export type ZAbility = z.infer<typeof zAbilitySchema>;

export const abilitiesSchema = z.strictObject({
  main: abilitySchema,
  unique: z.array(abilitySchema),
  traits: z.array(abilitySchema),
  specialSkill: abilitySchema.nullable(),
});
export type Abilities = z.infer<typeof abilitiesSchema>;

/** One character as the scraper produces it and the seed file stores it. */
export const characterInputSchema = z.strictObject({
  id: characterIdSchema,
  slug: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  name: text,
  rarity: z.enum(RARITIES),
  isLegendsLimited: z.boolean().default(false),
  element: z.enum(ELEMENTS),
  episode: text,
  tags: z.array(text),
  zAbility: zAbilitySchema,
  abilities: abilitiesSchema,
  imageUrl: z.url().nullable(),
  sourceUrl: z.url(),
  releasedAt: z.iso.date().nullable(),
});
export type CharacterInput = z.infer<typeof characterInputSchema>;
