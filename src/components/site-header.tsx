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
        <nav aria-label="Main" className="flex">
          {[
            ["/characters", "Characters"],
            ["/builder", "Team builder"],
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
      </div>
    </header>
  );
}
