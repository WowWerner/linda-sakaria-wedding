import { describe, expect, it } from 'vitest';
import { groupStory } from './grouping';
import type { RawPhoto } from './types';

const HOUR = 3_600_000;
const DAY = 24 * HOUR;
let seq = 0;

/** Photo taken at a local date-time (UTC+2 unless tz given). */
const at = (iso: string, tz = 120, size: [number, number] = [1080, 1920]): RawPhoto => ({
  id: `p${seq++}`,
  ts: Date.parse(`${iso}Z`) - tz * 60_000,
  tz,
  w: size[0],
  h: size[1],
});

const burst = (isoDay: string, n: number, opts: { tz?: number } = {}) =>
  Array.from({ length: n }, (_, i) => at(`${isoDay}T${String(10 + (i % 10)).padStart(2, '0')}:00:00`, opts.tz));

describe('groupStory', () => {
  it('returns an empty story for no photos', () => {
    expect(groupStory([])).toEqual({ photos: [], chapters: [] });
  });

  it('sorts photos oldest first, drops duplicate ids and numbers them', () => {
    const a = at('2018-05-01T10:00:00');
    const b = at('2017-05-01T10:00:00');
    const { photos } = groupStory([a, b, { ...a }]);
    expect(photos.map((p) => p.id)).toEqual([b.id, a.id]);
    expect(photos.map((p) => p.index)).toEqual([0, 1]);
  });

  it('uses the local date where the photo was taken, not UTC', () => {
    // 23:30 UTC on 31 Dec 2016 is already 01:30 on 1 Jan 2017 in Namibia (UTC+2).
    const p = { id: 'ny', ts: Date.parse('2016-12-31T23:30:00Z'), tz: 120, w: 1, h: 1 };
    const { photos } = groupStory([p]);
    expect([photos[0].year, photos[0].month, photos[0].day]).toEqual([2017, 0, 1]);
  });

  it('starts a new moment after a long quiet gap but keeps a multi-day trip together', () => {
    const trip = [at('2019-04-10T09:00:00'), at('2019-04-11T18:00:00'), at('2019-04-12T08:00:00')];
    const later = [at('2019-04-20T12:00:00')];
    const { chapters } = groupStory([...trip, ...later], { minChapter: 1 });
    const moments = chapters.flatMap((c) => c.moments);
    expect(moments.map((m) => m.photos.length)).toEqual([3, 1]);
    expect(moments[0].end - moments[0].start).toBeGreaterThan(DAY);
  });

  it('makes one chapter per year when every year is a comfortable size', () => {
    const { chapters } = groupStory([...burst('2017-03-01', 8), ...burst('2018-06-01', 9)]);
    expect(chapters.map((c) => c.label)).toEqual(['2017', '2018']);
    expect(chapters.map((c) => c.id)).toEqual(['2017', '2018']);
  });

  it('merges a thin year into its smaller neighbour', () => {
    const { chapters } = groupStory([
      ...burst('2015-11-18', 1),
      ...burst('2016-10-01', 5),
      ...burst('2017-03-01', 14),
      ...burst('2018-06-01', 20),
    ]);
    expect(chapters.map((c) => c.label)).toEqual(['2015 – 2016', '2017', '2018']);
    expect(chapters[0].id).toBe('2015-2016');
    expect(chapters[0].photos).toHaveLength(6);
  });

  it('keeps merging until the merged chapter is big enough', () => {
    const { chapters } = groupStory([...burst('2015-11-18', 1), ...burst('2016-10-01', 2), ...burst('2017-03-01', 14)]);
    expect(chapters.map((c) => c.label)).toEqual(['2015 – 2017']);
  });

  it('splits a crowded year at its longest quiet gap and labels the months', () => {
    const { chapters } = groupStory(
      [...burst('2019-01-05', 12), ...burst('2019-03-02', 12), ...burst('2019-09-14', 12), ...burst('2019-11-20', 12)],
      { maxChapter: 30 },
    );
    expect(chapters.map((c) => c.photos.length)).toEqual([24, 24]);
    expect(chapters.map((c) => c.label)).toEqual(['Jan – Mar 2019', 'Sep – Nov 2019']);
    expect(chapters.map((c) => c.id)).toEqual(['2019-1', '2019-2']);
  });

  it('never splits a single moment, however large', () => {
    const { chapters } = groupStory(burst('2020-05-01', 50), { maxChapter: 30 });
    expect(chapters).toHaveLength(1);
    expect(chapters[0].moments).toHaveLength(1);
  });

  it('links every photo to its chapter and moment', () => {
    const { photos, chapters } = groupStory([...burst('2017-03-01', 8), ...burst('2018-06-01', 9)]);
    for (const c of chapters) {
      for (const m of c.moments) {
        for (const p of m.photos) {
          expect(p.chapterId).toBe(c.id);
          expect(p.momentId).toBe(m.id);
        }
      }
    }
    expect(chapters.reduce((n, c) => n + c.photos.length, 0)).toBe(photos.length);
  });

  it('picks the sharpest photo of the biggest moment as the cover', () => {
    const small = burst('2017-02-01', 3);
    const big = burst('2017-08-01', 5);
    big[2] = { ...big[2], w: 3000, h: 4000 };
    const { chapters } = groupStory([...small, ...big]);
    expect(chapters[0].cover.id).toBe(big[2].id);
  });

  it('keeps the whole story when everything is one small year', () => {
    const { chapters } = groupStory(burst('2022-09-01', 3));
    expect(chapters).toHaveLength(1);
    expect(chapters[0].label).toBe('2022');
  });
});
