import { useRef } from 'react';
import { ArrowRight, Images } from 'lucide-react';
import { useScrollProgress } from '@/lib/scrollFx';
import { chapterHighlights, chapterLine, chapterTitle, type Chapter } from '@/features/story/story';
import { useStoryRoom } from '@/features/story/StoryRoomContext';
import MonthRuler from './MonthRuler';
import PhotoStack from './PhotoStack';

type Props = { chapter: Chapter; index: number };

export default function ChapterBlock({ chapter, index }: Props) {
  const ref = useRef<HTMLLIElement>(null);
  const { openRoom } = useStoryRoom();
  useScrollProgress(ref);

  const title = chapterTitle(chapter, index);
  const line = chapterLine(chapter);
  const count = chapter.photos.length;
  const flip = index % 2 === 1;
  const yearMark = chapter.firstYear === chapter.lastYear ? String(chapter.firstYear) : `${String(chapter.firstYear).slice(2)}–${String(chapter.lastYear).slice(2)}`;

  return (
    <li ref={ref} className={`story-chapter ${flip ? 'is-flipped' : ''}`}>
      <span className="story-node" aria-hidden>
        <span />
      </span>
      <span className="story-yearmark" aria-hidden>
        {yearMark}
      </span>

      <div className="story-chapter-text">
        <p className="eyebrow !text-gold-600">
          Chapter {index + 1} &middot; {chapter.label}
        </p>
        <h3 className="mt-3 font-script text-5xl leading-tight text-stone-800 sm:text-6xl">{title}</h3>
        {line && <p className="mt-3 font-serif text-xl italic text-stone-500">{line}</p>}
        <p className="mt-4 text-xs uppercase tracking-[0.25em] text-stone-500">
          {count} photo{count > 1 ? 's' : ''} &middot; {chapter.moments.length} moment{chapter.moments.length > 1 ? 's' : ''}
        </p>
        <MonthRuler chapter={chapter} onMoment={(photoIndex) => openRoom({ mode: 'walk', photoIndex })} />
        <div className="mt-7 flex flex-wrap gap-3">
          <button type="button" className="btn-primary" onClick={() => openRoom({ mode: 'walk', chapterId: chapter.id })}>
            Walk through {chapter.label} <ArrowRight className="h-3.5 w-3.5" />
          </button>
          <button type="button" className="btn-ghost" onClick={() => openRoom({ mode: 'browse', chapterId: chapter.id })}>
            <Images className="h-3.5 w-3.5" /> All {count}
          </button>
        </div>
      </div>

      <div className="story-chapter-photos">
        <PhotoStack photos={chapterHighlights(chapter)} label={chapter.label} onOpen={() => openRoom({ mode: 'walk', chapterId: chapter.id })} />
      </div>
    </li>
  );
}
