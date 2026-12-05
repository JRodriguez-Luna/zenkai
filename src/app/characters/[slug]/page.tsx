import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ElementBadge, RarityLabel } from "@/components/badges";
import type { Abilities, ZAbility } from "@/lib/characters/data";
import { ELEMENT_CLASSES } from "@/lib/characters/elements";
import { initials } from "@/lib/characters/initials";
import { getCharacterBySlug } from "@/lib/characters/queries";

const Z_LEVELS: (keyof ZAbility)[] = ["I", "II", "III", "IV"];

const chipLink =
  "inline-flex min-h-touch items-center rounded-full border border-line-strong bg-panel px-4 text-sm text-fg-secondary hover:border-accent hover:text-fg";

export async function generateMetadata(
  props: PageProps<"/characters/[slug]">,
): Promise<Metadata> {
  const character = await getCharacterBySlug((await props.params).slug);
  return { title: character?.name ?? "Character not found" };
}

export default async function CharacterPage(
  props: PageProps<"/characters/[slug]">,
) {
  const character = await getCharacterBySlug((await props.params).slug);
  if (!character) notFound();

  const tags = character.tags.filter((t) => t.kind === "tag");
  const { abilities } = character;

  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6">
      <Link
        href="/characters"
        className="inline-flex min-h-touch items-center text-sm text-fg-muted hover:text-fg"
      >
        ← Characters
      </Link>

      <header className="mt-2 flex items-center gap-4">
        <div
          aria-hidden
          className={`flex size-20 shrink-0 items-end rounded-card p-2 font-display text-3xl font-bold ${ELEMENT_CLASSES[character.element]}`}
        >
          {initials(character.name)}
        </div>
        <div className="flex flex-col gap-1.5">
          <h1 className="text-3xl leading-tight font-bold">{character.name}</h1>
          <div className="flex items-center gap-2">
            <ElementBadge element={character.element} />
            <RarityLabel
              rarity={character.rarity}
              isLegendsLimited={character.isLegendsLimited}
            />
          </div>
        </div>
      </header>

      <ul className="mt-4 flex flex-wrap gap-2" aria-label="Episode and tags">
        <li>
          <Link
            href={`/characters?episode=${encodeURIComponent(character.episode)}`}
            className={chipLink}
          >
            {character.episode}
          </Link>
        </li>
        {tags.map((t) => (
          <li key={t.name}>
            <Link
              href={`/characters?tag=${encodeURIComponent(t.name)}`}
              className={chipLink}
            >
              {t.name}
            </Link>
          </li>
        ))}
      </ul>

      <div className="mt-6 grid gap-4 lg:grid-cols-2 lg:items-start">
        <section className="rounded-card border border-line bg-panel p-4">
          <h2 className="text-xl font-bold">Z-Ability</h2>
          <dl className="mt-3 flex flex-col gap-3">
            {Z_LEVELS.map((level) => (
              <div key={level} className="flex gap-3">
                <dt className="w-10 shrink-0 font-display font-bold text-accent">
                  Z {level}
                </dt>
                <dd className="whitespace-pre-line text-fg-secondary">
                  {character.zAbility[level]}
                </dd>
              </div>
            ))}
          </dl>
        </section>

        <section className="flex flex-col gap-5 rounded-card border border-line bg-panel p-4">
          <h2 className="text-xl font-bold">Abilities</h2>
          <AbilityGroup title="Main ability" items={[abilities.main]} />
          <AbilityGroup title="Unique abilities" items={abilities.unique} />
          <AbilityGroup title="Traits" items={abilities.traits} />
          <AbilityGroup
            title="Special skill"
            items={abilities.specialSkill ? [abilities.specialSkill] : []}
          />
        </section>
      </div>
    </main>
  );
}

function AbilityGroup({
  title,
  items,
}: {
  title: string;
  items: Abilities["unique"];
}) {
  if (items.length === 0) return null;
  return (
    <div>
      <h3 className="text-sm font-semibold tracking-wide text-fg-muted uppercase">
        {title}
      </h3>
      <ul className="mt-2 flex flex-col gap-3">
        {items.map((ability) => (
          <li key={ability.name}>
            <p className="font-semibold">{ability.name}</p>
            <p className="mt-0.5 whitespace-pre-line text-fg-secondary">
              {ability.text}
            </p>
          </li>
        ))}
      </ul>
    </div>
  );
}
