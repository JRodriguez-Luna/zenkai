"use client";

import Link from "next/link";
import { ELEMENT_CLASSES } from "@/lib/characters/elements";
import { useTeam } from "@/lib/team/store";
import { SLOT_COUNT, unitCount } from "@/lib/team/team";
import { encodeTeam } from "@/lib/team/url";

/** Bottom bar on /characters: the team so far and a link to the builder that carries it. */
export function TeamBar() {
  const team = useTeam();
  const href = `/builder?${new URLSearchParams(encodeTeam(team))}`.replace(
    /\?$/,
    "",
  );

  return (
    <div className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-bg/95 backdrop-blur">
      <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-3 px-4 py-3">
        <ol className="flex gap-1" aria-label="Team slots">
          {team.slots.map((unit, i) => (
            <li
              key={i}
              className={`size-5 rounded-md ${
                unit
                  ? ELEMENT_CLASSES[unit.element]
                  : "border border-dashed border-line-strong"
              }`}
            >
              <span className="sr-only">{unit ? unit.name : "Empty slot"}</span>
            </li>
          ))}
        </ol>
        <Link
          href={href}
          className="inline-flex min-h-touch items-center rounded-button bg-accent px-3 text-sm font-semibold whitespace-nowrap text-accent-fg hover:brightness-110"
        >
          Team {unitCount(team)}/{SLOT_COUNT} · Builder →
        </Link>
      </div>
    </div>
  );
}
