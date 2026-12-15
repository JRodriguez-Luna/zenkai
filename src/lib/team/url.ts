import { characterIdSchema } from "../characters/data";
import {
  DEFAULT_Z,
  EMPTY_TEAM,
  SLOT_COUNT,
  Z_LEVELS,
  normalizeTeam,
  type CharacterSummary,
  type Team,
  type ZLevel,
} from "./team";

/**
 * Team URL format, e.g.
 *   ?b=DBL09-01S.DBL20-05S.&s=DBL01-02E..&z=443444&lead=1
 * b, s: 3 unit IDs each in slot order, joined with "."; an empty slot is "".
 * z: one digit 1–4 per slot (battle 1–3, then support 1–3). lead: leader slot 1–6.
 */
export const TEAM_PARAM_KEYS = ["b", "s", "z", "lead"] as const;

type RawParams = Record<string, string | string[] | undefined>;

export type DecodedTeam = {
  ids: (string | null)[];
  z: ZLevel[];
  leaderSlot: number | null;
};

export function encodeTeam(team: Team): Record<string, string> {
  if (team.slots.every((u) => u === null)) return {};
  const ids = team.slots.map((u) => u?.id ?? "");
  const leaderSlot = team.slots.findIndex(
    (u) => u !== null && u.id === team.leaderId,
  );
  return {
    b: ids.slice(0, 3).join("."),
    s: ids.slice(3).join("."),
    z: team.slots.map((u) => u?.z ?? DEFAULT_Z).join(""),
    ...(leaderSlot >= 0 && { lead: String(leaderSlot + 1) }),
  };
}

const first = (v: string | string[] | undefined) =>
  Array.isArray(v) ? v[0] : v;

/** Reads team params leniently: bad IDs, repeats and bad digits are dropped, never errors. */
export function decodeTeamParams(params: RawParams): DecodedTeam | null {
  const b = first(params.b);
  const s = first(params.s);
  if (!b && !s) return null;

  const part = (value: string | undefined) => {
    const pieces = (value ?? "").split(".").slice(0, 3);
    return Array.from({ length: 3 }, (_, i) => pieces[i] ?? "");
  };
  const seen = new Set<string>();
  const ids = [...part(b), ...part(s)].map((id) => {
    if (!characterIdSchema.safeParse(id).success || seen.has(id)) return null;
    seen.add(id);
    return id;
  });

  const digits = first(params.z) ?? "";
  const z = Array.from({ length: SLOT_COUNT }, (_, i) => {
    const n = Number(digits[i]);
    return (Z_LEVELS as readonly number[]).includes(n)
      ? (n as ZLevel)
      : DEFAULT_Z;
  });

  const lead = Number(first(params.lead));
  const leaderSlot =
    Number.isInteger(lead) && lead >= 1 && lead <= SLOT_COUNT ? lead - 1 : null;

  return { ids, z, leaderSlot };
}

/** Builds a team from decoded params and the characters found for its IDs; unknown IDs leave the slot empty. */
export function teamFromDecoded(
  decoded: DecodedTeam,
  characters: CharacterSummary[],
): Team {
  const byId = new Map(characters.map((c) => [c.id, c]));
  const slots = decoded.ids.map((id, i) => {
    const character = id ? byId.get(id) : undefined;
    return character ? { ...character, z: decoded.z[i] } : null;
  }) as Team["slots"];
  const leaderId =
    decoded.leaderSlot === null
      ? null
      : (slots[decoded.leaderSlot]?.id ?? null);
  return normalizeTeam({ ...EMPTY_TEAM, slots, leaderId });
}
