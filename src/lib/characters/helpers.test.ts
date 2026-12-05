import { describe, expect, it } from "vitest";
import { parseCharacterFilters } from "./filters";
import { initials } from "./initials";

describe("initials", () => {
  it.each([
    ["Super Saiyan Goku", "SG"],
    ["Gohan (Youth)", "GY"],
    ["Future Trunks", "FT"],
    ["Nappa", "NA"],
    ["", ""],
  ])("%s → %s", (name, expected) => {
    expect(initials(name)).toBe(expected);
  });
});

describe("parseCharacterFilters", () => {
  it("keeps valid filters", () => {
    expect(
      parseCharacterFilters({
        q: " goku ",
        tag: "Saiyan",
        episode: "Saiyan Saga",
        element: "YEL",
        rarity: "ULTRA",
        ll: "1",
      }),
    ).toEqual({
      q: "goku",
      tag: "Saiyan",
      episode: "Saiyan Saga",
      element: "YEL",
      rarity: "ULTRA",
      ll: true,
    });
  });

  it("drops invalid or empty values instead of failing", () => {
    expect(
      parseCharacterFilters({
        q: "",
        element: "ORANGE",
        rarity: "LEGENDS_LIMITED",
        ll: "yes",
        tag: "x".repeat(61),
      }),
    ).toEqual({
      q: undefined,
      tag: undefined,
      episode: undefined,
      element: undefined,
      rarity: undefined,
      ll: false,
    });
  });

  it("uses the first value when a param repeats", () => {
    const filters = parseCharacterFilters({ element: ["BLU", "RED"] });
    expect(filters.element).toBe("BLU");
  });
});
