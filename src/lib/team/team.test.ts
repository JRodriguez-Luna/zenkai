import { describe, expect, it } from "vitest";
import {
  EMPTY_TEAM,
  completeTeamSchema,
  teamProblem,
  teamReducer,
  type CharacterSummary,
  type Team,
  type TeamAction,
} from "./team";

const unit = (n: number): CharacterSummary => ({
  id: `DBL-${n}`,
  slug: `unit-${n}`,
  name: `Unit ${n}`,
  element: "RED",
  rarity: "SPARKING",
  isLegendsLimited: false,
});

const run = (...actions: TeamAction[]) =>
  actions.reduce(teamReducer, EMPTY_TEAM);
const addAll = (...ns: number[]) =>
  run(...ns.map((n) => ({ type: "add", character: unit(n) }) as const));
const ids = (team: Team) => team.slots.map((u) => u?.id ?? null);

describe("teamReducer", () => {
  it("fills battle slots in order, then support, with Z IV by default", () => {
    const team = addAll(1, 2, 3, 4);
    expect(ids(team)).toEqual(["DBL-1", "DBL-2", "DBL-3", "DBL-4", null, null]);
    expect(team.slots.every((u) => u === null || u.z === 4)).toBe(true);
  });

  it("makes the first unit added the leader", () => {
    expect(addAll(1, 2).leaderId).toBe("DBL-1");
  });

  it("ignores a unit that is already in the team", () => {
    const team = addAll(1, 2);
    expect(teamReducer(team, { type: "add", character: unit(1) })).toBe(team);
  });

  it("ignores a 7th unit", () => {
    const full = addAll(1, 2, 3, 4, 5, 6);
    expect(teamReducer(full, { type: "add", character: unit(7) })).toBe(full);
  });

  it("refills the first empty slot after a removal", () => {
    const team = teamReducer(
      teamReducer(addAll(1, 2, 3), { type: "remove", id: "DBL-2" }),
      { type: "add", character: unit(9) },
    );
    expect(ids(team).slice(0, 3)).toEqual(["DBL-1", "DBL-9", "DBL-3"]);
  });

  it("passes the leader to the next unit in slot order when the leader is removed", () => {
    const team = teamReducer(addAll(1, 2, 3), { type: "remove", id: "DBL-1" });
    expect(team.leaderId).toBe("DBL-2");
  });

  it("has no leader once the last unit is removed", () => {
    const team = teamReducer(addAll(1), { type: "remove", id: "DBL-1" });
    expect(team).toEqual(EMPTY_TEAM);
  });

  it("lets any of the 6 slots be leader, including support", () => {
    const team = teamReducer(addAll(1, 2, 3, 4, 5, 6), {
      type: "makeLeader",
      id: "DBL-6",
    });
    expect(team.leaderId).toBe("DBL-6");
  });

  it("ignores making a unit leader that isn't in the team", () => {
    const team = addAll(1);
    expect(
      teamReducer(team, { type: "makeLeader", id: "DBL-9" }).leaderId,
    ).toBe("DBL-1");
  });

  it("swaps battle and support slots and the leader stays on the same unit", () => {
    const team = teamReducer(addAll(1, 2, 3, 4), {
      type: "swap",
      from: 0,
      to: 4,
    });
    expect(ids(team)).toEqual([null, "DBL-2", "DBL-3", "DBL-4", "DBL-1", null]);
    expect(team.leaderId).toBe("DBL-1");
  });

  it("sets one unit's Z level", () => {
    const team = teamReducer(addAll(1, 2), { type: "setZ", id: "DBL-2", z: 2 });
    expect(team.slots.map((u) => u?.z ?? null)).toEqual([
      4,
      2,
      null,
      null,
      null,
      null,
    ]);
  });

  it("drops repeated units and fixes the leader when loading", () => {
    const [a, b] = [
      { ...unit(1), z: 4 as const },
      { ...unit(2), z: 3 as const },
    ];
    const team = teamReducer(EMPTY_TEAM, {
      type: "load",
      team: { slots: [a, a, b, null, null, null], leaderId: "DBL-9" },
    });
    expect(ids(team)).toEqual(["DBL-1", null, "DBL-2", null, null, null]);
    expect(team.leaderId).toBe("DBL-1");
  });
});

describe("completeTeamSchema", () => {
  it("accepts 6 different units with a leader among them", () => {
    expect(completeTeamSchema.safeParse(addAll(1, 2, 3, 4, 5, 6)).success).toBe(
      true,
    );
  });

  it("explains what's missing", () => {
    expect(teamProblem(addAll(1, 2, 3, 4, 5))).toBe(
      "Add a 6th unit to analyze.",
    );
    expect(teamProblem(addAll(1, 2, 3))).toBe("Add 3 more units to analyze.");
    expect(teamProblem(addAll(1, 2, 3, 4, 5, 6))).toBeNull();
  });

  it("rejects a repeated unit and a leader outside the team", () => {
    const full = addAll(1, 2, 3, 4, 5, 6);
    const repeated = {
      ...full,
      slots: full.slots.with(5, full.slots[0]),
    } as Team;
    expect(completeTeamSchema.safeParse(repeated).success).toBe(false);
    expect(
      completeTeamSchema.safeParse({ ...full, leaderId: "DBL-9" }).success,
    ).toBe(false);
  });
});
