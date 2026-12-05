import "server-only";
import { cache } from "react";
import { and, asc, eq, exists, ilike, inArray, sql } from "drizzle-orm";
import { db } from "@/db";
import { character, characterTag, tag } from "@/db/schema";
import type { CharacterFilters } from "./filters";

/** The columns a list or the team builder needs: matches CharacterSummary. */
const summaryColumns = {
  id: character.id,
  slug: character.slug,
  name: character.name,
  element: character.element,
  rarity: character.rarity,
  isLegendsLimited: character.isLegendsLimited,
};

export async function listCharacters(filters: CharacterFilters) {
  const { q, tag: tagName, episode, element, rarity, ll } = filters;
  return db
    .select(summaryColumns)
    .from(character)
    .where(
      and(
        q
          ? ilike(character.name, `%${q.replace(/[\\%_]/g, "\\$&")}%`)
          : undefined,
        tagName
          ? exists(
              db
                .select({ one: sql`1` })
                .from(characterTag)
                .innerJoin(tag, eq(tag.id, characterTag.tagId))
                .where(
                  and(
                    eq(characterTag.characterId, character.id),
                    eq(tag.kind, "tag"),
                    eq(tag.name, tagName),
                  ),
                ),
            )
          : undefined,
        episode ? eq(character.episode, episode) : undefined,
        element ? eq(character.element, element) : undefined,
        rarity ? eq(character.rarity, rarity) : undefined,
        ll ? eq(character.isLegendsLimited, true) : undefined,
      ),
    )
    .orderBy(sql`${character.releasedAt} desc nulls last`, asc(character.name));
}

export type CharacterListItem = Awaited<
  ReturnType<typeof listCharacters>
>[number];

/** Tag and episode names that at least one character has, for the filter selects. */
export async function listFilterOptions() {
  const [tags, episodes] = await Promise.all([
    db
      .selectDistinct({ name: tag.name })
      .from(tag)
      .innerJoin(characterTag, eq(characterTag.tagId, tag.id))
      .where(eq(tag.kind, "tag"))
      .orderBy(asc(tag.name)),
    db
      .selectDistinct({ name: character.episode })
      .from(character)
      .orderBy(asc(character.episode)),
  ]);
  return {
    tags: tags.map((t) => t.name),
    episodes: episodes.map((e) => e.name),
  };
}

/** One character with its tags. cache() shares the result between generateMetadata and the page. */
export const getCharacterBySlug = cache(async (slug: string) =>
  db.query.character.findFirst({
    where: { slug },
    with: {
      tags: { columns: { kind: true, name: true }, orderBy: { name: "asc" } },
    },
  }),
);

/** The characters behind a team URL's unit IDs. Unknown IDs are simply missing. */
export async function getCharacterSummaries(ids: string[]) {
  if (ids.length === 0) return [];
  return db
    .select(summaryColumns)
    .from(character)
    .where(inArray(character.id, ids));
}
