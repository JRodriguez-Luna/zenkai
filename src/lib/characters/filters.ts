import { z } from "zod";
import { ELEMENTS, RARITIES } from "./data";

type RawParams = Record<string, string | string[] | undefined>;

// URL values are untrusted: take the first if repeated, drop anything invalid.
const param = <T extends z.ZodType>(schema: T) =>
  z
    .preprocess(
      (v) => (Array.isArray(v) ? v[0] : v) || undefined,
      schema.optional(),
    )
    .catch(undefined);

const characterFiltersSchema = z.object({
  q: param(z.string().trim().min(1).max(50)),
  tag: param(z.string().trim().min(1).max(60)),
  episode: param(z.string().trim().min(1).max(60)),
  element: param(z.enum(ELEMENTS)),
  rarity: param(z.enum(RARITIES)),
  ll: z.preprocess((v) => (Array.isArray(v) ? v[0] : v) === "1", z.boolean()),
});

export type CharacterFilters = z.infer<typeof characterFiltersSchema>;

export function parseCharacterFilters(params: RawParams): CharacterFilters {
  return characterFiltersSchema.parse(params);
}
