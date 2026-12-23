import type { PublicProject } from './portfolio-fetch.js';
import { projectPeriod } from './project-period.js';

export type FigureId = 'insight-pipeline' | 'data-platform' | 'response-time';

interface CaseStudyCopy {
  figure: FigureId;
  outcome: string;
  context: string;
  contributions: string[];
}

export interface CaseStudy extends CaseStudyCopy {
  slug: string;
  name: string;
  period: string | null;
}

export interface WorkSelection {
  caseStudies: CaseStudy[];
  index: PublicProject[];
}

const CASE_STUDY_COPY: ReadonlyMap<string, CaseStudyCopy> = new Map([
  [
    'multi-tenant-monitoring-saas',
    {
      figure: 'insight-pipeline',
      outcome:
        'Checks run every 30 seconds, an LLM explains what changed and alerts go out in real time.',
      context:
        'A multi-tenant platform that takes snapshots of web pages and detects visual and content changes.',
      contributions: [
        'Put together the insight pipeline with LangGraph on Amazon Bedrock, reading text and images, behind a Django REST Framework API.',
        'Designed the tenant model: one PostgreSQL schema each, subdomain routing and automatic provisioning.',
        'Defined 17 hexagonal modules with clear dependency rules; the Go services talk over REST and gRPC.',
        'Moved every service into containers and deployed them to AWS with Terraform, on Fargate Spot to keep costs down.',
      ],
    },
  ],
  [
    'enterprise-microservices-platform',
    {
      figure: 'data-platform',
      outcome:
        'Banking data lands validated in Azure SQL and Databricks, with 80%+ test coverage enforced in CI.',
      context:
        'An event-driven platform on AKS: Go and NestJS services talking over Service Bus and Kafka.',
      contributions: [
        'Wrote the FastAPI and pandas pipelines that ingest, validate and load the data.',
        'Built a queue-based service that generates bulk CSV and Excel reports and streams them to the frontend in chunks.',
        'Implemented single sign-on with Azure AD across several applications.',
        'Developed a Go microservice on AWS Lambda, with provisioned concurrency and CloudWatch monitoring.',
      ],
    },
  ],
  [
    'microfrontend-web-platform',
    {
      figure: 'response-time',
      outcome: 'Redis caching cut response times by 76%, from 30 seconds to 7.',
      context: 'Full-stack applications for US clients, organized as microfrontends with Nx.',
      contributions: [
        'Used SSR and SSG to improve SEO and bring load times under 3 seconds.',
        'Designed the logic and API flows for an AI chatbot.',
        'Replaced Redux with Zustand and documented the component library in Storybook.',
        'Was in charge of production releases on Amazon RDS and EC2.',
      ],
    },
  ],
]);

function byFeaturedOrder(a: PublicProject, b: PublicProject): number {
  return (
    (a.featuredOrder ?? Number.POSITIVE_INFINITY) - (b.featuredOrder ?? Number.POSITIVE_INFINITY)
  );
}

function byMostRecent(a: PublicProject, b: PublicProject): number {
  return (b.startedAt ?? '').localeCompare(a.startedAt ?? '');
}

export function selectWork(projects: PublicProject[]): WorkSelection {
  const caseStudies = [...projects].sort(byFeaturedOrder).flatMap((project) => {
    const copy = CASE_STUDY_COPY.get(project.slug);
    if (!copy) return [];
    const period = projectPeriod(project.startedAt, project.endedAt);
    return [{ ...copy, slug: project.slug, name: project.name, period }];
  });
  const index = projects.filter(({ slug }) => !CASE_STUDY_COPY.has(slug)).sort(byMostRecent);
  return { caseStudies, index };
}
