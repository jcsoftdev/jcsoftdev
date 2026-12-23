import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MAX_BEACONS, recallBeacons, rememberBeacons } from './beacon-memory';
import { type Chapter, chapterAt, isClosing, tell } from './story';

const firstVisit = { isReturning: false, isAnswering: false, hasAnswered: false };

describe('chapterAt', () => {
  it.each([
    [0, 'power'],
    [4, 'life'],
    [9, 'homes'],
    [14, 'launch'],
    [30, 'contact'],
  ])('at %i seconds tells %s', (seconds, chapter) => {
    expect(chapterAt({ ...firstVisit, seconds })).toBe(chapter);
  });

  it('follows the visitor once they call', () => {
    const called = { ...firstVisit, seconds: 5, hasAnswered: true };
    expect(chapterAt({ ...called, isAnswering: true })).toBe('answer');
    expect(chapterAt(called)).toBe('beacon');
  });

  it('welcomes a returning visitor until they call again', () => {
    const back = { ...firstVisit, seconds: 40, isReturning: true };
    expect(chapterAt(back)).toBe('return');
    expect(chapterAt({ ...back, hasAnswered: true, isAnswering: true })).toBe('answer');
  });
});

it.each<[Chapter, boolean]>([
  ['contact', false],
  ['answer', false],
  ['beacon', true],
  ['return', true],
])('knows whether %s closes the story', (chapter, closes) => {
  expect(isClosing(chapter)).toBe(closes);
});

it('reports how many inhabitants heard the call', () => {
  expect(tell({ chapter: 'answer', heardBy: 58 })).toContain('58');
});

describe('beacon memory', () => {
  beforeEach(() => {
    const stored = new Map<string, string>();
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => stored.get(key) ?? null,
      setItem: (key: string, value: string) => stored.set(key, value),
    });
  });
  afterEach(() => vi.unstubAllGlobals());

  it('keeps only the most recent beacons', () => {
    rememberBeacons(Array.from({ length: MAX_BEACONS + 2 }, () => [0, 0, 1] as const));
    expect(recallBeacons()).toHaveLength(MAX_BEACONS);
  });

  it.each([
    'not json',
    '{"a":1}',
    '[[1,2],[5,5,5],["a",0,1],null]',
  ])('starts afresh when storage holds %s', (stored) => {
    localStorage.setItem('living-planet:beacons', stored);
    expect(recallBeacons()).toEqual([]);
  });
});
