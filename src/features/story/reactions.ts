import { useSyncExternalStore } from 'react';
import { supabase } from '@/lib/supabase';
import { uuid } from '@/lib/uuid';

/**
 * Guest reactions on story photos. No sign-in: each browser gets a random id (kept in localStorage)
 * and the database functions only ever count reactions and tell this browser which ones are its own.
 *
 * Until the reactions migration is applied on Supabase, reactions run in 'local' mode: they work and
 * are remembered on this device, but are not shared. Once the database functions exist, the shared
 * counts take over automatically.
 */

export const REACTION_IDS = ['love', 'haha', 'wow', 'cheers'] as const;
export type ReactionId = (typeof REACTION_IDS)[number];
export type Tally = { total: number; mine: boolean };
type PhotoTallies = Partial<Record<ReactionId, Tally>>;

type State = {
  status: 'idle' | 'loading' | 'ready' | 'local' | 'error';
  byPhoto: Readonly<Record<string, PhotoTallies>>;
};

const STORAGE_KEY = 'ls-wedding-guest';
const LOCAL_KEY = 'ls-wedding-reactions';
const EMPTY: Tally = { total: 0, mine: false };

let state: State = { status: 'idle', byPhoto: {} };
const listeners = new Set<() => void>();
const inFlight = new Set<string>();
let guestId: string | null = null;

function setState(next: State) {
  state = next;
  listeners.forEach((l) => l());
}

function setTally(photoId: string, reaction: ReactionId, tally: Tally) {
  setState({
    ...state,
    byPhoto: { ...state.byPhoto, [photoId]: { ...state.byPhoto[photoId], [reaction]: tally } },
  });
}

function guest(): string {
  if (guestId) return guestId;
  try {
    guestId = localStorage.getItem(STORAGE_KEY);
    if (!guestId) {
      guestId = uuid();
      localStorage.setItem(STORAGE_KEY, guestId);
    }
  } catch {
    // Private mode or blocked storage: reactions still work for this visit.
    guestId = guestId ?? uuid();
  }
  return guestId;
}

type Row = { photo_id: string; reaction: ReactionId; total: number; mine: boolean };

type LocalStore = Record<string, ReactionId[]>;

function readLocal(): LocalStore {
  try {
    const parsed = JSON.parse(localStorage.getItem(LOCAL_KEY) ?? '{}') as unknown;
    return parsed && typeof parsed === 'object' ? (parsed as LocalStore) : {};
  } catch {
    return {};
  }
}

function writeLocal(store: LocalStore) {
  try {
    localStorage.setItem(LOCAL_KEY, JSON.stringify(store));
  } catch {
    // Storage blocked: reactions still work until the page is closed.
  }
}

const fromLocal = (store: LocalStore) =>
  Object.fromEntries(
    Object.entries(store).map(([photoId, ids]) => [
      photoId,
      Object.fromEntries(ids.filter((r) => REACTION_IDS.includes(r)).map((r) => [r, { total: 1, mine: true }])) as PhotoTallies,
    ]),
  );

/** The database functions are missing (migration not applied yet), as opposed to a passing outage. */
const isMissingFunction = (error: { code?: string; message?: string } | null) =>
  !!error && (error.code === 'PGRST202' || /could not find the function/i.test(error.message ?? ''));

export async function loadReactions() {
  if (state.status === 'loading' || state.status === 'ready') return;
  setState({ ...state, status: 'loading' });
  const { data, error } = await supabase.rpc('get_photo_reactions', { p_client: guest() });
  if (isMissingFunction(error)) {
    setState({ status: 'local', byPhoto: fromLocal(readLocal()) });
    return;
  }
  if (error || !Array.isArray(data)) {
    console.error('Could not load photo reactions:', error?.message);
    setState({ ...state, status: 'error' });
    return;
  }
  const byPhoto = (data as Row[]).reduce<Record<string, PhotoTallies>>((acc, r) => {
    if (!REACTION_IDS.includes(r.reaction)) return acc;
    return { ...acc, [r.photo_id]: { ...acc[r.photo_id], [r.reaction]: { total: r.total, mine: r.mine } } };
  }, {});
  setState({ status: 'ready', byPhoto: { ...byPhoto, ...state.byPhoto } });
}

/** Adds or removes this guest's reaction. Updates instantly and rolls back if the server refuses. */
export async function toggleReaction(photoId: string, reaction: ReactionId): Promise<boolean> {
  const key = `${photoId}:${reaction}`;
  if (inFlight.has(key)) return false;
  inFlight.add(key);
  const before = state.byPhoto[photoId]?.[reaction] ?? EMPTY;
  setTally(photoId, reaction, { total: Math.max(0, before.total + (before.mine ? -1 : 1)), mine: !before.mine });

  if (state.status === 'local') {
    const store = readLocal();
    const mine = store[photoId] ?? [];
    const next = before.mine ? mine.filter((r) => r !== reaction) : [...mine.filter((r) => r !== reaction), reaction];
    writeLocal({ ...store, [photoId]: next });
    inFlight.delete(key);
    return true;
  }

  try {
    const { data, error } = await supabase.rpc('toggle_photo_reaction', {
      p_photo: photoId,
      p_reaction: reaction,
      p_client: guest(),
    });
    const row = Array.isArray(data) ? (data[0] as Tally | undefined) : undefined;
    if (error || !row) throw new Error(error?.message ?? 'No result');
    setTally(photoId, reaction, { total: row.total, mine: row.mine });
    return true;
  } catch (err) {
    console.error('Could not save reaction:', err);
    setTally(photoId, reaction, before);
    return false;
  } finally {
    inFlight.delete(key);
  }
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
};
const snapshot = () => state;

export function useReactions() {
  return useSyncExternalStore(subscribe, snapshot);
}

export const tallyOf = (s: State, photoId: string, reaction: ReactionId): Tally => s.byPhoto[photoId]?.[reaction] ?? EMPTY;

export const totalFor = (s: State, photoId: string) =>
  REACTION_IDS.reduce((n, r) => n + (s.byPhoto[photoId]?.[r]?.total ?? 0), 0);
