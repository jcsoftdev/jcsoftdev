import { describe, expect, it } from 'vitest';
import { selectWork } from './case-studies.js';
import fallback from './portfolio.fallback.json';
import type { PublicProject } from './portfolio-fetch.js';

const projects = fallback.projects as PublicProject[];

function numbersIn(text: string): string[] {
  return text.match(/\d+/g) ?? [];
}

describe('selectWork', () => {
  it('leads with the three featured case studies in featured order', () => {
    expect(selectWork(projects).caseStudies.map(({ slug }) => slug)).toEqual([
      'multi-tenant-monitoring-saas',
      'enterprise-microservices-platform',
      'microfrontend-web-platform',
    ]);
  });

  it('keeps every other project in the index, newest first', () => {
    const { caseStudies, index } = selectWork(projects);
    expect(caseStudies.length + index.length).toBe(projects.length);
    const starts = index.map(({ startedAt }) => startedAt ?? '');
    expect(starts).toEqual([...starts].sort().reverse());
  });

  it('moves a project without case-study copy to the index', () => {
    const [project] = projects as [PublicProject];
    const unknown = { ...project, slug: 'brand-new', featuredOrder: 0 };
    expect(selectWork([unknown])).toEqual({ caseStudies: [], index: [unknown] });
  });

  it('only quotes figures that the project record states', () => {
    for (const study of selectWork(projects).caseStudies) {
      const record = projects.find(({ slug }) => slug === study.slug);
      const stated = numbersIn(`${record?.summary} ${record?.descriptionHtml}`);
      const quoted = numbersIn([study.outcome, study.context, ...study.contributions].join(' '));
      expect(quoted.filter((figure) => !stated.includes(figure))).toEqual([]);
    }
  });
});
