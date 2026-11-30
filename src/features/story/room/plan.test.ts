import { describe, expect, it } from 'vitest';
import { computeStops, nearestStop, planHall, poseAt, viewFor } from './plan';
import type { RoomPhoto } from './types';

const photo = (index: number, chapterIndex: number, momentId: string, landscape = false): RoomPhoto => ({
  index,
  chapterIndex,
  momentId,
  w: landscape ? 1920 : 1080,
  h: landscape ? 1080 : 1920,
});

// Mixed portrait/landscape photos over three chapters, including landscape-after-portrait (the tightest case).
const photos: RoomPhoto[] = [
  photo(0, 0, 'a'),
  photo(1, 0, 'a', true),
  photo(2, 0, 'b'),
  photo(3, 1, 'c', true),
  photo(4, 1, 'c'),
  photo(5, 1, 'c', true),
  photo(6, 1, 'd'),
  photo(7, 2, 'e'),
  photo(8, 2, 'e', true),
];

describe('gallery hall plan', () => {
  const plan = planHall(photos, 3);

  it('places every photo once, in story order, alternating sides', () => {
    expect(plan.frames.map((f) => f.index)).toEqual(photos.map((p) => p.index));
    expect(plan.frames.map((f) => f.side)).toEqual([-1, 1, -1, 1, -1, 1, -1, 1, -1]);
    expect(plan.gates).toHaveLength(3);
  });

  it.each([
    ['phone portrait', 390 / 844],
    ['tablet', 1],
    ['desktop', 16 / 9],
  ])('keeps camera stops strictly in walking order on %s', (_, aspect) => {
    const stops = computeStops(plan, viewFor(aspect));
    for (let i = 1; i < stops.length; i += 1) expect(stops[i].d).toBeGreaterThan(stops[i - 1].d + 0.5);
    expect(stops.filter((s) => s.kind === 'photo')).toHaveLength(photos.length);
    expect(stops[0].kind).toBe('entrance');
    expect(stops[stops.length - 1].kind).toBe('finale');
  });

  it('starts each chapter with its gate', () => {
    const stops = computeStops(plan, viewFor(16 / 9));
    const gates = stops.filter((s) => s.kind === 'gate').map((s) => s.chapterIndex);
    expect(gates).toEqual([0, 1, 2]);
    const firstPhotoOfChapter1 = stops.findIndex((s) => s.photoIndex === 3);
    expect(stops[firstPhotoOfChapter1 - 1]).toMatchObject({ kind: 'gate', chapterIndex: 1 });
  });

  it('looks squarely at a photo when resting in front of it', () => {
    const stops = computeStops(plan, viewFor(16 / 9));
    const s = stops.find((st) => st.photoIndex === 1)!;
    const pose = poseAt(stops, s.d);
    expect(pose.yaw).toBeCloseTo(s.yaw);
    expect(pose.x).toBeCloseTo(s.x);
    expect(nearestStop(stops, s.d + 0.1)).toBe(stops.indexOf(s));
  });
});
