import { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react';
import { DoorOpen, LayoutGrid, X } from 'lucide-react';
import type { RoomMode, RoomRequest } from '@/features/story/StoryRoomContext';
import BrowseGrid from './BrowseGrid';
import Lightbox from './Lightbox';
import { loadReactions } from '@/features/story/reactions';
import { webglAvailable } from './engine';
import type { RoomEngine } from './types';
import './room.css';

const RoomView = lazy(() => import('./RoomView'));

type Props = { request: RoomRequest; onClose: () => void };

/**
 * Full-screen gallery: "Walk" is the 3D room, "Browse" is a plain grid (also the fallback without WebGL).
 * Uses browser history so the phone's back gesture closes the photo first, then the gallery.
 */
export default function GalleryOverlay({ request, onClose }: Props) {
  const [canWalk] = useState(webglAvailable);
  const [mode, setMode] = useState<RoomMode>(canWalk ? request.mode ?? 'walk' : 'browse');
  const [walkMounted, setWalkMounted] = useState(mode === 'walk');
  const [lightbox, setLightbox] = useState<number | null>(null);
  const [notice, setNotice] = useState(canWalk ? '' : 'Showing the photo grid: this browser cannot display the 3D gallery.');
  const engineRef = useRef<RoomEngine | null>(null);
  const lightboxRef = useRef<number | null>(null);
  const onCloseRef = useRef(onClose);
  const replyAfter = useRef(false);
  const pushed = useRef(false);
  onCloseRef.current = onClose;
  lightboxRef.current = lightbox;

  useEffect(() => {
    const root = document.documentElement;
    const prev = root.style.overflow;
    root.style.overflow = 'hidden';
    // One history entry per opening, even when React runs this effect twice in development.
    if (!pushed.current) {
      history.pushState({ storyRoom: true }, '', '#our-story');
      pushed.current = true;
    }
    const onPop = () => {
      if (lightboxRef.current !== null) {
        const last = lightboxRef.current;
        setLightbox(null);
        engineRef.current?.goToPhoto(last, true);
        return;
      }
      onCloseRef.current();
      if (replyAfter.current) {
        window.setTimeout(() => document.getElementById('rsvp')?.scrollIntoView({ behavior: 'smooth' }), 60);
      }
    };
    window.addEventListener('popstate', onPop);
    return () => {
      window.removeEventListener('popstate', onPop);
      root.style.overflow = prev;
    };
  }, []);

  useEffect(() => {
    engineRef.current?.setPaused(mode !== 'walk' || lightbox !== null);
  }, [mode, lightbox]);

  useEffect(() => {
    void loadReactions();
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && lightboxRef.current === null) history.back();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const openPhoto = useCallback((index: number) => {
    history.pushState({ storyPhoto: true }, '');
    setLightbox(index);
  }, []);

  const switchMode = (m: RoomMode) => {
    setMode(m);
    if (m === 'walk') setWalkMounted(true);
  };

  const onUnsupported = useCallback(() => {
    setNotice('Showing the photo grid: the 3D gallery could not start on this device.');
    setMode('browse');
  }, []);

  const reply = useCallback(() => {
    replyAfter.current = true;
    history.back();
  }, []);

  return (
    <div role="dialog" aria-modal aria-label="Our story gallery" className="room-overlay fixed inset-0 z-[60] bg-[#15110d] text-ivory-50">
      {walkMounted && canWalk && (
        <div className={mode === 'walk' ? 'contents' : 'invisible'} aria-hidden={mode !== 'walk'}>
          <Suspense fallback={null}>
            <RoomView
              active={mode === 'walk' && lightbox === null}
              start={{ chapterId: request.chapterId, photoIndex: request.photoIndex }}
              onOpenPhoto={openPhoto}
              onUnsupported={onUnsupported}
              onReply={reply}
              engineRef={engineRef}
            />
          </Suspense>
        </div>
      )}

      {mode === 'browse' && <BrowseGrid startChapterId={request.chapterId} onOpen={openPhoto} />}

      <header className="pointer-events-none absolute inset-x-0 top-0 z-20 flex items-center justify-between gap-3 px-4 pt-[max(0.75rem,env(safe-area-inset-top))]">
        <button type="button" onClick={() => history.back()} aria-label="Close gallery" className="room-btn pointer-events-auto">
          <X className="h-5 w-5" />
        </button>
        {canWalk && (
          <div className="pointer-events-auto ml-auto flex rounded-full border border-white/15 bg-black/40 p-1 backdrop-blur-md" role="tablist" aria-label="Gallery view">
            {(
              [
                ['walk', 'Walk', DoorOpen],
                ['browse', 'Browse', LayoutGrid],
              ] as const
            ).map(([m, label, Icon]) => (
              <button
                key={m}
                type="button"
                role="tab"
                aria-selected={mode === m}
                onClick={() => switchMode(m)}
                className={`flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[11px] uppercase tracking-[0.18em] transition ${
                  mode === m ? 'bg-ivory-50 text-stone-900' : 'text-ivory-200 hover:text-white'
                }`}
              >
                <Icon className="h-3.5 w-3.5" /> {label}
              </button>
            ))}
          </div>
        )}
      </header>

      {notice && mode === 'browse' && (
        <p className="absolute inset-x-4 bottom-6 z-20 mx-auto max-w-md rounded-xl bg-black/60 px-4 py-2 text-center text-xs text-ivory-200 backdrop-blur" role="status">
          {notice}
        </p>
      )}

      {lightbox !== null && <Lightbox index={lightbox} onIndex={setLightbox} onClose={() => history.back()} />}
    </div>
  );
}
