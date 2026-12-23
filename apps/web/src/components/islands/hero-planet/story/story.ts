export const LAUNCH_SECONDS = 13.5;
export const RETURN_SECONDS = 34;

export type Chapter =
  | 'power'
  | 'life'
  | 'homes'
  | 'launch'
  | 'contact'
  | 'answer'
  | 'beacon'
  | 'return';

export interface StoryMoment {
  chapter: Chapter;
  heardBy: number;
}

interface StoryFacts {
  seconds: number;
  isReturning: boolean;
  isAnswering: boolean;
  hasAnswered: boolean;
}

const TIMELINE: readonly { chapter: Chapter; startsAt: number }[] = [
  { chapter: 'contact', startsAt: 20.5 },
  { chapter: 'launch', startsAt: LAUNCH_SECONDS },
  { chapter: 'homes', startsAt: 8.5 },
  { chapter: 'life', startsAt: 3.5 },
];

export function chapterAt({ seconds, isReturning, isAnswering, hasAnswered }: StoryFacts): Chapter {
  if (isAnswering) return 'answer';
  if (hasAnswered) return 'beacon';
  if (isReturning) return 'return';
  return TIMELINE.find(({ startsAt }) => seconds >= startsAt)?.chapter ?? 'power';
}

const ACTS: Record<Chapter, number> = {
  power: 1,
  life: 2,
  homes: 3,
  launch: 4,
  contact: 5,
  answer: 6,
  beacon: 6,
  return: 6,
};
export const ACT_COUNT = 6;

export function actOf(chapter: Chapter): number {
  return ACTS[chapter];
}

export function tell({ chapter, heardBy }: StoryMoment): string {
  const lines: Record<Chapter, string> = {
    power: 'It began as a circuit.',
    life: 'Then the current learned to live.',
    homes: 'They gather energy and carry it home to light their windows.',
    launch: 'They launched a satellite to find someone else.',
    contact: 'It found you. Will you answer?',
    answer: `${heardBy} of them heard you and are on their way.`,
    beacon: 'They will keep your beacon lit, so you can find them again.',
    return: 'You came back. Your beacon is still lit.',
  };
  return lines[chapter];
}
