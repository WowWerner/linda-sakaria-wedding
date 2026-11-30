import { useSyncExternalStore } from 'react';
import { supabase } from '@/lib/supabase';
import { uuid } from '@/lib/uuid';

/**
 * Guest reactions on story photos. No sign-in: each browser gets a random id (kept in localStorage)
 * and the database functions only ever count reactions and tell this browser which ones are its own.
 */

export const REACTION_IDS = ['love', 'haha', 'wow', 'cheers'] as const;
export type ReactionId = (typeof REACTION_IDS)[number];
export type Tally = { total: number; mine: boolean };
type PhotoTallies = Partial<Record<ReactionId, Tally>>;

type State = {
  status: 'idle' | 'loading' | 'ready' | 'error';
  byPhoto: Readonly<Record<string, PhotoTallies>>;
};

const STORAGE_KEY = 'ls-wedding-guest';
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

export async function loadReactions() {
  if (state.status === 'loading' || state.status === 'ready') return;
  setState({ ...state, status: 'loading' });
  const { data, error } = await supabase.rpc('get_photo_reactions', { p_client: guest() });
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
