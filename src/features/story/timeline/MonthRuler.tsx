import type { CSSProperties } from 'react';
import { formatMomentRange, type Chapter } from '@/features/story/story';

const INITIALS = ['J', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D'];

type Props = { chapter: Chapter; onMoment: (photoIndex: number) => void };

/** When in the chapter the photos were taken: one dot per moment, sized by how many photos it holds. */
export default function MonthRuler({ chapter, onMoment }: Props) {
  const years = chapter.lastYear - chapter.firstYear + 1;
  const months = years * 12;
  const ticks = Array.from({ length: months }, (_, i) => i);

  return (
    <div className="story-ruler" aria-label={`Moments in ${chapter.label}`}>
      <div className="story-ruler-track">
        {ticks.map((i) => (
          <span key={i} className={`story-ruler-tick ${i % 12 === 0 ? 'is-year' : ''}`} style={{ left: `${(i / months) * 100}%` }} />
        ))}
        {chapter.moments.map((m, i) => {
          const p = m.photos[0];
          const pos = ((p.year - chapter.firstYear) * 12 + p.month + (p.day - 0.5) / 31) / months;
          const size = 7 + Math.sqrt(m.photos.length) * 3.2;
          const count = m.photos.length;
          return (
            <button
              key={m.id}
              type="button"
              className="story-ruler-dot"
              onClick={() => onMoment(p.index)}
              title={`${formatMomentRange(m)} · ${count} photo${count > 1 ? 's' : ''}`}
              aria-label={`${formatMomentRange(m)}, ${count} photo${count > 1 ? 's' : ''}. Walk there in the gallery.`}
              style={{ left: `${pos * 100}%`, '--s': `${size}px`, '--i': i } as CSSProperties}
            />
          );
        })}
      </div>
      <div className="story-ruler-labels" aria-hidden>
        {years === 1
          ? INITIALS.map((l, i) => (
              <span key={i} style={{ left: `${((i + 0.5) / 12) * 100}%` }}>
                {l}
              </span>
            ))
          : Array.from({ length: years }, (_, y) => (
              <span key={y} style={{ left: `${((y * 12 + 6) / months) * 100}%` }}>
                {chapter.firstYear + y}
              </span>
            ))}
      </div>
    </div>
  );
}
