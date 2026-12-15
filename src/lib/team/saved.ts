import { z } from "zod";
import {
  DEFAULT_Z,
  SLOT_COUNT,
  Z_LEVELS,
  completeTeamSchema,
  normalizeTeam,
  type CharacterSummary,
  type Team,
  type ZLevel,
} from "./team";

export const TEAM_NAME_MAX = 40;

export const TEAM_NOT_FOUND = "Team not found.";
export const SIGN_IN_REQUIRED = "Sign in to save teams.";

export const teamNameSchema = z
  .string()
  .trim()
  .min(1, "Give the team a name.")
  .max(
    TEAM_NAME_MAX,
    `Team name must be ${TEAM_NAME_MAX} characters or fewer.`,
  );

const teamIdSchema = z.number().int().positive();

export const savedTeamInputSchema = z.strictObject({
  name: teamNameSchema,
  team: completeTeamSchema,
});
export type SavedTeamInput = z.infer<typeof savedTeamInputSchema>;

export const renameTeamInputSchema = z.strictObject({
  id: teamIdSchema,
  name: teamNameSchema,
});
export type RenameTeamInput = z.infer<typeof renameTeamInputSchema>;

export const updateTeamInputSchema = z.strictObject({
  id: teamIdSchema,
  team: completeTeamSchema,
});
export type UpdateTeamInput = z.infer<typeof updateTeamInputSchema>;

export const deleteTeamInputSchema = z.strictObject({
  id: teamIdSchema,
});
export type DeleteTeamInput = z.infer<typeof deleteTeamInputSchema>;

export type TeamSide = "ally" | "enemy";
export type TeamPosition = "battle" | "support";

export type TeamMemberInput = {
  side: TeamSide;
  slot: number;
  position: TeamPosition;
  characterId: string;
  zAbilityLevel: ZLevel;
};

/**
 * The `team_member` rows for a complete team. Slots are 1-based (1–3 battle,
 * 4–6 support). Only ally rows are written in this issue; enemy rows (FR-9)
 * wait for the enemy team feature.
 */
export function teamMemberRows(team: Team): TeamMemberInput[] {
  return team.slots.flatMap((unit, index) =>
    unit
      ? [
          {
            side: "ally" as const,
            slot: index + 1,
            position: index < 3 ? ("battle" as const) : ("support" as const),
            characterId: unit.id,
            zAbilityLevel: unit.z,
          },
        ]
      : [],
  );
}

/** The leader of a complete team. Throws if called with an incomplete team. */
export function teamLeaderId(team: Team): string {
  if (!team.leaderId) throw new Error("A complete team needs a leader.");
  return team.leaderId;
}

export type SavedMember = {
  side: TeamSide;
  slot: number;
  position: TeamPosition;
  characterId: string;
  zAbilityLevel: number;
};

/**
 * Rebuilds the builder's team from stored ally rows. Rows on the enemy side,
 * out-of-range slots, unknown characters and bad Z levels are ignored.
 */
export function teamFromSavedMembers(
  members: SavedMember[],
  characters: CharacterSummary[],
  leaderId: string | null,
): Team {
  const byId = new Map(characters.map((c) => [c.id, c]));
  const slots = Array.from({ length: SLOT_COUNT }, () => null) as Team["slots"];
  for (const member of members) {
    if (member.side !== "ally") continue;
    if (
      !Number.isInteger(member.slot) ||
      member.slot < 1 ||
      member.slot > SLOT_COUNT
    ) {
      continue;
    }
    const character = byId.get(member.characterId);
    if (!character || slots[member.slot - 1]) continue;
    const z = (Z_LEVELS as readonly number[]).includes(member.zAbilityLevel)
      ? (member.zAbilityLevel as ZLevel)
      : DEFAULT_Z;
    slots[member.slot - 1] = { ...character, z };
  }
  return normalizeTeam({ slots, leaderId });
}

export type TeamAccess = "ok" | "unauthenticated" | "not-found";

/**
 * The single ownership check (NFR-1): a player only reads or changes their own
 * team. Someone else's team looks exactly like one that does not exist.
 */
export function checkTeamAccess(
  team: { userId: string } | null,
  sessionUserId: string | null | undefined,
): TeamAccess {
  if (!sessionUserId) return "unauthenticated";
  if (!team || team.userId !== sessionUserId) return "not-found";
  return "ok";
}

export function authorizeTeam(
  team: { userId: string } | null,
  sessionUserId: string | null | undefined,
): { ok: true } | { ok: false; error: string } {
  const access = checkTeamAccess(team, sessionUserId);
  if (access === "ok") return { ok: true };
  return {
    ok: false,
    error: access === "unauthenticated" ? SIGN_IN_REQUIRED : TEAM_NOT_FOUND,
  };
}
