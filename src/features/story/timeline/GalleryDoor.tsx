import { useEffect, useMemo, useRef, type CSSProperties } from 'react';
import { DoorOpen, LayoutGrid } from 'lucide-react';
import { photoSrc, story } from '@/features/story/story';
import { useStoryRoom } from '@/features/story/StoryRoomContext';
import { useScrollProgress } from '@/lib/scrollFx';

const FRAMES = 12;

/** A small CSS-3D corridor of drifting frames: a live preview of the gallery room. */
export default function GalleryDoor() {
  const ref = useRef<HTMLDivElement>(null);
  const { openRoom, prefetchRoom } = useStoryRoom();
  useScrollProgress(ref);

  const picks = useMemo(() => {
    const { photos } = story;
    const step = Math.max(1, photos.length / FRAMES);
    return Array.from({ length: Math.min(FRAMES, photos.length) }, (_, i) => photos[Math.floor(i * step)]);
  }, []);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          prefetchRoom();
          io.disconnect();
        }
      },
      { rootMargin: '600px 0px' },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [prefetchRoom]);

  return (
    <div ref={ref} className="story-door">
      <div className="story-door-hall" aria-hidden>
        <div className="story-door-glow" />
        <div className="story-door-floor" />
        {picks.map((p, i) => (
          <span
            key={p.id}
            className="story-door-frame"
            style={
              {
                '--side': i % 2 ? 1 : -1,
                '--delay': `${(-i * 18) / picks.length}s`,
                aspectRatio: `${p.w} / ${p.h}`,
                backgroundImage: p.lqip ? `url(${p.lqip})` : undefined,
              } as CSSProperties
            }
          >
            <img src={photoSrc(p, 480)} alt="" loading="lazy" decoding="async" />
          </span>
        ))}
      </div>

      <div className="relative z-10 flex flex-col items-center px-6 text-center">
        <p className="eyebrow !text-gold-300">The gallery room</p>
        <h3 className="mt-3 font-script text-5xl text-ivory-50 sm:text-6xl">Step inside our story</h3>
        <p className="mx-auto mt-4 max-w-md font-serif text-lg text-ivory-200/90">
          Walk through {story.photos.length} photographs, one year at a time, from the very first to today.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <button
            type="button"
            className="btn-primary !bg-ivory-50 !text-stone-900 hover:!bg-gold-300"
            onPointerEnter={prefetchRoom}
            onClick={() => openRoom({ mode: 'walk' })}
          >
            <DoorOpen className="h-4 w-4" /> Enter the gallery
          </button>
          <button type="button" className="btn-ghost !border-ivory-200/40 !text-ivory-100 hover:!bg-ivory-50 hover:!text-stone-900" onClick={() => openRoom({ mode: 'browse' })}>
            <LayoutGrid className="h-3.5 w-3.5" /> Browse all photos
          </button>
        </div>
      </div>
    </div>
  );
}
