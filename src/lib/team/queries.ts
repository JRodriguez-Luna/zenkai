import "server-only";
import { and, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { character, team, teamMember } from "@/db/schema";
import { TEAM_NOT_FOUND, authorizeTeam, teamFromSavedMembers } from "./saved";
import type { Team as TeamModel } from "./team";

/** A player's saved teams, newest first, for the profile page. */
export async function listSavedTeams(userId: string) {
  return db
    .select({ id: team.id, name: team.name, updatedAt: team.updatedAt })
    .from(team)
    .where(eq(team.userId, userId))
    .orderBy(desc(team.updatedAt));
}

/**
 * The saved team row if the session user owns it. Someone else's team returns
 * the same not-found error as a missing team.
 */
export async function findOwnedTeam(
  teamId: number,
  sessionUserId: string | null,
): Promise<
  | { ok: true; team: { id: number; userId: string } }
  | { ok: false; error: string }
> {
  const [row] = await db
    .select({ id: team.id, userId: team.userId })
    .from(team)
    .where(eq(team.id, teamId))
    .limit(1);
  const authorization = authorizeTeam(row ?? null, sessionUserId);
  if (!authorization.ok) return authorization;
  if (!row) return { ok: false, error: TEAM_NOT_FOUND };
  return { ok: true, team: { id: row.id, userId: row.userId } };
}

/** One saved team with its ally members, for the builder edit page. */
export async function getSavedTeam(
  teamId: number,
  userId: string,
): Promise<{ id: number; name: string; team: TeamModel } | null> {
  const [row] = await db
    .select({
      id: team.id,
      userId: team.userId,
      name: team.name,
      leaderCharacterId: team.leaderCharacterId,
    })
    .from(team)
    .where(eq(team.id, teamId))
    .limit(1);
  const authorization = authorizeTeam(row ?? null, userId);
  if (!row || !authorization.ok) return null;

  const members = await db
    .select({
      side: teamMember.side,
      slot: teamMember.slot,
      position: teamMember.position,
      characterId: teamMember.characterId,
      zAbilityLevel: teamMember.zAbilityLevel,
      slug: character.slug,
      name: character.name,
      element: character.element,
      rarity: character.rarity,
      isLegendsLimited: character.isLegendsLimited,
    })
    .from(teamMember)
    .innerJoin(character, eq(character.id, teamMember.characterId))
    .where(and(eq(teamMember.teamId, row.id), eq(teamMember.side, "ally")));

  const characters = members.map((m) => ({
    id: m.characterId,
    slug: m.slug,
    name: m.name,
    element: m.element,
    rarity: m.rarity,
    isLegendsLimited: m.isLegendsLimited,
  }));

  return {
    id: row.id,
    name: row.name,
    team: teamFromSavedMembers(members, characters, row.leaderCharacterId),
  };
}
