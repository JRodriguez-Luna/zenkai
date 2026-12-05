"use client";

import { dispatchTeam, useTeam } from "@/lib/team/store";
import {
  SLOT_COUNT,
  hasUnit,
  unitCount,
  type CharacterSummary,
} from "@/lib/team/team";

export function AddToTeamButton({
  character,
}: {
  character: CharacterSummary;
}) {
  const team = useTeam();
  const inTeam = hasUnit(team, character.id);
  const full = !inTeam && unitCount(team) === SLOT_COUNT;

  return (
    <button
      type="button"
      aria-pressed={inTeam}
      disabled={full}
      aria-label={
        inTeam
          ? `Remove ${character.name} from team`
          : full
            ? `Team full, can't add ${character.name}`
            : `Add ${character.name} to team`
      }
      onClick={() =>
        dispatchTeam(
          inTeam
            ? { type: "remove", id: character.id }
            : { type: "add", character },
        )
      }
      className={`relative z-10 inline-flex size-touch shrink-0 items-center justify-center rounded-full text-lg font-bold transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${
        inTeam
          ? "bg-accent text-accent-fg hover:brightness-110"
          : "border border-line-strong text-fg hover:border-accent"
      }`}
    >
      <span aria-hidden>{inTeam ? "✓" : "+"}</span>
    </button>
  );
}
