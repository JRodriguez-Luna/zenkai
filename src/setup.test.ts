import { describe, expect, it } from "vitest";

describe("test setup", () => {
  it("runs TypeScript tests", () => {
    const slots: number[] = [1, 2, 3];
    expect(slots.length).toBe(3);
  });
});
