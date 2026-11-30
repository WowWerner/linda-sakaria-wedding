/** One photo as written by scripts/fetch-story-album.mjs. */
export type RawPhoto = {
  id: string;
  /** When the photo was taken, epoch ms (UTC). */
  ts: number;
  /** Timezone offset of the place it was taken, in minutes east of UTC. */
  tz: number;
  w: number;
  h: number;
  /** Tiny blurred WebP as a data URI, shown while the real image loads. */
  lqip?: string;
};

export type StoryPhoto = RawPhoto & {
  /** Position in the whole story, oldest first. */
  index: number;
  year: number;
  /** 0-11 */
  month: number;
  day: number;
  chapterId: string;
  momentId: string;
};

/** Photos taken close together in time: a day out, a trip, an occasion. */
export type Moment = {
  id: string;
  start: number;
  end: number;
  photos: StoryPhoto[];
};

/** A section of the story: usually a year, merged or split so chapters stay a comfortable size. */
export type Chapter = {
  id: string;
  /** Short date label: "2017", "2015 – 2016", "Jan – Jun 2019". */
  label: string;
  start: number;
  end: number;
  firstYear: number;
  lastYear: number;
  moments: Moment[];
  photos: StoryPhoto[];
  cover: StoryPhoto;
};

export type Story = {
  photos: StoryPhoto[];
  chapters: Chapter[];
};

export type GroupOptions = {
  /** A gap longer than this starts a new moment. */
  momentGapHours: number;
  /** Chapters smaller than this merge into a neighbour. */
  minChapter: number;
  /** Chapters larger than this split at their longest quiet gap. */
  maxChapter: number;
};
