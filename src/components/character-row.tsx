import Link from "next/link";
import { AddToTeamButton } from "@/components/add-to-team-button";
import { ElementBadge, RarityLabel } from "@/components/badges";
import { ELEMENT_CLASSES } from "@/lib/characters/elements";
import { initials } from "@/lib/characters/initials";
import type { CharacterListItem } from "@/lib/characters/queries";

/** Compact list row for the builder's character panel (web). */
export function CharacterRow({ character }: { character: CharacterListItem }) {
  return (
    <div className="flex items-center gap-3 border-b border-line py-2">
      <div
        aria-hidden
        className={`flex size-10 shrink-0 items-center justify-center rounded-lg font-display text-sm font-bold ${ELEMENT_CLASSES[character.element]}`}
      >
        {initials(character.name)}
      </div>
      <div className="flex min-w-0 flex-1 flex-col">
        <Link
          href={`/characters/${character.slug}`}
          className="truncate font-medium hover:text-accent"
        >
          {character.name}
        </Link>
        <RarityLabel
          rarity={character.rarity}
          isLegendsLimited={character.isLegendsLimited}
        />
      </div>
      <ElementBadge element={character.element} />
      <AddToTeamButton character={character} />
    </div>
  );
}
