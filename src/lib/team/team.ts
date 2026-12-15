import { z } from "zod";
import { ELEMENTS, RARITIES, characterIdSchema } from "../characters/data";

export const Z_LEVELS = [1, 2, 3, 4] as const;
export type ZLevel = (typeof Z_LEVELS)[number];
export const DEFAULT_Z: ZLevel = 4;
export const Z_LABELS: Record<ZLevel, string> = {
  1: "I",
  2: "II",
  3: "III",
  4: "IV",
};

/** Slots 0–2 are battle (in order: slot 1 enters first), 3–5 are support. */
export const SLOT_COUNT = 6;
export const BATTLE_SLOTS = [0, 1, 2] as const;
export const SUPPORT_SLOTS = [3, 4, 5] as const;

const characterSummarySchema = z.strictObject({
  id: characterIdSchema,
  slug: z.string().min(1),
  name: z.string().min(1),
  element: z.enum(ELEMENTS),
  rarity: z.enum(RARITIES),
  isLegendsLimited: z.boolean(),
});
/** What the builder needs to show a character. */
export type CharacterSummary = z.infer<typeof characterSummarySchema>;

const teamUnitSchema = characterSummarySchema.extend({
  z: z.union(Z_LEVELS.map((l) => z.literal(l))),
});
export type TeamUnit = z.infer<typeof teamUnitSchema>;

const slotSchema = teamUnitSchema.nullable();

/** Any team, including one still being built. Used to read untrusted storage. */
export const teamSchema = z.strictObject({
  slots: z.tuple([
    slotSchema,
    slotSchema,
    slotSchema,
    slotSchema,
    slotSchema,
    slotSchema,
  ]),
  leaderId: characterIdSchema.nullable(),
});
export type Team = z.infer<typeof teamSchema>;
export type Slot = Team["slots"][number];

export const EMPTY_TEAM: Team = {
  slots: [null, null, null, null, null, null],
  leaderId: null,
};

/** A team ready for Analyze or Save: 6 different units and a leader among them. */
export const completeTeamSchema = teamSchema.superRefine((team, ctx) => {
  const units = team.slots.filter((u) => u !== null);
  const missing = SLOT_COUNT - units.length;
  if (missing > 0) {
    ctx.addIssue({
      code: "custom",
      message:
        missing === 1
          ? "Add a 6th unit to analyze."
          : `Add ${missing} more units to analyze.`,
    });
  }
  if (new Set(units.map((u) => u.id)).size !== units.length) {
    ctx.addIssue({
      code: "custom",
      message: "A unit can only be in the team once.",
    });
  }
  if (units.length > 0 && !units.some((u) => u.id === team.leaderId)) {
    ctx.addIssue({ code: "custom", message: "Pick a leader." });
  }
});

export type TeamAction =
  | { type: "add"; character: CharacterSummary }
  | { type: "remove"; id: string }
  | { type: "swap"; from: number; to: number }
  | { type: "setZ"; id: string; z: ZLevel }
  | { type: "makeLeader"; id: string }
  | { type: "load"; team: Team }
  | { type: "clear" };

export function unitCount(team: Team): number {
  return team.slots.filter((u) => u !== null).length;
}

export function hasUnit(team: Team, id: string): boolean {
  return team.slots.some((u) => u?.id === id);
}

/**
 * Restores the team rules on any input: each unit once (first slot wins), and a
 * leader whenever the team isn't empty (the first unit in slot order by default).
 */
export function normalizeTeam(team: Team): Team {
  const seen = new Set<string>();
  const slots = team.slots.map((unit) => {
    if (!unit || seen.has(unit.id)) return null;
    seen.add(unit.id);
    return unit;
  }) as Team["slots"];
  const leaderId = seen.has(team.leaderId ?? "")
    ? team.leaderId
    : (slots.find((u) => u !== null)?.id ?? null);
  return { slots, leaderId };
}

function withSlots(team: Team, slots: Slot[]): Team {
  return normalizeTeam({ ...team, slots: slots as Team["slots"] });
}

/** Every change to a team goes through here, so the rules live in one place. */
export function teamReducer(team: Team, action: TeamAction): Team {
  switch (action.type) {
    case "add": {
      const empty = team.slots.indexOf(null);
      if (empty === -1 || hasUnit(team, action.character.id)) return team;
      const slots = [...team.slots];
      slots[empty] = { ...action.character, z: DEFAULT_Z };
      return withSlots(team, slots);
    }
    case "remove": {
      if (!hasUnit(team, action.id)) return team;
      return withSlots(
        team,
        team.slots.map((u) => (u?.id === action.id ? null : u)),
      );
    }
    case "swap": {
      const { from, to } = action;
      const valid = (i: number) =>
        Number.isInteger(i) && i >= 0 && i < SLOT_COUNT;
      if (!valid(from) || !valid(to) || from === to) return team;
      const slots = [...team.slots];
      [slots[from], slots[to]] = [slots[to], slots[from]];
      return withSlots(team, slots);
    }
    case "setZ": {
      if (!hasUnit(team, action.id)) return team;
      return withSlots(
        team,
        team.slots.map((u) =>
          u?.id === action.id ? { ...u, z: action.z } : u,
        ),
      );
    }
    case "makeLeader":
      return hasUnit(team, action.id) ? { ...team, leaderId: action.id } : team;
    case "load":
      return normalizeTeam(action.team);
    case "clear":
      return EMPTY_TEAM;
  }
}

/** The first reason the team can't be analyzed yet, or null when it's ready. */
export function teamProblem(team: Team): string | null {
  const result = completeTeamSchema.safeParse(team);
  return result.success ? null : (result.error.issues[0]?.message ?? null);
}
