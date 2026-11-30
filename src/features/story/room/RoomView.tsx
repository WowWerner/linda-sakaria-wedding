import { useEffect, useMemo, useRef, useState, type CSSProperties, type MutableRefObject } from 'react';
import { ChevronLeft, ChevronRight, Hand, Loader2, MousePointerClick } from 'lucide-react';
import { couple } from '@/data/wedding';
import { storyCopy } from '@/data/story';
import { chapterTitle, formatLongDate, photoSrc, story } from '@/features/story/story';
import { createRoom } from './engine';
import ReactionBar from './ReactionBar';
import type { RoomEngine, RoomInput, RoomState } from './types';

type Props = {
  active: boolean;
  start: { chapterId?: string; photoIndex?: number };
  onOpenPhoto: (index: number) => void;
  onUnsupported: () => void;
  onReply: () => void;
  engineRef: MutableRefObject<RoomEngine | null>;
};

const touch = typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches;

export default function RoomView({ active, start, onOpenPhoto, onUnsupported, onReply, engineRef }: Props) {
  const hostRef = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<RoomState | null>(null);
  const [ready, setReady] = useState(false);
  const [hint, setHint] = useState(true);
  const [marks, setMarks] = useState<number[]>([]);
  const openRef = useRef(onOpenPhoto);
  openRef.current = onOpenPhoto;
  const { chapters, photos } = story;

  const input = useMemo<Omit<RoomInput, 'onState' | 'onOpenPhoto' | 'onInteract'>>(() => {
    const chapterIndex = new Map(chapters.map((c, i) => [c.id, i]));
    return {
      photos: photos.map((p) => ({ index: p.index, w: p.w, h: p.h, lqip: p.lqip, chapterIndex: chapterIndex.get(p.chapterId) ?? 0, momentId: p.momentId })),
      chapters: chapters.map((c, i) => ({
        label: c.label,
        title: chapterTitle(c, i),
        meta: `Chapter ${i + 1} · ${c.photos.length} photograph${c.photos.length > 1 ? 's' : ''}`,
      })),
      title: {
        names: `${couple.bride.short} & ${couple.groom.short}`,
        title: storyCopy.roomTitle,
        hint: storyCopy.roomSubtitle,
      },
      finale: { date: storyCopy.finaleDate, title: storyCopy.finaleTitle, line: storyCopy.finaleLine },
      src: (index: number, size: 480 | 1024) => photoSrc(photos[index], size),
    };
  }, [chapters, photos]);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    // A fresh canvas per engine: each WebGL context is released with its own canvas.
    const canvas = document.createElement('canvas');
    canvas.className = 'room-canvas';
    canvas.tabIndex = 0;
    canvas.setAttribute('aria-label', 'Gallery room. Scroll, swipe or use the arrow keys to walk through the photos.');
    host.appendChild(canvas);
    let engine: RoomEngine | null = null;
    let cancelled = false;
    createRoom(canvas, {
      ...input,
      onState: (s) => {
        if (s.stop < 0) onUnsupported();
        else setState(s);
      },
      onOpenPhoto: (i) => openRef.current(i),
      onInteract: () => setHint(false),
    })
      .then((e) => {
        if (cancelled) return e.dispose();
        engine = e;
        engineRef.current = e;
        const chapterIndex = start.chapterId ? chapters.findIndex((c) => c.id === start.chapterId) : -1;
        if (start.photoIndex !== undefined) e.goToPhoto(start.photoIndex);
        else if (chapterIndex >= 0) e.goToChapter(chapterIndex);
        setMarks(e.chapterMarks());
        setReady(true);
      })
      .catch(() => onUnsupported());
    return () => {
      cancelled = true;
      engine?.dispose();
      engineRef.current = null;
      canvas.remove();
    };
    // The room is built once per overlay; later navigation goes through engineRef.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    engineRef.current?.setPaused(!active);
  }, [active, engineRef]);

  const chapter = state ? chapters[state.chapterIndex] : chapters[0];
  const chapterIdx = state?.chapterIndex ?? 0;
  const photo = state?.photoIndex != null ? photos[state.photoIndex] : null;
  const engine = engineRef.current;

  return (
    <div className="absolute inset-0 overflow-hidden bg-[#15110d]">
      <div ref={hostRef} className="absolute inset-0" />

      {!ready && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 text-ivory-200">
          <Loader2 className="h-6 w-6 animate-spin text-gold-300" />
          <p className="font-serif text-lg italic">Hanging the photographs&hellip;</p>
        </div>
      )}

      {ready && chapter && (
        <>
          <div
            key={state?.kind === 'entrance' ? 'entrance' : chapter.id}
            className={`room-chapter pointer-events-none absolute inset-x-0 top-[4.25rem] px-16 text-center transition-opacity duration-500 sm:top-4 sm:px-40 ${
              state?.kind === 'entrance' ? 'opacity-0' : 'opacity-100'
            }`}
          >
            <p className="text-[10px] uppercase tracking-[0.4em] text-gold-300/90">
              Chapter {chapterIdx + 1} &middot; {chapter.label}
            </p>
            <p className="mt-1 font-script text-3xl text-ivory-50 drop-shadow sm:text-4xl">{chapterTitle(chapter, chapterIdx)}</p>
          </div>

          <div className="absolute inset-x-0 bottom-0 flex flex-col items-center gap-3 px-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
            <div className="flex w-full max-w-xl items-center justify-between gap-3">
              <button type="button" aria-label="Previous" onClick={() => engine?.step(-1)} className="room-btn">
                <ChevronLeft className="h-5 w-5" />
              </button>
              <div className="min-h-[3rem] flex-1 text-center">
                {photo && state?.settled ? (
                  <button type="button" onClick={() => onOpenPhoto(photo.index)} className="room-caption">
                    <span className="block font-serif text-base italic text-ivory-50 sm:text-lg">{formatLongDate(photo)}</span>
                    <span className="mt-0.5 block text-[10px] uppercase tracking-[0.3em] text-ivory-300/80">
                      {photo.index + 1} of {photos.length} &middot; tap to view
                    </span>
                  </button>
                ) : state?.kind === 'finale' && state.settled ? (
                  <button type="button" className="room-caption" onClick={onReply}>
                    <span className="block font-serif text-base italic text-ivory-50">Reply to our invitation</span>
                    <span className="mt-0.5 block text-[10px] uppercase tracking-[0.3em] text-ivory-300/80">RSVP</span>
                  </button>
                ) : null}
              </div>
              <button type="button" aria-label="Next" onClick={() => engine?.step(1)} className="room-btn">
                <ChevronRight className="h-5 w-5" />
              </button>
            </div>

            {photo && state?.settled && (
              <div key={photo.id} className="room-reactions">
                <ReactionBar photoId={photo.id} compact />
              </div>
            )}

            <div className="room-scrubber" style={{ '--p': state?.progress ?? 0 } as CSSProperties}>
              <span className="room-scrubber-fill" />
              {marks.map((m, i) => (
                <button
                  key={chapters[i].id}
                  type="button"
                  className={`room-scrubber-mark ${i === chapterIdx ? 'is-current' : ''}`}
                  style={{ left: `${m * 100}%` }}
                  onClick={() => engine?.goToChapter(i)}
                  aria-label={`Go to ${chapters[i].label}`}
                >
                  <span>{chapters[i].firstYear}</span>
                </button>
              ))}
            </div>
          </div>

          {hint && (
            <div className="room-hint pointer-events-none absolute inset-x-0 bottom-36 flex justify-center">
              <p className="flex items-center gap-2 rounded-full bg-black/45 px-5 py-2.5 text-[11px] uppercase tracking-[0.25em] text-ivory-100 backdrop-blur-md">
                {touch ? <Hand className="h-4 w-4" /> : <MousePointerClick className="h-4 w-4" />}
                {touch ? 'Swipe up to walk · tap a photo' : 'Scroll to walk · click a photo'}
              </p>
            </div>
          )}
        </>
      )}
    </div>
  );
}
