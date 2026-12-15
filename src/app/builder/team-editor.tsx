"use client";

import Link from "next/link";
import {
  useEffect,
  useLayoutEffect,
  useState,
  useSyncExternalStore,
} from "react";
import { ElementBadge } from "@/components/badges";
import { ELEMENT_CLASSES } from "@/lib/characters/elements";
import { initials } from "@/lib/characters/initials";
import {
  dismissUndo,
  dispatchTeam,
  openTeamFromUrl,
  undoOpenedTeam,
  useReplacedTeam,
  useTeam,
} from "@/lib/team/store";
import {
  BATTLE_SLOTS,
  EMPTY_TEAM,
  SUPPORT_SLOTS,
  Z_LABELS,
  Z_LEVELS,
  teamProblem,
  unitCount,
  type Slot,
  type Team,
  type ZLevel,
} from "@/lib/team/team";
import { TEAM_PARAM_KEYS, encodeTeam } from "@/lib/team/url";

const noopSubscribe = () => () => {};

function slotLabel(index: number) {
  return index < 3 ? `battle slot ${index + 1}` : `support slot ${index - 2}`;
}

export function TeamEditor({ urlTeam }: { urlTeam: Team | null }) {
  const stored = useTeam();
  // false while rendering on the server and hydrating, true after.
  const isClient = useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false,
  );
  const team = isClient ? stored : (urlTeam ?? EMPTY_TEAM);

  const [selected, setSelected] = useState<number | null>(null);
  const replaced = useReplacedTeam();

  // A team in the URL (a shared link or a reload) becomes the current team.
  // Layout effect: runs before the browser paints, so the old team never flashes.
  useLayoutEffect(() => {
    if (urlTeam) openTeamFromUrl(urlTeam);
  }, [urlTeam]);

  // Keep the URL in step with the team, without a server round trip or a
  // history entry per edit. Other params (the character filters) are kept.
  useEffect(() => {
    if (!isClient) return;
    const params = new URLSearchParams(window.location.search);
    for (const key of TEAM_PARAM_KEYS) params.delete(key);
    for (const [key, value] of Object.entries(encodeTeam(team))) {
      params.set(key, value);
    }
    const next = `${window.location.pathname}${params.size ? `?${params}` : ""}`;
    if (next !== window.location.pathname + window.location.search) {
      window.history.replaceState(null, "", next);
    }
  }, [team, isClient]);

  function onSlot(index: number) {
    if (selected === null) {
      if (team.slots[index]) setSelected(index);
      return;
    }
    if (selected !== index) {
      dispatchTeam({ type: "swap", from: selected, to: index });
    }
    setSelected(null);
  }

  const selectedUnit = selected === null ? null : team.slots[selected];
  const problem = teamProblem(team);

  const slotProps = (index: number) => ({
    index,
    unit: team.slots[index],
    isLeader: team.slots[index]?.id === team.leaderId,
    isSelected: selected === index,
    isMoving: selected !== null,
    onSelect: () => onSlot(index),
  });

  return (
    <section
      aria-label="Team"
      className="flex flex-col gap-4 rounded-card border border-line bg-panel p-4"
    >
      {replaced && (
        <div className="flex items-center justify-between gap-3 rounded-button bg-accent-soft px-4 py-2 text-sm text-accent-soft-fg">
          <p>Opened a shared team. Your previous team was replaced.</p>
          <div className="flex gap-1">
            <button
              type="button"
              onClick={undoOpenedTeam}
              className="min-h-touch rounded-button px-3 font-semibold hover:underline"
            >
              Undo
            </button>
            <button
              type="button"
              aria-label="Dismiss"
              onClick={dismissUndo}
              className="min-h-touch rounded-button px-3"
            >
              ×
            </button>
          </div>
        </div>
      )}

      <div className="flex items-baseline justify-between">
        <h2 className="font-display text-sm font-bold tracking-widest uppercase">
          Battle
        </h2>
        <p className="text-sm text-fg-muted">Slot 1 enters first</p>
      </div>
      <ol className="grid grid-cols-3 gap-2">
        {BATTLE_SLOTS.map((i) => (
          <SlotCard key={i} {...slotProps(i)} />
        ))}
      </ol>

      <h2 className="font-display text-sm font-bold tracking-widest uppercase">
        Support
      </h2>
      <ol className="grid grid-cols-3 gap-2">
        {SUPPORT_SLOTS.map((i) => (
          <SlotCard key={i} {...slotProps(i)} />
        ))}
      </ol>

      {selectedUnit && (
        <div className="flex flex-wrap items-center gap-2 rounded-button border border-line-strong p-2">
          <p className="w-full px-1 text-sm text-fg-secondary">
            {selectedUnit.name}: tap another slot to swap or move it.
          </p>
          <button
            type="button"
            disabled={selectedUnit.id === team.leaderId}
            onClick={() => {
              dispatchTeam({ type: "makeLeader", id: selectedUnit.id });
              setSelected(null);
            }}
            className="min-h-touch rounded-button border border-accent px-4 text-sm font-semibold text-accent disabled:opacity-40"
          >
            Make leader
          </button>
          <button
            type="button"
            onClick={() => {
              dispatchTeam({ type: "remove", id: selectedUnit.id });
              setSelected(null);
            }}
            className="min-h-touch rounded-button border border-line-strong px-4 text-sm"
          >
            Remove
          </button>
          <button
            type="button"
            onClick={() => setSelected(null)}
            className="min-h-touch rounded-button px-4 text-sm text-fg-muted"
          >
            Cancel
          </button>
        </div>
      )}

      <p
        aria-live="polite"
        className="rounded-button bg-warn-bg px-4 py-3 text-sm text-warn"
      >
        {problem ?? "Team ready."}{" "}
        {unitCount(team) > 0 &&
          "Tap a unit to swap it, make it leader or remove it."}
      </p>

      <div className="flex flex-col gap-1">
        <button
          type="button"
          disabled
          className="min-h-touch rounded-button bg-accent px-4 font-semibold text-accent-fg disabled:cursor-not-allowed disabled:opacity-50"
        >
          Analyze
        </button>
        <p className="text-center text-xs text-fg-muted">
          Analyze is coming soon.
        </p>
      </div>
    </section>
  );
}

function SlotCard({
  index,
  unit,
  isLeader,
  isSelected,
  isMoving,
  onSelect,
}: {
  index: number;
  unit: Slot;
  isLeader: boolean;
  isSelected: boolean;
  isMoving: boolean;
  onSelect: () => void;
}) {
  const number = (
    <span className="flex size-6 items-center justify-center rounded-full border border-line-strong text-xs">
      {index + 1}
    </span>
  );

  if (!unit) {
    return (
      <li className="flex min-h-40 flex-col rounded-card border border-dashed border-line-strong p-2">
        {number}
        {isMoving ? (
          <button
            type="button"
            onClick={onSelect}
            className="mt-2 flex flex-1 items-center justify-center rounded-xl text-sm text-fg-secondary hover:bg-panel-raised"
          >
            Move here
            <span className="sr-only"> to {slotLabel(index)}</span>
          </button>
        ) : (
          <>
            <Link
              href="/characters"
              className="mt-2 flex flex-1 flex-col items-center justify-center gap-1 rounded-xl text-sm text-fg-secondary hover:bg-panel-raised lg:hidden"
            >
              <span aria-hidden className="text-2xl">
                +
              </span>
              Add unit
              <span className="sr-only"> to {slotLabel(index)}</span>
            </Link>
            <p className="mt-2 hidden flex-1 items-center justify-center text-center text-xs text-fg-muted lg:flex">
              Add with + in the list
            </p>
          </>
        )}
      </li>
    );
  }

  return (
    <li
      className={`flex flex-col gap-2 rounded-card border p-2 ${
        isSelected
          ? "border-accent bg-accent-soft"
          : isLeader
            ? "border-accent"
            : "border-line-strong"
      }`}
    >
      <button
        type="button"
        aria-pressed={isSelected}
        onClick={onSelect}
        aria-label={`${unit.name}, ${slotLabel(index)}${isLeader ? ", leader" : ""}`}
        className="flex flex-col gap-2 text-left"
      >
        <span className="flex items-center justify-between">
          {number}
          {isLeader && (
            <span className="rounded-md bg-accent px-1.5 py-0.5 text-[10px] font-bold text-accent-fg">
              LEADER
            </span>
          )}
        </span>
        <span
          aria-hidden
          className={`flex aspect-4/3 items-end rounded-xl p-2 font-display text-xl font-bold ${ELEMENT_CLASSES[unit.element]}`}
        >
          {initials(unit.name)}
        </span>
        <span className="text-sm leading-tight font-medium">{unit.name}</span>
      </button>
      <div className="mt-auto flex flex-col items-start gap-1.5 sm:flex-row sm:items-center sm:justify-between">
        <ElementBadge element={unit.element} />
        <label className="relative w-full sm:w-auto">
          <span className="sr-only">Z level for {unit.name}</span>
          <select
            value={unit.z}
            onChange={(e) =>
              dispatchTeam({
                type: "setZ",
                id: unit.id,
                z: Number(e.target.value) as ZLevel,
              })
            }
            className="min-h-touch w-full appearance-none rounded-button border border-line-strong bg-panel pr-6 pl-2 text-sm"
          >
            {Z_LEVELS.map((z) => (
              <option key={z} value={z}>
                Z {Z_LABELS[z]}
              </option>
            ))}
          </select>
          <span
            aria-hidden
            className="pointer-events-none absolute top-1/2 right-2 -translate-y-1/2 text-xs"
          >
            ▾
          </span>
        </label>
      </div>
    </li>
  );
}
