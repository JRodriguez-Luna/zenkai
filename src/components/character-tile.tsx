import Link from "next/link";
import { AddToTeamButton } from "@/components/add-to-team-button";
import { ElementBadge, RarityLabel } from "@/components/badges";
import { ELEMENT_CLASSES } from "@/lib/characters/elements";
import { initials } from "@/lib/characters/initials";
import type { CharacterListItem } from "@/lib/characters/queries";

export function CharacterTile({ character }: { character: CharacterListItem }) {
  return (
    // The link stretches over the whole card (after:inset-0); the "+" button sits above it.
    <div className="relative flex h-full flex-col gap-2 rounded-card border border-line bg-panel p-2 transition-colors hover:border-line-strong has-[a:focus-visible]:outline-2 has-[a:focus-visible]:outline-accent">
      <div
        aria-hidden
        className={`flex aspect-4/3 items-end rounded-xl p-2 font-display text-2xl font-bold ${ELEMENT_CLASSES[character.element]}`}
      >
        {initials(character.name)}
      </div>
      <Link
        href={`/characters/${character.slug}`}
        className="text-sm leading-tight font-medium outline-none after:absolute after:inset-0 after:rounded-card"
      >
        {character.name}
      </Link>
      <RarityLabel
        rarity={character.rarity}
        isLegendsLimited={character.isLegendsLimited}
      />
      <div className="mt-auto flex items-center justify-between gap-1">
        <ElementBadge element={character.element} />
        <AddToTeamButton character={character} />
      </div>
    </div>
  );
}
