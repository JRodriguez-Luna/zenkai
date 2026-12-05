"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { ELEMENTS, RARITIES } from "@/lib/characters/data";
import { RARITY_LABELS } from "@/lib/characters/elements";
import type { CharacterFilters as Filters } from "@/lib/characters/filters";

const SEARCH_DELAY_MS = 250;

const chip =
  "inline-flex min-h-touch shrink-0 items-center rounded-full border px-4 text-sm";
const chipIdle = "border-line-strong bg-panel text-fg-secondary";
const chipActive = "border-accent bg-accent-soft text-accent-soft-fg";

export function CharacterFilters({
  filters,
  tags,
  episodes,
}: {
  filters: Filters;
  tags: string[];
  episodes: string[];
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();
  // The URL is the source of truth. `draft` only holds text typed since the
  // last URL update, so Back, Forward and links always show the URL's q.
  const [draft, setDraft] = useState<string | null>(null);
  const query = draft ?? searchParams.get("q") ?? "";
  const searchTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => () => clearTimeout(searchTimer.current), []);

  function update(
    changes: Record<string, string | undefined>,
    alongside?: () => void,
  ) {
    // Read the live URL, not the hook: the team builder rewrites its own
    // params with history.replaceState, and those must survive.
    const params = new URLSearchParams(window.location.search);
    for (const [key, value] of Object.entries(changes)) {
      if (value) params.set(key, value);
      else params.delete(key);
    }
    const qs = params.toString();
    startTransition(() => {
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
      alongside?.();
    });
  }

  function onSearch(value: string) {
    setDraft(value);
    clearTimeout(searchTimer.current);
    // Keep the raw text in the URL (the server trims it) so a pause after a
    // space doesn't delete the space. Clearing the draft in the same
    // transition commits it together with the new URL.
    searchTimer.current = setTimeout(
      () => update({ q: value || undefined }, () => setDraft(null)),
      SEARCH_DELAY_MS,
    );
  }

  const selects = [
    {
      key: "tag",
      label: "Tag",
      all: "All tags",
      value: filters.tag,
      options: tags.map((t) => [t, t]),
    },
    {
      key: "element",
      label: "Element",
      all: "All elements",
      value: filters.element,
      options: ELEMENTS.map((e) => [e, e]),
    },
    {
      key: "rarity",
      label: "Rarity",
      all: "All rarities",
      value: filters.rarity,
      options: RARITIES.map((r) => [r, RARITY_LABELS[r]]),
    },
    {
      key: "episode",
      label: "Episode",
      all: "All episodes",
      value: filters.episode,
      options: episodes.map((e) => [e, e]),
    },
  ];

  return (
    <div className="mt-4 flex flex-col gap-3">
      <div className="relative">
        <input
          type="search"
          value={query}
          onChange={(e) => onSearch(e.target.value)}
          placeholder="Search by name"
          aria-label="Search characters by name"
          className="min-h-touch w-full rounded-button border border-line-strong bg-panel px-4 text-fg placeholder:text-fg-muted focus:border-accent focus:outline-none"
        />
        {isPending && (
          <span className="pointer-events-none absolute top-1/2 right-4 -translate-y-1/2 text-xs text-fg-muted">
            Searching…
          </span>
        )}
      </div>

      <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
        {selects.map((s) => (
          <label key={s.key} className="relative shrink-0">
            <span className="sr-only">{s.label}</span>
            <select
              value={s.value ?? ""}
              onChange={(e) => update({ [s.key]: e.target.value || undefined })}
              className={`${chip} appearance-none pr-8 ${s.value ? chipActive : chipIdle}`}
            >
              <option value="">{s.all}</option>
              {s.options.map(([value, text]) => (
                <option key={value} value={value}>
                  {text}
                </option>
              ))}
            </select>
            <span
              aria-hidden
              className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-xs"
            >
              ▾
            </span>
          </label>
        ))}
        <button
          type="button"
          aria-pressed={filters.ll}
          onClick={() => update({ ll: filters.ll ? undefined : "1" })}
          className={`${chip} ${filters.ll ? chipActive : chipIdle}`}
        >
          Legends Limited
        </button>
      </div>
    </div>
  );
}
