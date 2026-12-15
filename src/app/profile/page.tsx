import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth/session";
import { listSavedTeams } from "@/lib/team/queries";

export const metadata: Metadata = { title: "Profile" };

const dateFormat = new Intl.DateTimeFormat("en-US", {
  dateStyle: "medium",
  timeZone: "UTC",
});

export default async function ProfilePage() {
  const session = await getSession();
  if (!session) redirect("/sign-in?next=%2Fprofile");

  const teams = await listSavedTeams(session.user.id);

  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-6">
      <header>
        <h1 className="text-3xl font-bold">Profile</h1>
        <p className="mt-1 text-sm text-fg-muted">{session.user.email}</p>
      </header>

      <section aria-labelledby="saved-teams-heading" className="mt-6">
        <div className="flex items-baseline justify-between gap-3">
          <h2 id="saved-teams-heading" className="text-xl font-bold">
            Saved teams
          </h2>
          <Link
            href="/builder"
            className="inline-flex min-h-touch items-center text-sm font-semibold text-accent-soft-fg underline underline-offset-4 hover:text-accent"
          >
            New team
          </Link>
        </div>

        {teams.length === 0 ? (
          <p className="mt-3 rounded-card border border-line bg-panel p-4 text-fg-secondary">
            No saved teams yet.{" "}
            <Link
              href="/builder"
              className="inline-flex min-h-touch items-center text-accent-soft-fg underline underline-offset-4 hover:text-accent"
            >
              Build one
            </Link>{" "}
            and press Save.
          </p>
        ) : (
          <ul className="mt-3 flex flex-col gap-2">
            {teams.map((team) => (
              <li key={team.id}>
                <Link
                  href={`/builder/${team.id}`}
                  className="flex min-h-touch flex-wrap items-center justify-between gap-x-4 gap-y-1 rounded-card border border-line bg-panel px-4 py-3 hover:border-accent"
                >
                  <span className="font-semibold">{team.name}</span>
                  <span className="text-sm text-fg-muted">
                    Updated {dateFormat.format(team.updatedAt)}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}
