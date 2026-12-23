import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { describe, expect, it } from 'vitest';
import { selectWork } from '../lib/case-studies';
import fallback from '../lib/portfolio.fallback.json';
import type { PublicExperience, PublicProject } from '../lib/portfolio-fetch';
import CaseStudy from './CaseStudy.astro';
import ExperienceList from './ExperienceList.astro';
import ProjectIndex from './ProjectIndex.astro';

const { caseStudies, index } = selectWork(fallback.projects as PublicProject[]);
const experiences = fallback.experiences as PublicExperience[];

function count(html: string, pattern: RegExp): number {
  return [...html.matchAll(pattern)].length;
}

describe('CaseStudy', () => {
  it.each(caseStudies)('shows the outcome and a described figure for $slug', async (study) => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(CaseStudy, { props: { study } });
    expect(html).toContain(study.outcome);
    expect(html).toContain('data-reveal-item');
    expect(html).toMatch(/role="img"[^>]*aria-label="[^"]+"|<dl/);
  });

  it('draws the response times to scale', async () => {
    const study = caseStudies.find(({ figure }) => figure === 'response-time');
    const container = await AstroContainer.create();
    const html = await container.renderToString(CaseStudy, { props: { study } });
    expect(html).toContain('width: 100.00%');
    expect(html).toContain('width: 23.33%');
  });
});

describe('ProjectIndex', () => {
  it('lists every remaining project with its full record in the HTML', async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(ProjectIndex, { props: { projects: index } });
    expect(count(html, /<details/g)).toBe(index.length);
    for (const { descriptionHtml } of index) expect(html).toContain(descriptionHtml);
  });
});

describe('ExperienceList', () => {
  it('lists every role newest first', async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(ExperienceList, {
      props: { experiences: [...experiences].reverse() },
    });
    expect(count(html, /<li[^>]*data-portfolio-experience-card/g)).toBe(experiences.length);
    const positions = [...experiences]
      .sort((a, b) => b.startedAt.localeCompare(a.startedAt))
      .map(({ company }) => html.indexOf(company));
    expect(positions).toEqual([...positions].sort((a, b) => a - b));
  });
});
