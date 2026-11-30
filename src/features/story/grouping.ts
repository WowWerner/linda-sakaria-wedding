import type { Chapter, GroupOptions, Moment, RawPhoto, Story, StoryPhoto } from './types';

/**
 * Turns a flat list of dated photos into a story:
 *   photos → moments (bursts of photos close in time: a day out, a trip)
 *          → chapters (a year each, thin years merged, crowded years split at their quietest gap).
 * Works the same for 30 photos or 3,000, so new photos can be added to the album at any time.
 */

export const DEFAULT_GROUPING: GroupOptions = {
  momentGapHours: 36,
  minChapter: 6,
  maxChapter: 36,
};

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

type Bucket = {
  id: string;
  moments: Moment[];
  firstYear: number;
  lastYear: number;
  /** Whole calendar years (label by year) vs. a slice of a year (label by month). */
  whole: boolean;
};

const count = (b: Bucket) => b.moments.reduce((n, m) => n + m.photos.length, 0);

function toLocal(p: RawPhoto, index: number): StoryPhoto {
  const local = new Date(p.ts + p.tz * 60_000);
  return {
    ...p,
    index,
    year: local.getUTCFullYear(),
    month: local.getUTCMonth(),
    day: local.getUTCDate(),
    chapterId: '',
    momentId: '',
  };
}

function toMoments(photos: StoryPhoto[], gapMs: number): Moment[] {
  const moments: Moment[] = [];
  for (const p of photos) {
    const last = moments[moments.length - 1];
    if (last && p.ts - last.end <= gapMs) {
      last.photos.push(p);
      last.end = p.ts;
    } else {
      moments.push({ id: `m-${p.id}`, start: p.ts, end: p.ts, photos: [p] });
    }
  }
  return moments;
}

function byYear(moments: Moment[]): Bucket[] {
  const buckets: Bucket[] = [];
  for (const m of moments) {
    const year = m.photos[0].year;
    const last = buckets[buckets.length - 1];
    if (last && last.firstYear === year) last.moments.push(m);
    else buckets.push({ id: String(year), moments: [m], firstYear: year, lastYear: year, whole: true });
  }
  return buckets;
}

function mergeThin(buckets: Bucket[], min: number): Bucket[] {
  const out = [...buckets];
  while (out.length > 1) {
    let thin = -1;
    out.forEach((b, i) => {
      if (count(b) < min && (thin < 0 || count(b) < count(out[thin]))) thin = i;
    });
    if (thin < 0) break;
    const prev = out[thin - 1];
    const next = out[thin + 1];
    const into = !next || (prev && count(prev) <= count(next)) ? thin - 1 : thin + 1;
    const [a, b] = [out[Math.min(thin, into)], out[Math.max(thin, into)]];
    const merged: Bucket = {
      id: `${a.firstYear}-${b.lastYear}`,
      moments: [...a.moments, ...b.moments],
      firstYear: a.firstYear,
      lastYear: b.lastYear,
      whole: true,
    };
    out.splice(Math.min(thin, into), 2, merged);
  }
  return out;
}

function splitCrowded(bucket: Bucket, min: number, max: number): Bucket[] {
  if (count(bucket) <= max || bucket.moments.length < 2) return [bucket];
  const { moments } = bucket;
  const total = count(bucket);
  let best = -1;
  let bestGap = -1;
  let before = 0;
  let fallback = 1;
  let fallbackGap = -1;
  for (let k = 1; k < moments.length; k += 1) {
    before += moments[k - 1].photos.length;
    const gap = moments[k].start - moments[k - 1].end;
    if (gap > fallbackGap) [fallback, fallbackGap] = [k, gap];
    if (before >= min && total - before >= min && gap > bestGap) [best, bestGap] = [k, gap];
  }
  const at = best > 0 ? best : fallback;
  const part = (ms: Moment[]): Bucket => ({
    ...bucket,
    moments: ms,
    firstYear: ms[0].photos[0].year,
    lastYear: ms[ms.length - 1].photos[ms[ms.length - 1].photos.length - 1].year,
    whole: false,
  });
  return [...splitCrowded(part(moments.slice(0, at)), min, max), ...splitCrowded(part(moments.slice(at)), min, max)];
}

function monthLabel(first: StoryPhoto, last: StoryPhoto) {
  const a = `${MONTHS[first.month]}`;
  const b = `${MONTHS[last.month]}`;
  if (first.year !== last.year) return `${a} ${first.year} – ${b} ${last.year}`;
  return first.month === last.month ? `${a} ${first.year}` : `${a} – ${b} ${first.year}`;
}

function pickCover(moments: Moment[]): StoryPhoto {
  const biggest = moments.reduce((a, b) => (b.photos.length > a.photos.length ? b : a));
  const mid = (biggest.photos.length - 1) / 2;
  return biggest.photos.reduce((best, p, i) => {
    const bi = biggest.photos.indexOf(best);
    const area = p.w * p.h;
    const bestArea = best.w * best.h;
    if (area !== bestArea) return area > bestArea ? p : best;
    return Math.abs(i - mid) < Math.abs(bi - mid) ? p : best;
  });
}

function toChapter(b: Bucket, id: string): Chapter {
  const moments = b.moments.map((m) => ({ ...m, photos: m.photos.map((p) => ({ ...p, chapterId: id, momentId: m.id })) }));
  const photos = moments.flatMap((m) => m.photos);
  const first = photos[0];
  const last = photos[photos.length - 1];
  return {
    id,
    label: b.whole
      ? b.firstYear === b.lastYear
        ? String(b.firstYear)
        : `${b.firstYear} – ${b.lastYear}`
      : monthLabel(first, last),
    start: first.ts,
    end: last.ts,
    firstYear: first.year,
    lastYear: last.year,
    moments,
    photos,
    cover: pickCover(moments),
  };
}

export function groupStory(raw: RawPhoto[], opts: Partial<GroupOptions> = {}): Story {
  const { momentGapHours, minChapter, maxChapter } = { ...DEFAULT_GROUPING, ...opts };
  const seen = new Set<string>();
  const photos = raw
    .filter((p) => (seen.has(p.id) ? false : (seen.add(p.id), true)))
    .sort((a, b) => a.ts - b.ts)
    .map(toLocal);
  if (!photos.length) return { photos: [], chapters: [] };

  const buckets = mergeThin(byYear(toMoments(photos, momentGapHours * 3_600_000)), minChapter);
  const chapters = buckets.flatMap((b) => {
    const parts = splitCrowded(b, minChapter, maxChapter);
    return parts.map((part, i) => toChapter(part, parts.length > 1 ? `${b.id}-${i + 1}` : b.id));
  });
  return { photos: chapters.flatMap((c) => c.photos), chapters };
}
