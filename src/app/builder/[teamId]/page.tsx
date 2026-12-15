import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { CharacterRow } from "@/components/character-row";
import { getSession } from "@/lib/auth/session";
import { parseCharacterFilters } from "@/lib/characters/filters";
import { listCharacters, listFilterOptions } from "@/lib/characters/queries";
import { getSavedTeam } from "@/lib/team/queries";
import { CharacterFilters } from "../../characters/character-filters";
import { TeamEditor } from "../team-editor";

export const metadata: Metadata = { title: "Edit team" };

const panel = "rounded-card border border-line bg-panel p-4";

export default async function SavedTeamPage(
  props: PageProps<"/builder/[teamId]">,
) {
  const params = await props.params;
  const teamId = Number(params.teamId);
  if (!Number.isInteger(teamId) || teamId <= 0) notFound();

  const session = await getSession();
  if (!session) {
    redirect(`/sign-in?next=${encodeURIComponent(`/builder/${teamId}`)}`);
  }

  const saved = await getSavedTeam(teamId, session.user.id);
  if (!saved) notFound();

  const searchParams = await props.searchParams;
  const filters = parseCharacterFilters(searchParams);
  const [characters, options] = await Promise.all([
    listCharacters(filters),
    listFilterOptions(),
  ]);

  return (
    <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6">
      <h1 className="text-3xl font-bold lg:sr-only">Edit team: {saved.name}</h1>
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
          urlTeam={saved.team}
          savedTeam={{ id: saved.id, name: saved.name }}
          signedIn
          nextPath={`/builder/${saved.id}`}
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
