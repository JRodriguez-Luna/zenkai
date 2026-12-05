import { useSyncExternalStore } from "react";
import {
  EMPTY_TEAM,
  normalizeTeam,
  teamReducer,
  teamSchema,
  type Team,
  type TeamAction,
} from "./team";

/**
 * The unsaved team the player is building, kept in localStorage so it follows
 * them between /characters and /builder and survives a reload. Client-only:
 * the server never sees it until Save or Analyze.
 */
const STORAGE_KEY = "zenkai.team.v1";

let current: Team | undefined;
const listeners = new Set<() => void>();

/** Parses stored JSON; anything old, edited or broken becomes an empty team. */
export function readStoredTeam(raw: string | null): Team {
  try {
    const parsed = teamSchema.safeParse(JSON.parse(raw ?? "null"));
    return parsed.success ? normalizeTeam(parsed.data) : EMPTY_TEAM;
  } catch {
    return EMPTY_TEAM;
  }
}

function getSnapshot(): Team {
  current ??= readStoredTeam(window.localStorage.getItem(STORAGE_KEY));
  return current;
}

// During server rendering and hydration there is no localStorage.
const getServerSnapshot = () => EMPTY_TEAM;

function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (event: StorageEvent) => {
    if (event.key !== STORAGE_KEY) return;
    current = undefined; // another tab changed the team
    listener();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

export function dispatchTeam(action: TeamAction): void {
  const next = teamReducer(getSnapshot(), action);
  if (next === current) return;
  current = next;
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  listeners.forEach((listener) => listener());
}

export function useTeam(): Team {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
