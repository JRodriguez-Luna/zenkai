"use server";

import "server-only";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { team, teamMember } from "@/db/schema";
import { getSession } from "@/lib/auth/session";
import { findOwnedTeam } from "./queries";
import {
  SIGN_IN_REQUIRED,
  deleteTeamInputSchema,
  renameTeamInputSchema,
  savedTeamInputSchema,
  teamLeaderId,
  teamMemberRows,
  updateTeamInputSchema,
} from "./saved";

export type TeamActionResult =
  { ok: true; teamId: number } | { ok: false; error: string };

const GENERIC_FAILURE = "Something went wrong. Please try again.";

function firstIssue(error: { issues: { message: string }[] }): string {
  return error.issues[0]?.message ?? "Check the team and try again.";
}

/** Creates a new saved team owned by the signed-in player. */
export async function saveTeam(input: unknown): Promise<TeamActionResult> {
  const session = await getSession();
  if (!session) return { ok: false, error: SIGN_IN_REQUIRED };

  const parsed = savedTeamInputSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: firstIssue(parsed.error) };
  }

  const { name, team: draft } = parsed.data;
  const leaderCharacterId = teamLeaderId(draft);
  const memberRows = teamMemberRows(draft);

  try {
    const teamId = await db.transaction(async (tx) => {
      const [created] = await tx
        .insert(team)
        .values({
          userId: session.user.id,
          name,
          leaderCharacterId,
        })
        .returning({ id: team.id });
      await tx
        .insert(teamMember)
        .values(memberRows.map((row) => ({ ...row, teamId: created.id })));
      return created.id;
    });
    return { ok: true, teamId };
  } catch (error) {
    console.error("Saving team failed", error);
    return { ok: false, error: GENERIC_FAILURE };
  }
}

/** Changes the name of a team the signed-in player owns. */
export async function renameTeam(input: unknown): Promise<TeamActionResult> {
  const session = await getSession();
  if (!session) return { ok: false, error: SIGN_IN_REQUIRED };

  const parsed = renameTeamInputSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: firstIssue(parsed.error) };
  }

  const { id, name } = parsed.data;
  const owned = await findOwnedTeam(id, session.user.id);
  if (!owned.ok) return owned;

  try {
    await db
      .update(team)
      .set({ name, updatedAt: new Date() })
      .where(and(eq(team.id, owned.team.id), eq(team.userId, session.user.id)));
    return { ok: true, teamId: owned.team.id };
  } catch (error) {
    console.error("Renaming team failed", error);
    return { ok: false, error: GENERIC_FAILURE };
  }
}

/** Replaces the ally members and leader of an owned team, keeping its name. */
export async function updateTeam(input: unknown): Promise<TeamActionResult> {
  const session = await getSession();
  if (!session) return { ok: false, error: SIGN_IN_REQUIRED };

  const parsed = updateTeamInputSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: firstIssue(parsed.error) };
  }

  const { id, team: draft } = parsed.data;
  const owned = await findOwnedTeam(id, session.user.id);
  if (!owned.ok) return owned;

  const leaderCharacterId = teamLeaderId(draft);
  const memberRows = teamMemberRows(draft);

  try {
    await db.transaction(async (tx) => {
      await tx
        .delete(teamMember)
        .where(
          and(
            eq(teamMember.teamId, owned.team.id),
            eq(teamMember.side, "ally"),
          ),
        );
      await tx
        .insert(teamMember)
        .values(memberRows.map((row) => ({ ...row, teamId: owned.team.id })));
      await tx
        .update(team)
        .set({ leaderCharacterId, updatedAt: new Date() })
        .where(
          and(eq(team.id, owned.team.id), eq(team.userId, session.user.id)),
        );
    });
    return { ok: true, teamId: owned.team.id };
  } catch (error) {
    console.error("Updating team failed", error);
    return { ok: false, error: GENERIC_FAILURE };
  }
}

/** Deletes an owned team; its members go with it (ON DELETE CASCADE). */
export async function deleteTeam(input: unknown): Promise<TeamActionResult> {
  const session = await getSession();
  if (!session) return { ok: false, error: SIGN_IN_REQUIRED };

  const parsed = deleteTeamInputSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: firstIssue(parsed.error) };
  }

  const owned = await findOwnedTeam(parsed.data.id, session.user.id);
  if (!owned.ok) return owned;

  try {
    await db
      .delete(team)
      .where(and(eq(team.id, owned.team.id), eq(team.userId, session.user.id)));
    return { ok: true, teamId: owned.team.id };
  } catch (error) {
    console.error("Deleting team failed", error);
    return { ok: false, error: GENERIC_FAILURE };
  }
}
