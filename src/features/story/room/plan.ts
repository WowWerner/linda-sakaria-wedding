import type { RoomPhoto, RoomStop } from './types';

/** Pure layout maths for the gallery hall (metres). No three.js here, so it is unit-tested. */

export const HALL = { W: 7.2, H: 4.6, EYE: 1.58, FRAME_Y: 1.66, TEXT_Y: 2.3 };
export const FRAME = { PORTRAIT_H: 1.2, LANDSCAPE_W: 1.6, MAT: 0.075, BORDER: 0.06, TURN: 0.2 };
export const FINALE = { W: 1.2, H: 1.6 };

const GAP = 2.3;
const GAP_TO_LANDSCAPE = 3.5;
const MOMENT_GAP = 3.3;
const GATE_TO_FIRST = 5.5;
const LAST_TO_GATE = 8;
const ENTRANCE_D = 6;
const ENTRANCE_TO_FIRST_GATE = 13;
const FINALE_GAP = 7;

export type FramePlan = {
  index: number;
  chapterIndex: number;
  d: number;
  side: 1 | -1;
  /** Photo size and outer frame size. */
  w: number;
  h: number;
  ow: number;
  oh: number;
};

export type HallPlan = {
  frames: FramePlan[];
  gates: number[];
  entranceD: number;
  finaleD: number;
  endD: number;
};

export function photoSize(w: number, h: number) {
  const aspect = w / h;
  if (aspect >= 1) {
    const pw = Math.min(FRAME.LANDSCAPE_W, FRAME.PORTRAIT_H * aspect);
    return { w: pw, h: pw / aspect };
  }
  return { w: FRAME.PORTRAIT_H * aspect, h: FRAME.PORTRAIT_H };
}

const outer = (size: number) => size + 2 * (FRAME.MAT + FRAME.BORDER);

export function planHall(photos: RoomPhoto[], chapterCount: number): HallPlan {
  const frames: FramePlan[] = [];
  const gates: number[] = [];
  let d = ENTRANCE_D + ENTRANCE_TO_FIRST_GATE;
  let n = 0;
  for (let ci = 0; ci < chapterCount; ci += 1) {
    gates.push(d);
    d += GATE_TO_FIRST;
    const inChapter = photos.filter((p) => p.chapterIndex === ci);
    inChapter.forEach((p, k) => {
      const size = photoSize(p.w, p.h);
      if (k > 0) {
        const prev = inChapter[k - 1];
        const toLandscape = p.w > p.h && prev.w <= prev.h;
        d += prev.momentId !== p.momentId ? MOMENT_GAP : toLandscape ? GAP_TO_LANDSCAPE : GAP;
      }
      frames.push({
        index: p.index,
        chapterIndex: ci,
        d,
        side: n % 2 === 0 ? -1 : 1,
        ...size,
        ow: outer(size.w),
        oh: outer(size.h),
      });
      n += 1;
    });
    d += LAST_TO_GATE;
  }
  const finaleD = d + FINALE_GAP - LAST_TO_GATE;
  return { frames, gates, entranceD: ENTRANCE_D, finaleD, endD: finaleD + 6 };
}

export type View = { aspect: number; vfov: number; lane: number; textW: number };

export function viewFor(aspect: number): View {
  const portrait = aspect < 0.8;
  return {
    aspect,
    vfov: portrait ? 62 : aspect < 1.3 ? 56 : 50,
    lane: portrait ? 0.85 : aspect < 1.3 ? 1.05 : 1.3,
    textW: portrait ? 2.7 : 3.6,
  };
}

export function computeStops(plan: HallPlan, view: View): RoomStop[] {
  const span = 2 * Math.tan((view.vfov * Math.PI) / 360);
  const portrait = view.aspect < 0.8;
  const fit = (w: number, h: number, fillW: number, fillH: number) =>
    Math.max(h / (fillH * span), w / (fillW * span * view.aspect));
  const textH = view.textW / 1.6;
  const textDist = Math.max(3.4, fit(view.textW, textH, 0.9, 0.78));
  const pitchTo = (y: number, dist: number) => Math.atan2(y - HALL.EYE, dist);

  const stops: RoomStop[] = [
    { kind: 'entrance', chapterIndex: 0, photoIndex: null, d: plan.entranceD - textDist, x: 0, yaw: 0, pitch: pitchTo(HALL.TEXT_Y, textDist) },
  ];
  plan.gates.forEach((g, ci) => {
    stops.push({ kind: 'gate', chapterIndex: ci, photoIndex: null, d: g - textDist, x: 0, yaw: 0, pitch: pitchTo(HALL.TEXT_Y, textDist) });
    for (const f of plan.frames) {
      if (f.chapterIndex !== ci) continue;
      const yaw = -f.side * FRAME.TURN;
      const vd = fit(f.ow, f.oh, portrait ? 0.9 : 0.72, portrait ? 0.8 : 0.68);
      stops.push({
        kind: 'photo',
        chapterIndex: ci,
        photoIndex: f.index,
        d: f.d - Math.cos(yaw) * vd,
        x: f.side * view.lane + Math.sin(yaw) * vd,
        yaw,
        pitch: pitchTo(HALL.FRAME_Y, vd),
      });
    }
  });
  const finaleDist = fit(outer(FINALE.W), outer(FINALE.H), 0.85, 0.72);
  stops.push({
    kind: 'finale',
    chapterIndex: Math.max(0, plan.gates.length - 1),
    photoIndex: null,
    d: plan.finaleD - finaleDist,
    x: 0,
    yaw: 0,
    pitch: pitchTo(HALL.FRAME_Y, finaleDist),
  });
  return stops;
}

const smooth = (t: number) => t * t * (3 - 2 * t);

/** Camera pose anywhere along the walk: eases sideways and turns between neighbouring stops. */
export function poseAt(stops: RoomStop[], d: number) {
  if (d <= stops[0].d) return { x: stops[0].x, yaw: stops[0].yaw, pitch: stops[0].pitch };
  for (let i = 1; i < stops.length; i += 1) {
    const b = stops[i];
    if (d <= b.d) {
      const a = stops[i - 1];
      const t = smooth((d - a.d) / Math.max(0.0001, b.d - a.d));
      return { x: a.x + (b.x - a.x) * t, yaw: a.yaw + (b.yaw - a.yaw) * t, pitch: a.pitch + (b.pitch - a.pitch) * t };
    }
  }
  const last = stops[stops.length - 1];
  return { x: last.x, yaw: last.yaw, pitch: last.pitch };
}

export function nearestStop(stops: RoomStop[], d: number) {
  let best = 0;
  for (let i = 1; i < stops.length; i += 1) if (Math.abs(stops[i].d - d) < Math.abs(stops[best].d - d)) best = i;
  return best;
}
