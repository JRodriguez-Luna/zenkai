import Link from "next/link";

export default function Home() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-6 p-6">
      <div className="flex w-full max-w-md flex-col items-center gap-4 rounded-card border border-line bg-panel p-8 text-center">
        <h1 className="text-5xl font-bold tracking-tight">
          Zen<span className="text-accent">kai</span>
        </h1>
        <p className="text-fg-secondary">
          See which buffs actually reach your team.
        </p>
        <Link
          href="/characters"
          className="inline-flex min-h-touch items-center rounded-button bg-accent px-5 font-semibold text-accent-fg hover:brightness-110"
        >
          Browse characters
        </Link>
      </div>
    </main>
  );
}
