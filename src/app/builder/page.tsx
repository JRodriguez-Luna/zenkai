import type { Metadata } from "next";
import { CharacterRow } from "@/components/character-row";
import { getSession } from "@/lib/auth/session";
import { parseCharacterFilters } from "@/lib/characters/filters";
import {
  getCharacterSummaries,
  listCharacters,
  listFilterOptions,
} from "@/lib/characters/queries";
import { decodeTeamParams, teamFromDecoded } from "@/lib/team/url";
import { CharacterFilters } from "../characters/character-filters";
import { TeamEditor } from "./team-editor";

export const metadata: Metadata = { title: "Team builder" };

const panel = "rounded-card border border-line bg-panel p-4";

export default async function BuilderPage(props: PageProps<"/builder">) {
  const params = await props.searchParams;
  const filters = parseCharacterFilters(params);
  const decoded = decodeTeamParams(params);
  const teamIds = decoded?.ids.filter((id) => id !== null) ?? [];

  const [characters, options, teamCharacters, session] = await Promise.all([
    listCharacters(filters),
    listFilterOptions(),
    getCharacterSummaries(teamIds),
    getSession(),
  ]);
  // A team in the URL (a shared link or a reload) wins over the stored one.
  const urlTeam = decoded ? teamFromDecoded(decoded, teamCharacters) : null;

  return (
    <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6">
      <h1 className="text-3xl font-bold lg:sr-only">Team builder</h1>
      <div className="mt-4 grid gap-4 lg:mt-0 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)_minmax(0,1fr)] lg:items-start">
        {/* Web only: the characters panel. On mobile, "Add unit" opens /characters. */}
        <aside aria-label="Characters" className={`${panel} hidden lg:block`}>
          <h2 className="text-xl font-bold">Characters</h2>
          <CharacterFilters
            filters={filters}
            tags={options.tags}
            episodes={options.episodes}
          />
          <ul className="mt-3 max-h-[70vh] overflow-y-auto">
            {characters.map((c) => (
              <li key={c.id}>
                <CharacterRow character={c} />
              </li>
            ))}
          </ul>
        </aside>

        <TeamEditor
          urlTeam={urlTeam}
          signedIn={session !== null}
          nextPath="/builder"
        />

        <section aria-label="Analysis" className={`${panel} hidden lg:block`}>
          <h2 className="text-xl font-bold">Analysis</h2>
          <p className="mt-3 text-fg-secondary">
            Analyze is coming soon. It will show which buffs reach each unit,
            and which don&apos;t.
          </p>
        </section>
      </div>
    </main>
  );
}
