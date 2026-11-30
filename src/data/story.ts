/**
 * Words for the love-story timeline and gallery room.
 *
 * Chapters are built automatically from the photo dates (see src/features/story/grouping.ts).
 * Their ids are the years they cover: "2017", or "2015-2016" when thin years are merged,
 * or "2019-1" / "2019-2" when a busy year is split. Give a chapter its own title and line
 * here; any chapter not listed falls back to the generic titles below.
 *
 * These are placeholders. Replace them with Linda and Sakaria's own words.
 */

export type ChapterCopy = {
  title: string;
  line?: string;
  /** Photo id to use as the chapter's cover instead of the automatic pick. */
  coverId?: string;
};

export const storyCopy = {
  eyebrow: 'Our love story',
  title: 'The story so far',
  roomTitle: 'Our Story',
  roomSubtitle: 'A walk through the years',
  finaleDate: '30 · 07 · 2027',
  finaleTitle: 'The next chapter',
  finaleLine: 'and we would love for you to be in it.',
};

export const chapterCopy: Record<string, ChapterCopy> = {
  '2015-2016': { title: 'Where it all began', line: 'The very first photographs of us.' },
  '2017': { title: 'Finding our rhythm', line: 'More days out, more laughter, more of us.' },
  '2018': { title: 'Side by side', line: 'A year full of moments worth keeping.' },
  '2019': { title: 'Growing together', line: 'Little adventures, big memories.' },
  '2020': { title: 'Through every season', line: 'Closer, whatever the year brought.' },
  '2021': { title: 'Still choosing us', line: 'Every year, the same answer.' },
  '2022': { title: 'Forever in sight', line: 'The road that led us here.' },
};

export const fallbackChapterTitles = [
  'Where it all began',
  'Finding our rhythm',
  'Side by side',
  'Growing together',
  'Through every season',
  'Still choosing us',
  'Forever in sight',
];
