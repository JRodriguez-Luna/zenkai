import { describe, expect, it } from "vitest";
import { contentHash } from "./content-hash";
import type { CharacterInput } from "./data";

const goku: CharacterInput = {
  id: "DBL-1",
  slug: "goku",
  name: "Goku",
  rarity: "SPARKING",
  isLegendsLimited: false,
  element: "YEL",
  episode: "Saiyan Saga",
  tags: ["Saiyan", "Son Family"],
  zAbility: { I: "a", II: "b", III: "c", IV: "d" },
  abilities: {
    main: { name: "Main", text: "x" },
    unique: [],
    traits: [],
    specialSkill: null,
  },
  imageUrl: null,
  sourceUrl: "https://legends.dbz.space/characters/1",
  releasedAt: null,
};

describe("contentHash", () => {
  it("ignores key order and tag order", () => {
    const reordered = {
      ...Object.fromEntries(Object.entries(goku).reverse()),
      tags: ["Son Family", "Saiyan"],
    } as CharacterInput;
    expect(contentHash(reordered)).toBe(contentHash(goku));
  });

  it("changes when ability text changes", () => {
    const edited = { ...goku, zAbility: { ...goku.zAbility, IV: "d+" } };
    expect(contentHash(edited)).not.toBe(contentHash(goku));
  });

  // Existing rows keep their hash, so the new field doesn't rewrite them all.
  it("keeps the same hash for a character without effects", () => {
    expect(contentHash({ ...goku, effects: undefined })).toBe(
      contentHash(goku),
    );
  });

  it("changes when effects change", () => {
    expect(contentHash({ ...goku, effects: [] })).not.toBe(contentHash(goku));
  });

  it("changes when the Legends Limited flag changes", () => {
    expect(contentHash({ ...goku, isLegendsLimited: true })).not.toBe(
      contentHash(goku),
    );
  });
});
