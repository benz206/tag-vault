import { useSyncExternalStore } from 'react';
import type { TagColumn } from '@/components/Tagbox';
import { TAG_SORTS } from '@/utils';

const PREFS_KEY = 'taglist-prefs';

export type SortKey = 'default' | (typeof TAG_SORTS)[number]['key'];

export const COLUMNS: { key: TagColumn; label: string }[] = [
  { key: 'description', label: 'Description' },
  { key: 'owner', label: 'Owner' },
  { key: 'uses', label: 'Uses' },
  { key: 'created', label: 'Created' }
];

type Prefs = { view: 'list' | 'grid'; sort: SortKey; columns: TagColumn[] };

const DEFAULT_PREFS: Prefs = {
  view: 'list',
  sort: 'default',
  columns: COLUMNS.map((c) => c.key)
};

const prefsListeners = new Set<() => void>();
let memoryPrefs: string | null = null;

function subscribePrefs(listener: () => void) {
  prefsListeners.add(listener);
  return () => prefsListeners.delete(listener);
}

function readPrefs(): string | null {
  if (memoryPrefs !== null) return memoryPrefs;
  try {
    return localStorage.getItem(PREFS_KEY);
  } catch {
    return null;
  }
}

function parsePrefs(raw: string | null): Prefs {
  if (!raw) return DEFAULT_PREFS;
  try {
    const prefs = { ...DEFAULT_PREFS, ...JSON.parse(raw) };
    return Array.isArray(prefs.columns) ? prefs : DEFAULT_PREFS;
  } catch {
    return DEFAULT_PREFS;
  }
}

export function useTaglistPrefs() {
  const raw = useSyncExternalStore(subscribePrefs, readPrefs, () => null);
  const prefs = parsePrefs(raw);

  function update(next: Partial<Prefs>) {
    memoryPrefs = JSON.stringify({ ...prefs, ...next });
    try {
      localStorage.setItem(PREFS_KEY, memoryPrefs);
    } catch {}
    prefsListeners.forEach((listener) => listener());
  }

  return [prefs, update] as const;
}
