import { describe, expect, it } from "vitest";
import { DEFAULT_NEXT_PATH, safeNextPath } from "./next-path";

describe("safeNextPath", () => {
  it("keeps a same-site path, including query and hash", () => {
    expect(safeNextPath("/builder")).toBe("/builder");
    expect(safeNextPath("/builder?b=1&s=2#top")).toBe("/builder?b=1&s=2#top");
    expect(safeNextPath("/profile?tab=teams")).toBe("/profile?tab=teams");
  });

  it("falls back when the value is missing or not a string", () => {
    expect(safeNextPath(undefined)).toBe(DEFAULT_NEXT_PATH);
    expect(safeNextPath(null)).toBe(DEFAULT_NEXT_PATH);
    expect(safeNextPath(42)).toBe(DEFAULT_NEXT_PATH);
    expect(safeNextPath("")).toBe(DEFAULT_NEXT_PATH);
    expect(safeNextPath("builder")).toBe(DEFAULT_NEXT_PATH);
  });

  it("rejects absolute URLs and schemes", () => {
    expect(safeNextPath("https://example.com")).toBe(DEFAULT_NEXT_PATH);
    expect(safeNextPath("//example.com")).toBe(DEFAULT_NEXT_PATH);
    expect(safeNextPath("javascript:alert(1)")).toBe(DEFAULT_NEXT_PATH);
    expect(safeNextPath("/javascript:alert(1)")).toBe(DEFAULT_NEXT_PATH);
  });

  it("rejects protocol-relative paths written with backslashes", () => {
    expect(safeNextPath("/\\example.com")).toBe(DEFAULT_NEXT_PATH);
    expect(safeNextPath("/builder\\..\\example")).toBe(DEFAULT_NEXT_PATH);
  });

  it("rejects control characters that browsers strip", () => {
    expect(safeNextPath("/\t/example.com")).toBe(DEFAULT_NEXT_PATH);
    expect(safeNextPath("/\n/example.com")).toBe(DEFAULT_NEXT_PATH);
  });
});
