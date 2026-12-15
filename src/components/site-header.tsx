import Link from "next/link";
import { signOutAction } from "@/lib/auth/actions";
import { getSession } from "@/lib/auth/session";

export async function SiteHeader() {
  const session = await getSession();

  return (
    <header className="border-b border-line">
      <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center gap-x-4 gap-y-1 px-4 py-2 sm:h-14 sm:flex-nowrap sm:py-0">
        <Link
          href="/"
          className="font-display text-xl font-bold tracking-[0.2em]"
        >
          ZEN<span className="text-accent">KAI</span>
        </Link>
        <nav aria-label="Main" className="flex">
          {[
            ["/characters", "Characters"],
            ["/builder", "Team builder"],
            ...(session ? [["/profile", "Profile"]] : []),
          ].map(([href, label]) => (
            <Link
              key={href}
              href={href}
              className="inline-flex min-h-touch items-center rounded-button px-3 text-fg-secondary hover:text-fg"
            >
              {label}
            </Link>
          ))}
        </nav>
        <div className="ml-auto flex min-w-0 items-center gap-2">
          {session ? (
            <>
              <span
                className="max-w-32 truncate text-sm text-fg-muted sm:max-w-48"
                title={session.user.email}
              >
                {session.user.email}
              </span>
              <form action={signOutAction}>
                <button
                  type="submit"
                  className="inline-flex min-h-touch items-center rounded-button px-3 text-fg-secondary hover:text-fg"
                >
                  Sign out
                </button>
              </form>
            </>
          ) : (
            <Link
              href="/sign-in"
              className="inline-flex min-h-touch items-center rounded-button px-3 text-fg-secondary hover:text-fg"
            >
              Sign in
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
