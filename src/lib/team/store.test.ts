import { describe, expect, it } from "vitest";
import { readStoredTeam } from "./store";
import { EMPTY_TEAM } from "./team";

const goku = {
  id: "DBL-1",
  slug: "goku",
  name: "Goku",
  element: "YEL",
  rarity: "SPARKING",
  isLegendsLimited: false,
  z: 4,
};

describe("readStoredTeam", () => {
  it("reads a stored team", () => {
    const stored = {
      slots: [goku, null, null, null, null, null],
      leaderId: "DBL-1",
    };
    expect(readStoredTeam(JSON.stringify(stored))).toEqual(stored);
  });

  it.each([
    ["nothing stored", null],
    ["broken JSON", "{not json"],
    ["an old shape", JSON.stringify({ battle: [], support: [] })],
    [
      "a bad Z level",
      JSON.stringify({
        slots: [{ ...goku, z: 5 }, null, null, null, null, null],
        leaderId: null,
      }),
    ],
  ])("returns an empty team for %s", (_, raw) => {
    expect(readStoredTeam(raw)).toEqual(EMPTY_TEAM);
  });

  it("repairs a missing leader", () => {
    const stored = {
      slots: [goku, null, null, null, null, null],
      leaderId: null,
    };
    expect(readStoredTeam(JSON.stringify(stored)).leaderId).toBe("DBL-1");
  });
});
