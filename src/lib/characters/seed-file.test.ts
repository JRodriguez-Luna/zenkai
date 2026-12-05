import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { z } from "zod";
import { characterInputSchema } from "./data";

const raw: unknown = JSON.parse(
  readFileSync(
    new URL("../../../data/seed-characters.json", import.meta.url),
    "utf8",
  ),
);

describe("data/seed-characters.json", () => {
  const result = z.array(characterInputSchema).safeParse(raw);

  it("matches the character schema", () => {
    expect(result.error && z.prettifyError(result.error)).toBeUndefined();
  });

  it("has no duplicate ids or slugs", () => {
    const characters = result.data ?? [];
    expect(new Set(characters.map((c) => c.id)).size).toBe(characters.length);
    expect(new Set(characters.map((c) => c.slug)).size).toBe(characters.length);
  });
});
