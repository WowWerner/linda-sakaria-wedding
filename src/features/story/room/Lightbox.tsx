import { useEffect, useRef, useState, type PointerEvent as RPointerEvent } from 'react';
import { ChevronLeft, ChevronRight, Download, X } from 'lucide-react';
import { chapterTitle, formatLongDate, photoSrc, photoSrcSet, story, type StoryPhoto } from '@/features/story/story';
import ReactionBar from './ReactionBar';

type Props = { index: number; onIndex: (i: number) => void; onClose: () => void };

const pad = (n: number) => String(n).padStart(2, '0');
const fileName = (p: StoryPhoto) => `linda-sakaria-${p.year}-${pad(p.month + 1)}-${pad(p.day)}-${p.index + 1}.webp`;

function Slide({ photo, eager }: { photo: StoryPhoto | undefined; eager: boolean }) {
  const [loaded, setLoaded] = useState(false);
  if (!photo) return <div className="h-full w-full shrink-0" />;
  return (
    <div className="relative flex h-full w-full shrink-0 items-center justify-center px-2 sm:px-16">
      <div
        aria-hidden
        className="absolute inset-0 scale-110 bg-cover bg-center opacity-30 blur-2xl"
        style={{ backgroundImage: photo.lqip ? `url(${photo.lqip})` : undefined }}
      />
      <div className="relative max-h-full max-w-full" style={{ aspectRatio: `${photo.w} / ${photo.h}`, height: photo.h >= photo.w ? '100%' : undefined, width: photo.w > photo.h ? '100%' : undefined }}>
        <div aria-hidden className="absolute inset-0 rounded-sm bg-cover bg-center" style={{ backgroundImage: photo.lqip ? `url(${photo.lqip})` : undefined }} />
        <img
          src={photoSrc(photo, 1024)}
          srcSet={photoSrcSet(photo)}
          sizes="(min-width: 1024px) 80vw, 100vw"
          alt={`Photo taken ${formatLongDate(photo)}`}
          loading={eager ? 'eager' : 'lazy'}
          decoding="async"
          draggable={false}
          onLoad={() => setLoaded(true)}
          className={`relative h-full w-full rounded-sm object-contain shadow-2xl transition-opacity duration-500 ${loaded ? 'opacity-100' : 'opacity-0'}`}
        />
      </div>
    </div>
  );
}

export default function Lightbox({ index, onIndex, onClose }: Props) {
  const { photos, chapters } = story;
  const photo = photos[index];
  const trackRef = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; y: number; id: number } | null>(null);
  const [dx, setDx] = useState(0);
  const [dy, setDy] = useState(0);
  const [animating, setAnimating] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);

  const go = (dir: 1 | -1) => {
    const next = index + dir;
    if (next < 0 || next >= photos.length || animating) return;
    const width = trackRef.current?.clientWidth ?? window.innerWidth;
    setAnimating(true);
    setDx(-dir * width);
    window.setTimeout(() => {
      onIndex(next);
      setAnimating(false);
      setDx(0);
    }, 280);
  };

  useEffect(() => {
    closeRef.current?.focus();
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') go(1);
      else if (e.key === 'ArrowLeft') go(-1);
      else if (e.key === 'Escape') onClose();
      else return;
      e.preventDefault();
      e.stopImmediatePropagation();
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  });

  useEffect(() => {
    [index + 1, index - 1, index + 2].forEach((i) => {
      const p = photos[i];
      if (p) new Image().src = photoSrc(p, 1024);
    });
  }, [index, photos]);

  const onDown = (e: RPointerEvent) => {
    if (animating || (e.target as HTMLElement).closest('button')) return;
    drag.current = { x: e.clientX, y: e.clientY, id: e.pointerId };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };
  const onMove = (e: RPointerEvent) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    const mx = e.clientX - d.x;
    const my = e.clientY - d.y;
    if (Math.abs(my) > Math.abs(mx) && my > 0) {
      setDy(my);
      setDx(0);
    } else {
      setDx(mx);
      setDy(0);
    }
  };
  const onUp = () => {
    if (!drag.current) return;
    drag.current = null;
    if (dy > 110) return onClose();
    setDy(0);
    if (dx < -60 && index < photos.length - 1) go(1);
    else if (dx > 60 && index > 0) go(-1);
    else {
      setAnimating(true);
      setDx(0);
      window.setTimeout(() => setAnimating(false), 280);
    }
  };

  const chapterIndex = chapters.findIndex((c) => c.id === photo.chapterId);
  const chapter = chapters[chapterIndex];
  const dragging = drag.current !== null;

  return (
    <div
      role="dialog"
      aria-modal
      aria-label="Photo viewer"
      className="fixed inset-0 z-[80] flex flex-col text-ivory-50"
      style={{ background: `rgba(10, 8, 6, ${Math.max(0.55, 0.96 - dy / 600)})` }}
    >
      <div className="relative z-10 flex items-center justify-between px-4 pt-[max(0.75rem,env(safe-area-inset-top))]">
        <span className="text-[11px] uppercase tracking-[0.3em] text-ivory-300">
          {index + 1} / {photos.length}
        </span>
        <button ref={closeRef} type="button" aria-label="Close photo" onClick={onClose} className="room-btn">
          <X className="h-5 w-5" />
        </button>
      </div>

      <div
        ref={trackRef}
        className="relative min-h-0 flex-1 touch-none select-none overflow-hidden"
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
      >
        <div
          className="flex h-full"
          style={{
            transform: `translate3d(calc(-100% + ${dx}px), ${dy}px, 0) scale(${1 - Math.min(dy, 300) / 1500})`,
            transition: animating || (!dragging && dx === 0 && dy === 0) ? 'transform 280ms cubic-bezier(0.2, 0.75, 0.2, 1)' : 'none',
          }}
        >
          <Slide key={photos[index - 1]?.id ?? 'none-prev'} photo={photos[index - 1]} eager={false} />
          <Slide key={photo.id} photo={photo} eager />
          <Slide key={photos[index + 1]?.id ?? 'none-next'} photo={photos[index + 1]} eager={false} />
        </div>

        <button type="button" aria-label="Previous photo" onClick={() => go(-1)} disabled={index === 0} className="room-btn absolute left-3 top-1/2 -translate-y-1/2 disabled:opacity-30 max-sm:!hidden">
          <ChevronLeft className="h-6 w-6" />
        </button>
        <button
          type="button"
          aria-label="Next photo"
          onClick={() => go(1)}
          disabled={index === photos.length - 1}
          className="room-btn absolute right-3 top-1/2 -translate-y-1/2 disabled:opacity-30 max-sm:!hidden"
        >
          <ChevronRight className="h-6 w-6" />
        </button>
      </div>

      <div className="relative z-10 px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-3">
        <p className="font-serif text-xl italic leading-tight">{formatLongDate(photo)}</p>
        {chapter && (
          <p className="mt-1 text-[10px] uppercase tracking-[0.3em] text-gold-300">
            Chapter {chapterIndex + 1} &middot; {chapterTitle(chapter, chapterIndex)}
          </p>
        )}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <ReactionBar photoId={photo.id} />
          <a
            href={photoSrc(photo, 2048)}
            download={fileName(photo)}
            aria-label="Save photo"
            className="btn-primary !bg-ivory-50 !px-4 !py-2.5 !text-stone-900 hover:!bg-gold-300 sm:!px-5"
          >
            <Download className="h-4 w-4" /> <span className="hidden sm:inline">Save photo</span>
          </a>
        </div>
      </div>
    </div>
  );
}
