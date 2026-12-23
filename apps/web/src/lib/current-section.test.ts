import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { sectionLinks, trackCurrentSection } from './current-section';

type Entry = { target: Element; isIntersecting: boolean };
let notify: (entries: Entry[]) => void;
const observed: string[] = [];

class FakeIntersectionObserver {
  constructor(callback: (entries: Entry[]) => void) {
    notify = callback;
  }
  observe(element: Element) {
    observed.push(element.id);
  }
  disconnect() {}
}

function section(id: string): Element {
  const element = document.getElementById(id);
  if (!element) throw new Error(`missing section ${id}`);
  return element;
}

function currentLabels(): (string | null)[] {
  return [...document.querySelectorAll('[aria-current]')].map((link) => link.textContent);
}

beforeEach(() => {
  observed.length = 0;
  vi.stubGlobal('IntersectionObserver', FakeIntersectionObserver);
  document.body.innerHTML = `
    <nav>
      <a href="/#work">Work</a>
      <a href="/#experience">Experience</a>
      <a href="/#missing">Missing</a>
      <a href="/blog">Writing</a>
    </nav>
    <section id="work"></section>
    <section id="experience"></section>`;
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('trackCurrentSection', () => {
  const start = (clearOutside: boolean) =>
    trackCurrentSection(sectionLinks('nav a'), {
      rootMargin: '0px',
      current: 'location',
      clearOutside,
    });

  it('observes only the sections that exist on the page', () => {
    start(true);
    expect(observed).toEqual(['work', 'experience']);
  });

  it('moves the mark to the section that enters', () => {
    start(true);
    notify([{ target: section('work'), isIntersecting: true }]);
    notify([
      { target: section('experience'), isIntersecting: true },
      { target: section('work'), isIntersecting: false },
    ]);
    expect(currentLabels()).toEqual(['Experience']);
  });

  it.each([
    [true, []],
    [false, ['Work']],
  ])('with clearOutside %s leaves %j once no section is in view', (clearOutside, expected) => {
    start(clearOutside);
    notify([{ target: section('work'), isIntersecting: true }]);
    notify([{ target: section('work'), isIntersecting: false }]);
    expect(currentLabels()).toEqual(expected);
  });

  it('does nothing on a page without matching sections', () => {
    document.body.innerHTML = '<nav><a href="/#work">Work</a></nav>';
    expect(start(true)).toBeNull();
  });
});
