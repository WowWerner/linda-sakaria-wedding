import type { CSSProperties } from 'react';
import { formatShortDate, photoSrc, type StoryPhoto } from '@/features/story/story';

// Resting tilt and fanned-out offset for each card (top card first).
const FAN = [
  { r: -2, x: 0, y: 0, fr: -3, fx: 0, fy: -4 },
  { r: 6, x: 6, y: 4, fr: 11, fx: 74, fy: 18 },
  { r: -7, x: -6, y: 6, fr: -12, fx: -76, fy: 22 },
  { r: 3, x: 2, y: 8, fr: 4, fx: 8, fy: 52 },
];

type Props = { photos: StoryPhoto[]; label: string; onOpen: () => void };

export default function PhotoStack({ photos, label, onOpen }: Props) {
  const cards = photos.slice(0, FAN.length);
  return (
    <button type="button" onClick={onOpen} className="story-stack group" aria-label={`Walk through ${label} in the gallery`}>
      {[...cards].reverse().map((p) => {
        const i = cards.indexOf(p);
        const f = FAN[i];
        return (
          <figure
            key={p.id}
            className="story-polaroid"
            style={
              {
                '--r': f.r,
                '--x': f.x,
                '--y': f.y,
                '--fr': f.fr,
                '--fx': f.fx,
                '--fy': f.fy,
                zIndex: FAN.length - i,
              } as CSSProperties
            }
          >
            <span className="story-polaroid-img" style={{ backgroundImage: p.lqip ? `url(${p.lqip})` : undefined }}>
              <img src={photoSrc(p, 480)} alt="" loading="lazy" decoding="async" draggable={false} />
            </span>
            <figcaption>{formatShortDate(p)}</figcaption>
          </figure>
        );
      })}
    </button>
  );
}
