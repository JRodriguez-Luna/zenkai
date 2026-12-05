import Link from "next/link";

export default function CharacterNotFound() {
  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col items-center justify-center gap-4 px-4 py-6 text-center">
      <h1 className="text-2xl font-bold">Character not found</h1>
      <p className="text-fg-secondary">
        It may have been renamed, or the link is wrong.
      </p>
      <Link
        href="/characters"
        className="inline-flex min-h-touch items-center rounded-button bg-accent px-5 font-semibold text-accent-fg hover:brightness-110"
      >
        Browse characters
      </Link>
    </main>
  );
}
