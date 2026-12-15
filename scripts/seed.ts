// Loads data/seed-characters.json into the database. Safe to rerun:
// a character is written only when it's new or its content changed.
import { readFile } from "node:fs/promises";
import { config } from "dotenv";
import { and, eq, inArray, or } from "drizzle-orm";
import { drizzle } from "drizzle-orm/node-postgres";
import { z } from "zod";
import { character, characterTag, tag } from "../src/db/schema";
import { contentHash } from "../src/lib/characters/content-hash";
import { characterInputSchema } from "../src/lib/characters/data";

config({ path: ".env.local" });

// Optional path argument: npm run db:seed -- path/to/file.json
const SEED_FILE = process.argv[2] ?? "data/seed-characters.json";

async function main() {
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error(
      "DATABASE_URL is not set. Copy .env.example to .env.local.",
    );
  }

  const parsed = z
    .array(characterInputSchema)
    .safeParse(JSON.parse(await readFile(SEED_FILE, "utf8")));
  if (!parsed.success) {
    throw new Error(
      `${SEED_FILE} is invalid:\n${z.prettifyError(parsed.error)}`,
    );
  }
  const inputs = parsed.data;

  const db = drizzle(url);
  try {
    const counts = await db.transaction(async (tx) => {
      const existing = await tx
        .select({ id: character.id, contentHash: character.contentHash })
        .from(character)
        .where(
          inArray(
            character.id,
            inputs.map((c) => c.id),
          ),
        );
      const existingHash = new Map(existing.map((r) => [r.id, r.contentHash]));
      const counts = { added: 0, updated: 0, unchanged: 0 };

      for (const input of inputs) {
        const hash = contentHash(input);
        const previous = existingHash.get(input.id);
        if (previous === hash) {
          counts.unchanged++;
          continue;
        }

        const { tags, ...columns } = input;
        const row = {
          ...columns,
          // Drizzle skips undefined, which would keep effects the file dropped.
          effects: columns.effects ?? null,
          contentHash: hash,
        };
        if (previous === undefined) {
          await tx.insert(character).values(row);
          counts.added++;
        } else {
          await tx
            .update(character)
            .set({ ...row, updatedAt: new Date() })
            .where(eq(character.id, input.id));
          counts.updated++;
        }

        const wanted = [
          ...tags.map((name) => ({ kind: "tag" as const, name })),
          { kind: "episode" as const, name: input.episode },
          { kind: "element" as const, name: input.element },
        ];
        await tx.insert(tag).values(wanted).onConflictDoNothing();
        const tagRows = await tx
          .select({ id: tag.id })
          .from(tag)
          .where(
            or(
              ...wanted.map((t) =>
                and(eq(tag.kind, t.kind), eq(tag.name, t.name)),
              ),
            ),
          );
        await tx
          .delete(characterTag)
          .where(eq(characterTag.characterId, input.id));
        await tx
          .insert(characterTag)
          .values(tagRows.map((t) => ({ characterId: input.id, tagId: t.id })));
      }
      return counts;
    });
    console.log(
      `Seeded ${inputs.length} characters: ${counts.added} added, ${counts.updated} updated, ${counts.unchanged} unchanged.`,
    );
  } finally {
    await db.$client.end();
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
