import { describe, expect, it } from 'vitest';
import { splitSummary } from './summary-bullets.js';

describe('splitSummary', () => {
  it('separates the lead-in from the list items', () => {
    const { intro, bullets } = splitSummary(
      '<p>Lead.</p>\n<ul>\n<li>One <strong>bold</strong></li>\n<li>Two</li>\n</ul>'
    );
    expect(intro).toBe('<p>Lead.</p>');
    expect(bullets).toEqual(['One <strong>bold</strong>', 'Two']);
  });

  it('returns intro only when there is no list', () => {
    expect(splitSummary('<p>Just text.</p>')).toEqual({
      intro: '<p>Just text.</p>',
      bullets: [],
    });
  });

  it('handles null', () => {
    expect(splitSummary(null)).toEqual({ intro: '', bullets: [] });
  });
});
