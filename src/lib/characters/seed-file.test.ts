import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { z } from "zod";
import { characterInputSchema, type CharacterInput } from "./data";

function read(file: string): unknown {
  return JSON.parse(
    readFileSync(new URL(`../../../data/${file}`, import.meta.url), "utf8"),
  );
}

const charactersSchema = z.array(characterInputSchema);

describe.each(["seed-characters.json", "test-characters.json"])(
  "data/%s",
  (file) => {
    const result = charactersSchema.safeParse(read(file));

    it("matches the character schema", () => {
      expect(result.error && z.prettifyError(result.error)).toBeUndefined();
    });

    it("has no duplicate ids or slugs", () => {
      const characters = result.data ?? [];
      expect(new Set(characters.map((c) => c.id)).size).toBe(characters.length);
      expect(new Set(characters.map((c) => c.slug)).size).toBe(
        characters.length,
      );
    });
  },
);

/** The text players read for an effect, one entry per amount. */
function amountsAndText(character: CharacterInput) {
  const { zAbility, abilities } = character;
  return (character.effects ?? []).flatMap((effect) => {
    if (effect.source === "z_ability") {
      return (["I", "II", "III", "IV"] as const).map((level) => ({
        amount: effect.amount[level],
        text: zAbility[level],
      }));
    }
    const text = {
      main_ability: abilities.main.text,
      unique_ability: abilities.unique.map((a) => a.text).join("\n"),
      trait: abilities.traits.map((a) => a.text).join("\n"),
      special_skill: abilities.specialSkill?.text ?? "",
    }[effect.source];
    return [{ amount: effect.amount, text }];
  });
}

describe("data/test-characters.json effects", () => {
  const characters = charactersSchema.parse(read("test-characters.json"));

  it("gives every character exactly one Z-Ability effect", () => {
    for (const c of characters) {
      const count = c.effects?.filter((e) => e.source === "z_ability").length;
      expect(count, c.id).toBe(1);
    }
  });

  // The engine reads `effects` and players read the text: they must agree.
  it("shows every effect amount in the matching ability text", () => {
    for (const c of characters) {
      for (const { amount, text } of amountsAndText(c)) {
        expect(text, c.id).toContain(`+${amount}%`);
      }
    }
  });
});
