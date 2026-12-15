import { describe, expect, it } from "vitest";
import type { Team, TeamUnit, ZLevel } from "../team/team";
import {
  computeInputHash,
  type AnalyzeInput,
  type HashOptions,
} from "./input-hash";
import { PROMPT_VERSION } from "./prompt";

const BATTLE = ["DBL01-02E", "DBL03-04U", "DBL05-06S"];
const SUPPORT = ["DBL07-08P", "DBL09-10R", "DBL11-12G"];
const ENEMY = ["DBL13-14B", "DBL15-16Y"];

const contentHashes: Record<string, string> = Object.fromEntries(
  [...BATTLE, ...SUPPORT, ...ENEMY].map((id) => [id, `content-${id}`]),
);

const unit = (id: string, z: ZLevel = 4): TeamUnit => ({
  id,
  slug: id.toLowerCase(),
  name: id,
  element: "BLU",
  rarity: "ULTRA",
  isLegendsLimited: false,
  z,
});

function makeTeam(
  battle: readonly string[] = BATTLE,
  support: readonly string[] = SUPPORT,
  z: Record<string, ZLevel> = {},
  leaderId: string = battle[0],
): Team {
  const ids = [...battle, ...support];
  const at = (slot: number) => unit(ids[slot], z[ids[slot]] ?? 4);
  return {
    slots: [at(0), at(1), at(2), at(3), at(4), at(5)],
    leaderId,
  };
}

const base: AnalyzeInput = {
  team: makeTeam(),
  enemy: ENEMY.map((id) => unit(id)),
  contentHashes,
};

const options: HashOptions = {
  promptVersion: PROMPT_VERSION,
  model: "gemini-2.5-flash",
};

const hash = (input: AnalyzeInput, opts: HashOptions = options) =>
  computeInputHash(input, opts);

describe("computeInputHash", () => {
  it("ignores support slot order", () => {
    expect(
      hash({ ...base, team: makeTeam(BATTLE, [...SUPPORT].reverse()) }),
    ).toBe(hash(base));
  });

  it("changes when the battle slot order changes", () => {
    const reordered = [BATTLE[1], BATTLE[0], BATTLE[2]];
    const team = makeTeam(reordered, SUPPORT, {}, BATTLE[0]);
    expect(hash({ ...base, team })).not.toBe(hash(base));
  });

  it("changes when the enemy order changes", () => {
    const enemy = [...ENEMY].reverse().map((id) => unit(id));
    expect(hash({ ...base, enemy })).not.toBe(hash(base));
  });

  it("changes when one Z level changes", () => {
    const team = makeTeam(BATTLE, SUPPORT, { [BATTLE[1]]: 3 });
    expect(hash({ ...base, team })).not.toBe(hash(base));
  });

  it("changes when the leader changes", () => {
    const team = makeTeam(BATTLE, SUPPORT, {}, SUPPORT[0]);
    expect(hash({ ...base, team })).not.toBe(hash(base));
  });

  it("changes when a unit's content_hash changes", () => {
    const edited = { ...contentHashes, [SUPPORT[0]]: "content-edited" };
    expect(hash({ ...base, contentHashes: edited })).not.toBe(hash(base));
  });

  it("changes when the model or the prompt version changes", () => {
    expect(hash(base, { ...options, model: "llama-3.3-70b" })).not.toBe(
      hash(base),
    );
    expect(hash(base, { ...options, promptVersion: "2" })).not.toBe(hash(base));
  });

  it("is a stable SHA-256 hex digest of the key", () => {
    expect(hash(base)).toBe(
      "ecaad1e66eb8da765f934fe98628790d19b24b13e8c6ada145120c59377cd5b1",
    );
    expect(hash(base)).toMatch(/^[0-9a-f]{64}$/);
  });

  it("throws on an incomplete team", () => {
    const team = makeTeam();
    const withGap: Team = {
      ...team,
      slots: [
        team.slots[0],
        null,
        team.slots[2],
        ...team.slots.slice(3),
      ] as Team["slots"],
    };
    expect(() => hash({ ...base, team: withGap })).toThrow();
  });

  it("throws when a unit has no content_hash", () => {
    const rest = { ...contentHashes };
    delete rest[SUPPORT[0]];
    expect(() => hash({ ...base, contentHashes: rest })).toThrow(
      `No content_hash for character ${SUPPORT[0]}.`,
    );
  });
});
