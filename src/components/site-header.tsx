import Link from "next/link";

export function SiteHeader() {
  return (
    <header className="border-b border-line">
      <div className="mx-auto flex h-14 w-full max-w-6xl items-center gap-4 px-4">
        <Link
          href="/"
          className="font-display text-xl font-bold tracking-[0.2em]"
        >
          ZEN<span className="text-accent">KAI</span>
        </Link>
        <nav aria-label="Main">
          <Link
            href="/characters"
            className="inline-flex min-h-touch items-center rounded-button px-3 text-fg-secondary hover:text-fg"
          >
            Characters
          </Link>
        </nav>
      </div>
    </header>
  );
}
