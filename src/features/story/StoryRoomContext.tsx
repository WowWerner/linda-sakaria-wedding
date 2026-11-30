import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

export type RoomMode = 'walk' | 'browse';

export type RoomRequest = {
  mode?: RoomMode;
  /** Start at this chapter's gate (walk) or heading (browse). */
  chapterId?: string;
  /** Start at, and open, this photo (index in the whole story). */
  photoIndex?: number;
};

type Ctx = {
  request: RoomRequest | null;
  openRoom: (r?: RoomRequest) => void;
  closeRoom: () => void;
  /** Warm up the lazy chunks (story data, gallery, three.js) before the guest taps. */
  prefetchRoom: () => void;
};

const StoryRoomContext = createContext<Ctx | null>(null);

export const loadOverlay = () => import('./room/GalleryOverlay');
const loadEngine = () => import('./room/engine');

export function StoryRoomProvider({ children }: { children: ReactNode }) {
  const [request, setRequest] = useState<RoomRequest | null>(null);

  useEffect(() => {
    // A reload while the gallery was open leaves its marker in the URL and history; start clean.
    if (location.hash === '#our-story' || history.state?.storyRoom || history.state?.storyPhoto) {
      history.replaceState(null, '', location.pathname + location.search);
    }
  }, []);

  const openRoom = useCallback((r: RoomRequest = {}) => setRequest({ mode: 'walk', ...r }), []);
  const closeRoom = useCallback(() => setRequest(null), []);
  const prefetchRoom = useCallback(() => {
    loadOverlay().catch(() => undefined);
    loadEngine().catch(() => undefined);
  }, []);
  const value = useMemo(() => ({ request, openRoom, closeRoom, prefetchRoom }), [request, openRoom, closeRoom, prefetchRoom]);
  return <StoryRoomContext.Provider value={value}>{children}</StoryRoomContext.Provider>;
}

export function useStoryRoom() {
  const ctx = useContext(StoryRoomContext);
  if (!ctx) throw new Error('useStoryRoom must be used inside StoryRoomProvider');
  return ctx;
}
