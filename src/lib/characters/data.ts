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

/** One thing a Z-Ability or ability can look for on a unit. */
const matchSchema = z.discriminatedUnion("kind", [
  z.strictObject({ kind: z.literal("tag"), value: text }),
  z.strictObject({ kind: z.literal("episode"), value: text }),
  z.strictObject({ kind: z.literal("element"), value: z.enum(ELEMENTS) }),
]);
export type Match = z.infer<typeof matchSchema>;

/** A unit is a target when every match in at least one group fits: OR of ANDs. */
const targetSchema = z.strictObject({
  anyOf: z.array(z.strictObject({ allOf: z.array(matchSchema).min(1) })).min(1),
});
export type Target = z.infer<typeof targetSchema>;

const conditionSchema = z.discriminatedUnion("type", [
  /** The holder is in battle slot 1. */
  z.strictObject({ type: z.literal("starter") }),
  z.strictObject({
    type: z.literal("position"),
    in: z.enum(["battle", "support"]),
  }),
  /** At least `min` party members other than the holder fit `match`. */
  z.strictObject({
    type: z.literal("ally_count"),
    match: matchSchema,
    min: z.int().min(1).max(5),
  }),
  /** Depends on the fight itself, so it can't be decided from the team. */
  z.strictObject({ type: z.literal("during_battle"), text }),
]);
export type Condition = z.infer<typeof conditionSchema>;

export const STATS = [
  "strike_attack",
  "blast_attack",
  "strike_defense",
  "blast_defense",
  "health",
] as const;
export type Stat = (typeof STATS)[number];

const percent = z.number().positive();

const effectBase = {
  /** Unique within the character. */
  id: z.string().regex(/^[a-z0-9-]+$/),
  stat: z.enum(STATS),
  /** Which recipients it reaches; null means all of them. */
  target: targetSchema.nullable(),
};

/**
 * An ability in a form the rules engine can evaluate (SPEC.md section 8). The
 * ability text stays the version players read. Z-Abilities always go to the
 * whole party, scale with the Z level and have no conditions.
 */
export const effectSchema = z.discriminatedUnion("source", [
  z.strictObject({
    ...effectBase,
    source: z.literal("z_ability"),
    recipients: z.literal("party"),
    amount: z.strictObject({
      I: percent,
      II: percent,
      III: percent,
      IV: percent,
    }),
    conditions: z.tuple([]),
  }),
  z.strictObject({
    ...effectBase,
    source: z.enum([
      "main_ability",
      "unique_ability",
      "trait",
      "special_skill",
    ]),
    recipients: z.enum(["self", "party", "battle_allies"]),
    amount: percent,
    /** All of them must hold. */
    conditions: z.array(conditionSchema),
  }),
]);
export type Effect = z.infer<typeof effectSchema>;

export const effectsSchema = z
  .array(effectSchema)
  .refine(
    (effects) => new Set(effects.map((e) => e.id)).size === effects.length,
    {
      message: "Effect ids must be unique within a character.",
    },
  );

/** One character as a data source produces it and the seed file stores it. */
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
  /**
   * Left out when nobody has structured the abilities yet. No default on
   * purpose: adding one would change the content_hash of every character.
   */
  effects: effectsSchema.optional(),
  imageUrl: z.url().nullable(),
  sourceUrl: z.url(),
  releasedAt: z.iso.date().nullable(),
});
export type CharacterInput = z.infer<typeof characterInputSchema>;
