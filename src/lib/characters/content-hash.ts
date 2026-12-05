import { createHash } from "node:crypto";
import type { CharacterInput } from "./data";

function canonical(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(canonical);
  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.keys(value)
        .sort()
        .map((key) => [
          key,
          canonical((value as Record<string, unknown>)[key]),
        ]),
    );
  }
  return value;
}

/** SHA-256 of a character's parsed content. Key order and tag order don't change it. */
export function contentHash(input: CharacterInput): string {
  const normalized = { ...input, tags: [...input.tags].sort() };
  return createHash("sha256")
    .update(JSON.stringify(canonical(normalized)))
    .digest("hex");
}
