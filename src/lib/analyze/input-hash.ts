import { createHash } from "node:crypto";
import {
  BATTLE_SLOTS,
  SUPPORT_SLOTS,
  type Team,
  type TeamUnit,
} from "../team/team";

/**
 * Everything the Analyze cache key covers: the builder's team, the enemy lineup
 * and the stored `content_hash` of each unit, so edited character data misses
 * the cache (FR-5).
 */
export type AnalyzeInput = {
  /** Slots 0–2 are battle in order, 3–5 support (see team.ts). */
  team: Team;
  /** Enemy units in slot order; an empty slot is left out. */
  enemy: readonly TeamUnit[];
  /** `content_hash` by character id, for every unit in the team and the enemy lineup. */
  contentHashes: Readonly<Record<string, string>>;
};

export type HashOptions = {
  promptVersion: string;
  model: string;
};

function unitsIn(team: Team, slots: readonly number[]): TeamUnit[] {
  return slots
    .map((slot) => team.slots[slot])
    .filter((unit): unit is TeamUnit => unit !== null);
}

/** Support units sorted by id: their slot order carries no meaning. */
function supportIn(team: Team): TeamUnit[] {
  return unitsIn(team, SUPPORT_SLOTS).sort((a, b) =>
    a.id < b.id ? -1 : a.id > b.id ? 1 : 0,
  );
}

function contentHashOf(input: AnalyzeInput, unit: TeamUnit): string {
  const hash = input.contentHashes[unit.id];
  if (typeof hash !== "string" || hash === "") {
    throw new Error(`No content_hash for character ${unit.id}.`);
  }
  return hash;
}

/** The id and Z level SPEC.md section 8 puts in the key for each unit. */
function unitKey(unit: TeamUnit) {
  return { id: unit.id, z: unit.z };
}

/**
 * SHA-256 of the Analyze cache key (SPEC.md section 8), as a hex string.
 * Pure: no database, network or AI call. The object literal below fixes the key
 * order; never build this object somewhere else and rely on its key order.
 */
export function computeInputHash(
  input: AnalyzeInput,
  { promptVersion, model }: HashOptions,
): string {
  const battle = unitsIn(input.team, BATTLE_SLOTS);
  const support = supportIn(input.team);

  const payload = {
    leaderId: input.team.leaderId,
    battle: battle.map(unitKey),
    support: support.map(unitKey),
    enemy: input.enemy.map(unitKey),
    // One entry per unit, in the same order as the lists above.
    contentHashes: [...battle, ...support, ...input.enemy].map((unit) => ({
      id: unit.id,
      contentHash: contentHashOf(input, unit),
    })),
    promptVersion,
    model,
  };

  return createHash("sha256").update(JSON.stringify(payload)).digest("hex");
}
