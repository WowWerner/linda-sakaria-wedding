export type RoomPhoto = {
  index: number;
  w: number;
  h: number;
  lqip?: string;
  chapterIndex: number;
  momentId: string;
};

export type RoomChapter = {
  label: string;
  title: string;
  meta: string;
};

export type StopKind = 'entrance' | 'gate' | 'photo' | 'finale';

/** A place the camera comes to rest: in front of a photo, a chapter gate, the entrance or the finale. */
export type RoomStop = {
  kind: StopKind;
  chapterIndex: number;
  photoIndex: number | null;
  /** Camera distance down the hall. */
  d: number;
  x: number;
  yaw: number;
  pitch: number;
};

export type RoomState = {
  stop: number;
  kind: StopKind;
  chapterIndex: number;
  photoIndex: number | null;
  /** 0 at the entrance, 1 at the finale. */
  progress: number;
  settled: boolean;
};

export type RoomInput = {
  photos: RoomPhoto[];
  chapters: RoomChapter[];
  title: { names: string; title: string; hint: string };
  finale: { date: string; title: string; line: string };
  src: (index: number, size: 480 | 1024) => string;
  onState: (s: RoomState) => void;
  onOpenPhoto: (index: number) => void;
  onInteract: () => void;
};

export type RoomEngine = {
  goToStop: (i: number) => void;
  goToChapter: (chapterIndex: number) => void;
  goToPhoto: (photoIndex: number, instant?: boolean) => void;
  step: (dir: 1 | -1) => void;
  setPaused: (paused: boolean) => void;
  /** Where each chapter's gate sits along the walk, 0..1, for the scrubber. */
  chapterMarks: () => number[];
  dispose: () => void;
};
