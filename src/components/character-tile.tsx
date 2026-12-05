import Link from "next/link";
import { ElementBadge, RarityLabel } from "@/components/badges";
import { ELEMENT_CLASSES } from "@/lib/characters/elements";
import { initials } from "@/lib/characters/initials";
import type { CharacterListItem } from "@/lib/characters/queries";

export function CharacterTile({ character }: { character: CharacterListItem }) {
  return (
    <Link
      href={`/characters/${character.slug}`}
      className="flex h-full flex-col gap-2 rounded-card border border-line bg-panel p-2 transition-colors hover:border-line-strong focus-visible:outline-2 focus-visible:outline-accent"
    >
      <div
        aria-hidden
        className={`flex aspect-4/3 items-end rounded-xl p-2 font-display text-2xl font-bold ${ELEMENT_CLASSES[character.element]}`}
      >
        {initials(character.name)}
      </div>
      <p className="text-sm leading-tight font-medium">{character.name}</p>
      <div className="mt-auto flex flex-wrap items-center gap-1.5">
        <ElementBadge element={character.element} />
        <RarityLabel
          rarity={character.rarity}
          isLegendsLimited={character.isLegendsLimited}
        />
      </div>
    </Link>
  );
}
