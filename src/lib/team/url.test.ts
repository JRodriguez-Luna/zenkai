import { describe, expect, it } from "vitest";
import { EMPTY_TEAM, teamReducer, type CharacterSummary } from "./team";
import { decodeTeamParams, encodeTeam, teamFromDecoded } from "./url";

const unit = (id: string): CharacterSummary => ({
  id,
  slug: id.toLowerCase(),
  name: id,
  element: "BLU",
  rarity: "ULTRA",
  isLegendsLimited: false,
});
const roster = ["DBL09-01S", "DBL20-05S", "DBL01-02E", "DBL03-04U"].map(unit);

describe("encodeTeam", () => {
  it("writes IDs by slot, Z digits and the leader slot", () => {
    let team = EMPTY_TEAM;
    for (const c of roster.slice(0, 3))
      team = teamReducer(team, { type: "add", character: c });
    team = teamReducer(team, { type: "swap", from: 2, to: 3 });
    team = teamReducer(team, { type: "setZ", id: "DBL20-05S", z: 3 });
    team = teamReducer(team, { type: "makeLeader", id: "DBL01-02E" });
    expect(encodeTeam(team)).toEqual({
      b: "DBL09-01S.DBL20-05S.",
      s: "DBL01-02E..",
      z: "434444",
      lead: "4",
    });
  });

  it("writes nothing for an empty team", () => {
    expect(encodeTeam(EMPTY_TEAM)).toEqual({});
  });

  it("round-trips through decode", () => {
    let team = EMPTY_TEAM;
    for (const c of roster)
      team = teamReducer(team, { type: "add", character: c });
    team = teamReducer(team, { type: "makeLeader", id: "DBL03-04U" });
    const decoded = decodeTeamParams(encodeTeam(team));
    expect(decoded && teamFromDecoded(decoded, roster)).toEqual(team);
  });
});

describe("decodeTeamParams", () => {
  it("returns null when the URL has no team", () => {
    expect(decodeTeamParams({ q: "goku" })).toBeNull();
  });

  it("drops bad IDs and repeats, and defaults bad Z digits to IV", () => {
    expect(
      decodeTeamParams({
        b: "DBL09-01S.bad id!.DBL09-01S.extra",
        s: "..DBL20-05S",
        z: "1x9",
        lead: "3",
      }),
    ).toEqual({
      ids: ["DBL09-01S", null, null, null, null, "DBL20-05S"],
      z: [1, 4, 4, 4, 4, 4],
      leaderSlot: 2,
    });
  });

  it("ignores a leader outside 1–6", () => {
    expect(
      decodeTeamParams({ b: "DBL09-01S", lead: "7" })?.leaderSlot,
    ).toBeNull();
  });
});

describe("teamFromDecoded", () => {
  it("leaves unknown IDs empty and falls back to the first unit as leader", () => {
    const decoded = decodeTeamParams({ b: "NOPE-1.DBL20-05S", lead: "1" })!;
    const team = teamFromDecoded(decoded, roster);
    expect(team.slots.map((u) => u?.id ?? null)).toEqual([
      null,
      "DBL20-05S",
      null,
      null,
      null,
      null,
    ]);
    expect(team.leaderId).toBe("DBL20-05S");
  });
});
