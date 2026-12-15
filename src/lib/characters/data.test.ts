import { describe, expect, it } from "vitest";
import { effectsSchema } from "./data";

const zEffect = {
  id: "z",
  source: "z_ability",
  recipients: "party",
  target: { anyOf: [{ allOf: [{ kind: "tag", value: "Ember" }] }] },
  stat: "strike_attack",
  amount: { I: 10, II: 15, III: 20, IV: 25 },
  conditions: [],
};
const mainEffect = {
  id: "main",
  source: "main_ability",
  recipients: "self",
  target: null,
  stat: "strike_attack",
  amount: 20,
  conditions: [{ type: "starter" }],
};

const accepts = (effects: unknown[]) =>
  effectsSchema.safeParse(effects).success;

describe("effectsSchema", () => {
  it("accepts a Z-Ability and a conditional ability", () => {
    expect(accepts([zEffect, mainEffect])).toBe(true);
  });

  it("rejects two effects with the same id", () => {
    expect(accepts([zEffect, { ...mainEffect, id: "z" }])).toBe(false);
  });

  it("needs one amount per Z level for a Z-Ability, and only there", () => {
    expect(accepts([{ ...zEffect, amount: 25 }])).toBe(false);
    expect(accepts([{ ...mainEffect, amount: zEffect.amount }])).toBe(false);
  });

  it("rejects a Z-Ability with conditions", () => {
    expect(accepts([{ ...zEffect, conditions: [{ type: "starter" }] }])).toBe(
      false,
    );
  });

  it("rejects an unknown element and an empty target", () => {
    const target = { anyOf: [{ allOf: [{ kind: "element", value: "PINK" }] }] };
    expect(accepts([{ ...zEffect, target }])).toBe(false);
    expect(accepts([{ ...zEffect, target: { anyOf: [] } }])).toBe(false);
  });
});
