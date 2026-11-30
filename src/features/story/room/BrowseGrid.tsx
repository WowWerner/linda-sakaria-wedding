import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { Heart } from 'lucide-react';
import { totalFor, useReactions } from '@/features/story/reactions';
import { chapterLine, chapterTitle, formatShortDate, photoSrc, story, type StoryPhoto } from '@/features/story/story';

type Props = { startChapterId?: string; onOpen: (index: number) => void };

const monthName = (p: StoryPhoto) =>
  new Date(Date.UTC(p.year, p.month, 1)).toLocaleDateString('en-GB', { timeZone: 'UTC', month: 'long', year: 'numeric' });

type ThumbProps = { photo: StoryPhoto; onOpen: (index: number) => void; i: number; reactions: number };

function Thumb({ photo, onOpen, i, reactions }: ThumbProps) {
  const [loaded, setLoaded] = useState(false);
  return (
    <button
      type="button"
      onClick={() => onOpen(photo.index)}
      className="browse-thumb group"
      style={{ backgroundImage: photo.lqip ? `url(${photo.lqip})` : undefined, '--i': i % 6 } as CSSProperties}
      aria-label={`Open photo from ${formatShortDate(photo)}`}
    >
      <img
        src={photoSrc(photo, 480)}
        alt=""
        loading="lazy"
        decoding="async"
        onLoad={() => setLoaded(true)}
        className={`h-full w-full object-cover transition duration-700 group-hover:scale-105 ${loaded ? 'opacity-100' : 'opacity-0'}`}
      />
      <span className="browse-thumb-date">{formatShortDate(photo)}</span>
      {reactions > 0 && (
        <span className="browse-thumb-react" aria-label={`${reactions} reaction${reactions > 1 ? 's' : ''}`}>
          <Heart className="h-3 w-3" fill="currentColor" strokeWidth={0} /> {reactions}
        </span>
      )}
    </button>
  );
}

/** Every photo, chapter by chapter and month by month. Thumbnails load lazily, sections render only when near. */
export default function BrowseGrid({ startChapterId, onOpen }: Props) {
  const { chapters } = story;
  const scrollRef = useRef<HTMLDivElement>(null);
  const reactions = useReactions();
  const [current, setCurrent] = useState<string | undefined>(startChapterId ?? chapters[0]?.id);

  const grouped = useMemo(
    () =>
      chapters.map((c) => {
        const months: { key: string; label: string; photos: StoryPhoto[] }[] = [];
        for (const p of c.photos) {
          const key = `${p.year}-${p.month}`;
          const last = months[months.length - 1];
          if (last?.key === key) last.photos.push(p);
          else months.push({ key, label: monthName(p), photos: [p] });
        }
        return { chapter: c, months };
      }),
    [chapters],
  );

  const jump = (id: string, smooth = true) => {
    const root = scrollRef.current;
    const el = root?.querySelector<HTMLElement>(`[data-chapter="${id}"]`);
    if (root && el) root.scrollTo({ top: el.offsetTop - 110, behavior: smooth ? 'smooth' : 'auto' });
  };

  useEffect(() => {
    if (startChapterId) requestAnimationFrame(() => jump(startChapterId, false));
    // Only on first show.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const root = scrollRef.current;
    if (!root) return;
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.isIntersecting && setCurrent((e.target as HTMLElement).dataset.chapter)),
      { root, rootMargin: '-20% 0px -70% 0px' },
    );
    root.querySelectorAll('[data-chapter]').forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    document.getElementById(`chip-${current}`)?.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' });
  }, [current]);

  return (
    <div ref={scrollRef} className="browse-scroll absolute inset-0 overflow-y-auto overscroll-contain">
      <nav className="sticky top-0 z-10 border-b border-white/5 bg-[#15110d]/90 pt-[calc(env(safe-area-inset-top)+3.9rem)] backdrop-blur-md" aria-label="Chapters">
        <ul className="no-scrollbar mx-auto flex max-w-6xl gap-2 overflow-x-auto px-4 py-3">
          {chapters.map((c) => (
            <li key={c.id}>
              <button
                id={`chip-${c.id}`}
                type="button"
                onClick={() => jump(c.id)}
                className={`whitespace-nowrap rounded-full border px-4 py-1.5 text-[11px] uppercase tracking-[0.2em] transition ${
                  current === c.id ? 'border-gold-300 bg-gold-300 text-stone-900' : 'border-white/15 text-ivory-200 hover:border-gold-300/60'
                }`}
              >
                {c.label}
              </button>
            </li>
          ))}
        </ul>
      </nav>

      <div className="mx-auto max-w-6xl px-3 pb-28 sm:px-6">
        {grouped.map(({ chapter, months }, ci) => (
          <section key={chapter.id} data-chapter={chapter.id} className="browse-chapter pt-10 sm:pt-14">
            <header className="mb-6 px-1 text-center sm:mb-8">
              <p className="text-[10px] uppercase tracking-[0.4em] text-gold-300">
                Chapter {ci + 1} &middot; {chapter.label}
              </p>
              <h3 className="mt-2 font-script text-5xl text-ivory-50">{chapterTitle(chapter, ci)}</h3>
              {chapterLine(chapter) && <p className="mt-2 font-serif text-lg italic text-ivory-300/80">{chapterLine(chapter)}</p>}
            </header>
            {months.map((m) => (
              <div key={m.key} className="mb-6">
                <p className="mb-2 flex items-baseline justify-between px-1 text-[11px] uppercase tracking-[0.25em] text-ivory-300/70">
                  <span>{m.label}</span>
                  <span>
                    {m.photos.length} photo{m.photos.length > 1 ? 's' : ''}
                  </span>
                </p>
                <div className="grid grid-cols-3 gap-1 sm:grid-cols-4 sm:gap-1.5 md:grid-cols-5 lg:grid-cols-6">
                  {m.photos.map((p, i) => (
                    <Thumb key={p.id} photo={p} onOpen={onOpen} i={i} reactions={totalFor(reactions, p.id)} />
                  ))}
                </div>
              </div>
            ))}
          </section>
        ))}
      </div>
    </div>
  );
}
