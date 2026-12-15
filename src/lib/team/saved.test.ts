import { describe, expect, it } from "vitest";
import {
  SIGN_IN_REQUIRED,
  TEAM_NAME_MAX,
  TEAM_NOT_FOUND,
  authorizeTeam,
  checkTeamAccess,
  deleteTeamInputSchema,
  renameTeamInputSchema,
  savedTeamInputSchema,
  teamFromSavedMembers,
  teamLeaderId,
  teamMemberRows,
  teamNameSchema,
  updateTeamInputSchema,
  type SavedMember,
} from "./saved";
import { completeTeamSchema, type CharacterSummary, type Team } from "./team";

const unit = (n: number): CharacterSummary => ({
  id: `DBL-${n}`,
  slug: `unit-${n}`,
  name: `Unit ${n}`,
  element: "RED",
  rarity: "SPARKING",
  isLegendsLimited: false,
});

const completeTeam = (z: number[] = [4, 3, 2, 1, 4, 4]): Team => ({
  slots: [1, 2, 3, 4, 5, 6].map((n, i) => ({
    ...unit(n),
    z: z[i] as 1 | 2 | 3 | 4,
  })) as Team["slots"],
  leaderId: "DBL-2",
});

describe("teamNameSchema", () => {
  it("trims the name", () => {
    expect(teamNameSchema.parse("  Saiyan squad  ")).toBe("Saiyan squad");
  });

  it("rejects empty or whitespace-only names", () => {
    expect(teamNameSchema.safeParse("").success).toBe(false);
    expect(teamNameSchema.safeParse("   ").success).toBe(false);
  });

  it("allows 40 characters and rejects 41", () => {
    expect(teamNameSchema.safeParse("a".repeat(TEAM_NAME_MAX)).success).toBe(
      true,
    );
    expect(
      teamNameSchema.safeParse("a".repeat(TEAM_NAME_MAX + 1)).success,
    ).toBe(false);
  });

  it("counts length after trimming", () => {
    expect(
      teamNameSchema.safeParse(`  ${"a".repeat(TEAM_NAME_MAX)}  `).success,
    ).toBe(true);
  });
});

describe("saved team input validation", () => {
  it("accepts a complete team with a trimmed name", () => {
    const parsed = savedTeamInputSchema.parse({
      name: "  God Ki  ",
      team: completeTeam(),
    });
    expect(parsed.name).toBe("God Ki");
    expect(teamMemberRows(parsed.team)).toHaveLength(6);
  });

  it("rejects a team with fewer than 6 units", () => {
    const team = completeTeam();
    team.slots[5] = null;
    expect(savedTeamInputSchema.safeParse({ name: "Team", team }).success).toBe(
      false,
    );
  });

  it("rejects duplicate units", () => {
    const team = completeTeam();
    team.slots[1] = { ...unit(1), z: 4 };
    expect(completeTeamSchema.safeParse(team).success).toBe(false);
    expect(savedTeamInputSchema.safeParse({ name: "Team", team }).success).toBe(
      false,
    );
  });

  it("requires a leader among the units", () => {
    const team = completeTeam();
    team.leaderId = null;
    expect(completeTeamSchema.safeParse(team).success).toBe(false);
    team.leaderId = "DBL-99";
    expect(completeTeamSchema.safeParse(team).success).toBe(false);
  });

  it("rejects Z levels outside 1–4", () => {
    const team = completeTeam();
    // bypass the helper's tuple typing the same way untrusted input would
    (team.slots[0] as { z: number }).z = 5;
    expect(completeTeamSchema.safeParse(team).success).toBe(false);
  });

  it("validates rename, update and delete inputs", () => {
    expect(
      renameTeamInputSchema.safeParse({ id: 1, name: "New name" }).success,
    ).toBe(true);
    expect(renameTeamInputSchema.safeParse({ id: 0, name: "x" }).success).toBe(
      false,
    );
    expect(
      updateTeamInputSchema.safeParse({ id: 1, team: completeTeam() }).success,
    ).toBe(true);
    expect(deleteTeamInputSchema.safeParse({ id: 1 }).success).toBe(true);
    expect(deleteTeamInputSchema.safeParse({ id: "1" }).success).toBe(false);
  });
});

describe("teamMemberRows", () => {
  it("maps battle and support slots to 1-based rows on the ally side", () => {
    const rows = teamMemberRows(completeTeam());
    expect(rows).toEqual([
      {
        side: "ally",
        slot: 1,
        position: "battle",
        characterId: "DBL-1",
        zAbilityLevel: 4,
      },
      {
        side: "ally",
        slot: 2,
        position: "battle",
        characterId: "DBL-2",
        zAbilityLevel: 3,
      },
      {
        side: "ally",
        slot: 3,
        position: "battle",
        characterId: "DBL-3",
        zAbilityLevel: 2,
      },
      {
        side: "ally",
        slot: 4,
        position: "support",
        characterId: "DBL-4",
        zAbilityLevel: 1,
      },
      {
        side: "ally",
        slot: 5,
        position: "support",
        characterId: "DBL-5",
        zAbilityLevel: 4,
      },
      {
        side: "ally",
        slot: 6,
        position: "support",
        characterId: "DBL-6",
        zAbilityLevel: 4,
      },
    ]);
  });

  it("returns the team's leader", () => {
    expect(teamLeaderId(completeTeam())).toBe("DBL-2");
    expect(() => teamLeaderId({ ...completeTeam(), leaderId: null })).toThrow();
  });
});

describe("teamFromSavedMembers", () => {
  const characters = [1, 2, 3, 4, 5, 6].map(unit);

  it("round-trips saved ally rows back into a team", () => {
    const original = completeTeam();
    const members: SavedMember[] = teamMemberRows(original).map((row) => ({
      ...row,
    }));
    const rebuilt = teamFromSavedMembers(members, characters, "DBL-2");
    expect(rebuilt).toEqual(original);
  });

  it("ignores enemy rows, unknown characters and bad slots", () => {
    const members: SavedMember[] = [
      ...teamMemberRows(completeTeam()).slice(0, 5),
      {
        side: "enemy",
        slot: 6,
        position: "support",
        characterId: "DBL-6",
        zAbilityLevel: 4,
      },
      {
        side: "ally",
        slot: 9,
        position: "support",
        characterId: "DBL-6",
        zAbilityLevel: 4,
      },
      {
        side: "ally",
        slot: 6,
        position: "support",
        characterId: "DBL-404",
        zAbilityLevel: 4,
      },
    ];
    const rebuilt = teamFromSavedMembers(members, characters, "DBL-2");
    expect(rebuilt.slots[5]).toBeNull();
  });

  it("falls back to a valid default Z level and leader", () => {
    const members: SavedMember[] = teamMemberRows(completeTeam()).map(
      (row) => ({ ...row, zAbilityLevel: 9 }),
    );
    const rebuilt = teamFromSavedMembers(members, characters, "DBL-404");
    expect(rebuilt.slots.every((u) => u?.z === 4)).toBe(true);
    expect(rebuilt.leaderId).toBe("DBL-1");
  });
});

describe("team ownership", () => {
  const teamOfUserA = { userId: "user-a" };

  it("allows the owner", () => {
    expect(checkTeamAccess(teamOfUserA, "user-a")).toBe("ok");
    expect(authorizeTeam(teamOfUserA, "user-a")).toEqual({ ok: true });
  });

  it("gives user B not-found when reading, editing, renaming or deleting user A's team", () => {
    // The same pure check guards save, read, rename, update and delete.
    expect(checkTeamAccess(teamOfUserA, "user-b")).toBe("not-found");
    expect(authorizeTeam(teamOfUserA, "user-b")).toEqual({
      ok: false,
      error: TEAM_NOT_FOUND,
    });
  });

  it("does not reveal whether someone else's team exists", () => {
    expect(authorizeTeam(teamOfUserA, "user-b")).toEqual(
      authorizeTeam(null, "user-b"),
    );
  });

  it("rejects a missing session", () => {
    expect(checkTeamAccess(teamOfUserA, null)).toBe("unauthenticated");
    expect(authorizeTeam(teamOfUserA, undefined)).toEqual({
      ok: false,
      error: SIGN_IN_REQUIRED,
    });
  });
});
