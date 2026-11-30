import { chapterCopy, fallbackChapterTitles } from '@/data/story';
import { groupStory } from './grouping';
import data from './photos.json';
import type { Chapter, Moment, RawPhoto, Story, StoryPhoto } from './types';

function withCopy({ photos, chapters }: Story): Story {
  return {
    photos,
    chapters: chapters.map((c) => {
      const coverId = chapterCopy[c.id]?.coverId;
      const cover = coverId ? c.photos.find((p) => p.id === coverId) : undefined;
      return cover ? { ...c, cover } : c;
    }),
  };
}

export const story: Story = withCopy(groupStory(data.photos as RawPhoto[]));

export type PhotoSize = 480 | 1024 | 2048;

export const photoSrc = (p: Pick<StoryPhoto, 'id'>, size: PhotoSize) => `/story/${p.id}-${size}.webp`;

/** Real pixel width of a downloaded size (Google never upscales; size is the long side). */
const widthAt = (p: StoryPhoto, size: PhotoSize) => {
  const long = Math.min(size, Math.max(p.w, p.h));
  return Math.round((long * p.w) / Math.max(p.w, p.h));
};

export const photoSrcSet = (p: StoryPhoto) =>
  ([480, 1024, 2048] as const).map((s) => `${photoSrc(p, s)} ${widthAt(p, s)}w`).join(', ');

export const chapterTitle = (c: Chapter, index: number) =>
  chapterCopy[c.id]?.title ?? fallbackChapterTitles[Math.min(index, fallbackChapterTitles.length - 1)];

export const chapterLine = (c: Chapter) => chapterCopy[c.id]?.line ?? '';

const utc = (p: Pick<StoryPhoto, 'year' | 'month' | 'day'>) => new Date(Date.UTC(p.year, p.month, p.day));

export const formatLongDate = (p: StoryPhoto) =>
  utc(p).toLocaleDateString('en-GB', { timeZone: 'UTC', weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

export const formatShortDate = (p: StoryPhoto) =>
  utc(p).toLocaleDateString('en-GB', { timeZone: 'UTC', day: 'numeric', month: 'short', year: 'numeric' });

export function formatMomentRange(m: Moment): string {
  const a = m.photos[0];
  const b = m.photos[m.photos.length - 1];
  if (a.year === b.year && a.month === b.month && a.day === b.day) return formatShortDate(a);
  const month = (p: StoryPhoto) => utc(p).toLocaleDateString('en-GB', { timeZone: 'UTC', month: 'short' });
  if (a.year === b.year && a.month === b.month) return `${a.day} – ${b.day} ${month(b)} ${b.year}`;
  if (a.year === b.year) return `${a.day} ${month(a)} – ${b.day} ${month(b)} ${b.year}`;
  return `${formatShortDate(a)} – ${formatShortDate(b)}`;
}

/** A few photos that represent a chapter: the cover, then one from each of the biggest other moments. */
export function chapterHighlights(c: Chapter, n = 4): StoryPhoto[] {
  const picks = [c.cover];
  const moments = [...c.moments].sort((a, b) => b.photos.length - a.photos.length || a.start - b.start);
  for (const m of moments) {
    if (picks.length >= n) break;
    const p = m.photos[Math.floor(m.photos.length / 2)];
    if (!picks.includes(p)) picks.push(p);
  }
  for (const p of c.photos) {
    if (picks.length >= n) break;
    if (!picks.includes(p)) picks.push(p);
  }
  return picks;
}

export const storyYears = () => {
  const { photos } = story;
  if (!photos.length) return 0;
  return photos[photos.length - 1].year - photos[0].year + 1;
};

export type { Chapter, Moment, StoryPhoto };
