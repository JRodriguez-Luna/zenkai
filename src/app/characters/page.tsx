import type { Metadata } from "next";
import Link from "next/link";
import { CharacterTile } from "@/components/character-tile";
import { TeamBar } from "@/components/team-bar";
import { parseCharacterFilters } from "@/lib/characters/filters";
import { listCharacters, listFilterOptions } from "@/lib/characters/queries";
import { CharacterFilters } from "./character-filters";

export const metadata: Metadata = { title: "Characters" };

export default async function CharactersPage(props: PageProps<"/characters">) {
  const filters = parseCharacterFilters(await props.searchParams);
  const [characters, options] = await Promise.all([
    listCharacters(filters),
    listFilterOptions(),
  ]);
  const filtered =
    Boolean(filters.q || filters.tag || filters.episode) ||
    Boolean(filters.element || filters.rarity || filters.ll);

  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-4 pt-6 pb-24">
      <h1 className="text-3xl font-bold">Characters</h1>
      <CharacterFilters
        filters={filters}
        tags={options.tags}
        episodes={options.episodes}
      />

      <div className="mt-4 flex items-center justify-between text-sm text-fg-muted">
        <p aria-live="polite">
          {characters.length}{" "}
          {characters.length === 1 ? "character" : "characters"}
        </p>
        <p>Newest first</p>
      </div>

      {characters.length > 0 ? (
        <ul className="mt-3 grid grid-cols-3 gap-3 sm:grid-cols-4 lg:grid-cols-6">
          {characters.map((c) => (
            <li key={c.id}>
              <CharacterTile character={c} />
            </li>
          ))}
        </ul>
      ) : (
        <div className="mt-10 flex flex-col items-center gap-3 text-center text-fg-secondary">
          <p>
            {filtered
              ? "No characters match these filters."
              : "No characters yet."}
          </p>
          {filtered && (
            <Link
              href="/characters"
              className="inline-flex min-h-touch items-center rounded-button border border-line-strong px-4 text-fg hover:border-accent"
            >
              Clear filters
            </Link>
          )}
        </div>
      )}
      <TeamBar />
    </main>
  );
}
