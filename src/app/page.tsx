export default function Home() {
  return (
    <>
      <main className="flex flex-1 flex-col items-center justify-center gap-6 p-6">
        <div className="flex w-full max-w-md flex-col items-center gap-4 rounded-card border border-line bg-panel p-8 text-center">
          <h1 className="text-5xl font-bold tracking-tight">
            Zen<span className="text-accent">kai</span>
          </h1>
          <p className="text-fg-secondary">
            See which buffs actually reach your team.
          </p>
          <span className="rounded-full bg-accent-soft px-3 py-1 text-sm font-medium text-accent-soft-fg">
            In development
          </span>
        </div>
      </main>
      <footer className="p-6 text-center text-xs text-fg-muted">
        Fan project, not affiliated with Bandai Namco. Character data from
        legends.dbz.space.
      </footer>
    </>
  );
}
