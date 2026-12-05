import type { Element, Rarity } from "@/lib/characters/data";
import { ELEMENT_CLASSES, RARITY_LABELS } from "@/lib/characters/elements";

export function ElementBadge({ element }: { element: Element }) {
  return (
    <span
      className={`rounded-md px-1.5 py-0.5 text-xs font-bold ${ELEMENT_CLASSES[element]}`}
    >
      {element}
    </span>
  );
}

export function RarityLabel({
  rarity,
  isLegendsLimited,
}: {
  rarity: Rarity;
  isLegendsLimited: boolean;
}) {
  return (
    <span className="inline-flex items-center gap-1.5 text-xs text-fg-muted">
      {RARITY_LABELS[rarity]}
      {isLegendsLimited && (
        <span className="rounded-md bg-accent-soft px-1.5 py-0.5 font-bold text-accent-soft-fg">
          <span aria-hidden>LL</span>
          <span className="sr-only">Legends Limited</span>
        </span>
      )}
    </span>
  );
}
