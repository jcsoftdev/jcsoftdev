/**
 * The CV, as data.
 *
 * /resume used to render the portfolio payload the homepage already fetches,
 * which meant it could never drift from the Experience section — but it also
 * meant it could only ever show what that payload carries: company, role, dates
 * and a summary. The PDF handed to recruiters has a profile, a skills matrix,
 * core competencies, a tech stack and a bullet list per engagement, and an
 * education section. None of that has anywhere to live in the database.
 *
 * So this file is the CV document, transcribed from
 * `Juan Carlos Valencia CV en.pdf`, and /resume renders it directly. The homepage
 * still reads the database. They CAN now disagree — that is the deliberate
 * trade: the page you send someone should say exactly what the file you send
 * them says.
 *
 * Keep this file and the PDF in step. If the PDF is the artifact you edit, this
 * is what you update afterwards.
 *
 * Client and product names stay out, here as everywhere: engagements are named
 * by what they are.
 */

export interface LabelledText {
  label: string;
  value: string;
}

export interface ResumeProject {
  label: string;
  name: string;
  /** The tech line that sits under the project title. */
  stack: string;
  summary: string;
  bullets: string[];
}

export interface ResumeRole {
  company: string;
  role: string;
  period: string;
  summary?: string;
  /** Bullets belonging to the role itself rather than to one engagement. */
  bullets?: string[];
  stack?: string;
  projects?: ResumeProject[];
}

/**
 * Contact details that belong on the printed CV but not on the public page.
 *
 * Base64 rather than plain text, and decoded only when the browser enters print
 * mode. Two separate reasons:
 *
 *   - `display: none` would not help at all. The text still ships in the markup,
 *     which is exactly what an address harvester reads.
 *   - Encoding keeps the literal strings out of the served HTML, so a crawler
 *     grepping for an email pattern or a phone number finds nothing.
 *
 * Be clear about what this is: obfuscation, not protection. Anything the browser
 * can render, a determined scraper can extract — it only has to run the same
 * `atob` this page does. The point is to defeat the naive harvester that makes
 * up nearly all of the traffic, not to make the data unreachable.
 *
 * Order matters. These are prepended to the contact list, and the screen-only
 * rows drop out in print, so the printed grid reads exactly as the PDF does:
 * email beside phone, then linkedin beside github.
 *
 * Decode with `atob` to read or change these.
 */
export const PRINT_ONLY_CONTACT: { value: string; href: string; icon: string }[] = [
  // ajcarlos032@gmail.com
  {
    value: 'YWpjYXJsb3MwMzJAZ21haWwuY29t',
    href: 'bWFpbHRvOmFqY2FybG9zMDMyQGdtYWlsLmNvbQ==',
    icon: '#i-mail',
  },
  // +51 900 209 147
  { value: 'KzUxIDkwMCAyMDkgMTQ3', href: 'dGVsOis1MTkwMDIwOTE0Nw==', icon: '#i-phone' },
];

export const PROFILE: string[] = [
  "I'm a full-stack developer with 9+ years of experience building products from start to finish and seeing them through to production. On the backend I work mostly with Python (FastAPI, Django REST Framework), and also with Node.js/NestJS and Go; on the frontend, with React, Next.js and Vue. I've worked at global consultancies like GlobalLogic and Globant, and before that at a Peruvian software company, on projects in banking, healthcare, telecom, e-commerce, pharmacies and gas distribution.",
  "In recent years I've had the chance to take generative AI to production: pipelines orchestrated with LangGraph on Amazon Bedrock (text and vision), agentic workflows and the API logic for an AI chatbot. I have experience with Azure (AKS, Service Bus, API Management, Key Vault, Azure AD, Azure DevOps) and AWS, working with Docker, Kubernetes, Terraform and CI/CD. I'm used to working hand in hand with clients and product teams, from gathering requirements all the way to production releases and support, and I also do code reviews and mentor other developers.",
];

export const HIGHLIGHTS: LabelledText[] = [
  {
    label: 'AI in production',
    value:
      'an insights pipeline built with LangGraph and Amazon Bedrock (multimodal LLM), exposed through a Django REST Framework API inside a multi-tenant platform.',
  },
  {
    label: 'Python for data',
    value:
      'ETL pipelines with FastAPI and pandas that process banking data into Azure SQL and Databricks.',
  },
  {
    label: 'Performance',
    value: '76% faster response times (from 30s to 7s) thanks to Redis caching.',
  },
  {
    label: 'Architecture & quality',
    value:
      '17 modules with hexagonal architecture (DDD), microservices on AKS with Service Bus and Kafka, and 80%+ test coverage with SonarQube quality gates.',
  },
];

export const STRENGTHS: string[] = [
  'Integrating LLMs into production solutions (Bedrock, OpenAI)',
  'Orchestrating agents and workflows with LangGraph',
  'Building Python APIs with FastAPI and Django REST Framework',
  'Designing microservices on Azure (AKS, Service Bus)',
  'Containerizing and deploying with Docker, Kubernetes and Terraform',
  'Setting up CI/CD pipelines with Azure DevOps and GitHub Actions',
  'Modeling relational databases and caching (PostgreSQL, Azure SQL, Redis)',
  'Securing APIs with OAuth 2.0, JWT, RBAC and SSO',
  'Automating tests with pytest, Jest and TestContainers',
  'Designing systems with hexagonal architecture and DDD',
];

export const TECH_STACK: LabelledText[] = [
  {
    label: 'AI / LLM',
    value:
      'Claude (Sonnet, Opus) via Amazon Bedrock, OpenAI GPT, DeepSeek · LangGraph, LangChain · RAG, multimodal (text + vision), agentic workflows, prompt engineering',
  },
  { label: 'Languages', value: 'Python, Go, TypeScript, JavaScript, PHP' },
  { label: 'Backend · Python', value: 'FastAPI, Django, Django REST Framework, pandas, pytest' },
  {
    label: 'Backend · Node.js',
    value: 'NestJS, Express, Hono, BullMQ, Socket.io, Zod / nestjs-zod',
  },
  { label: 'Backend · Go', value: 'Chi, gRPC' },
  {
    label: 'APIs & integrations',
    value:
      'REST (OpenAPI/Swagger), GraphQL (Apollo Client / Server), gRPC, microservices, events (Azure Service Bus, Kafka), webhooks',
  },
  {
    label: 'Azure',
    value:
      'AKS, Service Bus, API Management, Key Vault, Application Insights, Azure SQL, Azure AD / MSAL, Azure DevOps',
  },
  {
    label: 'AWS',
    value:
      'Bedrock, ECS/Fargate, Lambda, API Gateway, EC2, RDS, S3, CloudFront, SQS, Amplify, CloudWatch',
  },
  { label: 'GCP', value: 'Cloud Run, Cloud Build, Cloud Storage' },
  {
    label: 'Containers & IaC',
    value:
      'Docker, Docker Compose, Kubernetes (AKS), Terraform, CI/CD (GitHub Actions, Azure DevOps, Cloud Build)',
  },
  {
    label: 'Databases & caching',
    value:
      'PostgreSQL, SQL Server (Azure SQL), MySQL, MongoDB, Redis, DynamoDB, Elasticsearch, Databricks SQL · Prisma, TypeORM',
  },
  {
    label: 'Testing & quality',
    value:
      'pytest, Jest, TestContainers, Cypress, Playwright, SonarQube, Storybook, Semantic Release',
  },
  {
    label: 'API security',
    value:
      'JWT (access + refresh), OAuth 2.0, RBAC, SSO with Azure AD / MSAL, Key Vault, schema validation (Zod, class-validator)',
  },
  {
    label: 'Architecture',
    value:
      'Hexagonal, DDD, microservices, multi-tenant, event-driven, feature flags, monorepos (Nx, Turborepo)',
  },
  {
    label: 'Frontend · React',
    value: 'React 16+, Next.js 12+, Redux, Zustand, TanStack Query, SWR, TanStack Table, i18next',
  },
  { label: 'Frontend · Vue', value: 'Vue 3 (Composition API), Vue 2, Pinia, Vuex' },
  { label: 'Web Components', value: 'Lit (Custom Elements, Shadow DOM, SSR)' },
  {
    label: 'UI & styling',
    value: 'Tailwind CSS, shadcn/ui, Radix UI, Material UI, Styled Components, SASS / CSS Modules',
  },
  { label: 'Mobile', value: 'React Native, Expo' },
  { label: 'How I work', value: 'Linux/Unix, Git, Scrum, code reviews and mentoring' },
  { label: 'Going deeper into', value: 'Data analysis with pandas' },
];

export const EXPERIENCE: ResumeRole[] = [
  {
    company: 'GlobalLogic',
    role: 'Senior Software Engineer',
    period: 'OCT 2023 — JUN 2026',
    summary:
      'I worked end to end on several projects for clients and internal teams: backend services in Python, Node.js and Go, LLM integration, microservices, REST/gRPC APIs, event-driven systems and deployments on Azure and AWS.',
    projects: [
      {
        label: 'PROJECT',
        name: 'Web monitoring platform with AI insights',
        stack:
          'Python · Django REST Framework · LangGraph · Amazon Bedrock (LLM + vision) · Go 1.25 · Chi · gRPC · Node.js · TypeScript · BullMQ · PostgreSQL 17 · Redis · MinIO · Elasticsearch · Patchright/Playwright · Resend · OAuth 2.0 · JWT · SSE · Docker · Terraform · AWS (Amplify, ECS Fargate Spot) · TestContainers · Next.js 16 · React 19 · Tailwind · Radix UI · Turborepo',
        summary:
          'A multi-tenant platform that takes snapshots of web pages, detects visual and content changes (pixel-diff and HTML analysis), generates insights with LLMs and notifies users in real time. It includes per-tenant isolation, OAuth, RBAC and a hexagonal architecture with 17 DDD modules.',
        bullets: [
          'Put together the AI insights pipeline with LangGraph on Amazon Bedrock (multimodal LLM: text + vision). It runs on a worker queue and generates suggestions for each tenant, exposed through a Django REST Framework API.',
          'Orchestrated the whole flow (snapshot → change detection → AI insight → alert) with background processing (BullMQ and worker pools) and checks scheduled every 30s.',
          'Designed the multi-tenant model: one PostgreSQL schema per tenant, subdomain-based routing and automatic schema provisioning for every new tenant.',
          'Defined 17 modules with hexagonal architecture (DDD) and clear dependency rules (domain ← application ← infrastructure); the Go services use Chi (REST) and gRPC to talk to each other.',
          'Took care of API security: JWT (access + refresh), OAuth 2.0 with Google and GitHub, and a BFF to share cookies securely across subdomains. Real-time notifications go over SSE.',
          'Built a browser-automation scraper (Patchright) with anti-detection, fingerprint injection, ad blocking and concurrent page processing.',
          'Built the frontend in Next.js 16 (App Router) with React 19, Tailwind and Radix UI, inside a Turborepo monorepo with 5 shared packages.',
          'Moved every service into Docker containers and deployed them to AWS with Terraform: the frontend on Amplify Hosting and the backend on Amazon ECS with Fargate Spot to keep costs down. For local development, Docker Compose with PostgreSQL, LocalStack and hot-reload with Air.',
          'Designed optimized PostgreSQL schemas (indexes and per-tenant isolation), and added Elasticsearch search, transactional emails with Resend and webhooks to Slack, Teams and Discord.',
          'Leaned on AI tools (Claude Code, GitHub Copilot, Bedrock API) to generate insights, review code and make architecture decisions.',
        ],
      },
      {
        label: 'PROJECT',
        name: 'Microservices and data platform on Azure',
        stack:
          'Python (FastAPI, pandas) · Go · Node.js · TypeScript · NestJS · AKS · Azure Service Bus · Kafka · Azure SQL · TypeORM · MongoDB · Redis · Elasticsearch · Socket.io · Azure AD / MSAL · API Management · Key Vault · App Insights · Azure DevOps · Databricks SQL · Apollo Server · Docker · AWS (Lambda, API Gateway, CloudWatch) · Jest · TestContainers · Semantic Release · React · Vue 3 · Pinia',
        summary:
          'A microservices platform on Azure (AKS) with hexagonal architecture and event-driven communication (Service Bus, Kafka): Go and Node.js/NestJS services, cloud-native observability, React and Vue frontends, and solid engineering practices across teams.',
        bullets: [
          'Developed Python services with FastAPI and pandas: ETL pipelines that ingest, validate and load banking data into Azure SQL and Databricks, and a queue-based microservice that generates bulk CSV/Excel reports and streams them to the frontend in chunks.',
          'Took part in designing the architecture of the distributed platform, with hexagonal architecture and well-defined domain boundaries (DDD).',
          'Implemented event-driven communication with Azure Service Bus and Kafka, and improved performance with vectorized operations and query tuning.',
          'Modeled the relational data on Azure SQL with TypeORM (indexes, repository pattern) and designed MongoDB schemas.',
          'Implemented SSO with Azure AD / MSAL across several applications, plus Elasticsearch search and a real-time microservice with Socket.io.',
          'Built REST and GraphQL APIs with Apollo Server (resolvers and subscriptions), exposed services over gRPC with protobuf and wrote Databricks SQL queries for reporting.',
          'Developed a Go microservice (goroutines, channels) on AWS Lambda behind API Gateway, with Provisioned Concurrency, IAM roles and CloudWatch monitoring.',
          'Developed responsive frontends with React, Vue 3 and TypeScript, and migrated one of the apps to shadcn/ui.',
          'Handled state in Vue 3 with Pinia, consuming a GraphQL layer that proxied several microservices and normalizing their responses into a single state model.',
          'Looked after quality with Jest, TestContainers and SonarQube quality gates in CI/CD (80%+ coverage), with automated versioning through Semantic Release.',
          'Did code reviews and gave technical guidance to distributed teams working in Scrum.',
        ],
      },
      {
        label: 'PROJECT',
        name: 'Client web apps (Next.js + Nx)',
        stack:
          'React · Next.js · Node.js · NestJS · PostgreSQL · Redis · Zustand · Nx · TanStack Query / Table · SWR · Zod / nestjs-zod · i18next · Storybook · Docusaurus · Jest · Cypress · AWS (S3, SQS, Lambda, RDS, EC2, CloudFront)',
        summary:
          'High-performance full-stack applications organized as microfrontends with Nx, with SSR/SSG for SEO, Redis caching and production deployments on AWS.',
        bullets: [
          'Built full-stack applications with React/Next.js and Node/NestJS; with SSR and SSG we improved SEO and brought load times under 3 seconds.',
          'Implemented Redis caching and cut response times by 76% (from 30s to 7s).',
          'Designed the logic and API flows to integrate an AI chatbot, along with an interactive map-based UI with custom visualizations.',
          'Organized the frontend into microfrontends with Nx, documented the component library in Storybook and added i18next localization (English) for US clients.',
          'Replaced Redux with Zustand; handled server state with TanStack Query and SWR, built data grids with TanStack Table and validated schemas with Zod / nestjs-zod.',
          'Designed and optimized PostgreSQL schemas (indexes, partitions and query tuning).',
          'Was in charge of production releases on Amazon RDS (RDS Proxy) and EC2, kept the Next.js apps running on CloudFront and integrated S3, SQS and Lambda.',
          'Kept automated tests running with Jest (unit) and Cypress (E2E), at 80%+ coverage.',
        ],
      },
      {
        label: 'PROJECT',
        name: 'Documents and forms portal',
        stack:
          'NestJS 11 · TypeScript · PostgreSQL · Prisma ORM · Passport JWT · Google Drive API · Swagger/OpenAPI · Docker · AWS ECS (Fargate Spot)',
        summary:
          'A REST API to manage content and forms with built-in Google Drive storage: modular NestJS with RBAC, hierarchically organized documents and dynamic forms that accept both authenticated and anonymous submissions.',
        bullets: [
          'Designed a modular NestJS application with 10+ modules: authentication, users, content, dynamic forms, roles and Google Drive integration.',
          'Implemented authentication and authorization with Passport JWT and RBAC, using junction tables for fine-grained many-to-many permissions.',
          'Put together a hierarchical CMS with unlimited nesting (parent-child relationships) and two-way sync with Google Drive.',
          'Designed a dynamic forms system with configurable fields, validation rules and multipart file uploads with Multer, for authenticated and anonymous users.',
          'Integrated the Google Drive API v3 with a service account and file streaming: metadata lives in PostgreSQL and files in Drive (hybrid storage).',
          'Used Prisma ORM for type-safe operations and migrations, applied global validation with ValidationPipe, class-validator and DTOs, and documented the API with Swagger/OpenAPI.',
          'Set up the CI/CD pipelines to Amazon ECS (Fargate Spot) with Docker and per-environment configuration.',
        ],
      },
      {
        label: 'MOBILE APP',
        name: 'Portal mobile app',
        stack:
          'React Native · Expo · TypeScript · Zustand · Axios · expo-router · react-native-pdf · Expo Secure Store · EAS',
        summary:
          'A cross-platform app (iOS, Android and web) with hierarchical content navigation, an offline PDF viewer, dynamic forms and an admin panel with RBAC.',
        bullets: [
          'Designed the cross-platform architecture with a single TypeScript codebase and per-platform builds with EAS (dev, preview and production).',
          'Implemented file-based routing with expo-router and a Guardian component that protects routes and restores the session automatically.',
          'Put together a modular state architecture with Zustand (six domain stores), decoupled from the API layer to avoid circular dependencies.',
          'Implemented authentication with JWT stored in Expo Secure Store and an advanced PDF viewer (react-native-pdf) with offline caching.',
          'Developed dynamic forms with a multi-step wizard, validation and file uploads, plus an admin panel with user CRUD and role management.',
        ],
      },
    ],
  },
  {
    company: 'Globant',
    role: 'Full-Stack Developer',
    period: 'JUN 2021 — OCT 2023',
    summary:
      'I joined as a frontend developer and moved into a full-stack role in 2022, working on web platforms for global brands with different client teams.',
    projects: [
      {
        label: 'PROJECT',
        name: 'Healthcare web platform',
        stack:
          'React · Next.js · Redux · Material UI · Node.js · Express · Python · Salesforce · Drupal · DynamoDB · AWS (Lambda, API Gateway, EC2, S3, CloudWatch) · Jest',
        summary:
          'Corporate websites and backend integrations for a global healthcare company: React/Next.js sites, Node.js services and Salesforce and Drupal integrations on AWS.',
        bullets: [
          'Built REST APIs with Node.js/Express on AWS Lambda and API Gateway to serve content and leads to the web apps.',
          'Developed integrations that sync web form leads and customer data with Salesforce, with validations, retries and error logging.',
          'Integrated Salesforce and Drupal through a Node.js middleware deployed on Amazon EC2.',
          'Wrote Python scripts to migrate and validate content between Drupal environments and to export lead reports from Salesforce.',
          'Designed the DynamoDB data models (partition keys, GSIs, indexed pagination and batch operations).',
          'Optimized landing page performance with Next.js (SSR, lazy loading and code splitting), improving SEO, organic traffic and keyword rankings.',
          'Built multi-country, multi-language sites with content managed in Drupal and rendered with Next.js, reusing a shared component library across markets.',
          'Implemented hexagonal architecture on the frontend to work by features.',
          'Implemented the privacy requirements of a regulated industry: cookie consent, secure handling of form data and accessibility reviews.',
          'Set up the CI/CD pipelines for the web apps and Lambda services, with separate dev, staging and production environments.',
          'Wrote unit and integration tests with Jest for React components and Node.js services.',
          'Worked in Scrum with product owners and designers: estimating stories, reviewing PRs and supporting production releases.',
        ],
      },
      {
        label: 'PROJECT',
        name: 'Telecom web and UI libraries',
        stack:
          'React · Lit · Web Components (Shadow DOM, SSR) · Google Tag Manager · CSS/JS animations · AWS Lambda',
        summary:
          'UI libraries, web components and high-traffic landing pages for a large telecom company.',
        bullets: [
          'Developed reusable React components for several landing pages with island architecture: SSR for most of the page and hydration only for the interactive sections.',
          'Put together a shared web components library with Lit (Custom Elements, Shadow DOM), used across landing pages and teams.',
          'Added SSR to the web components (Lit SSR, Declarative Shadow DOM) so content shows up before hydration, improving FCP, LCP and SEO.',
          'Optimized component performance: less layout thrashing and fewer repaints, CSS containment, transform/opacity animations and lazy loading for below-the-fold content.',
          'Built a themable, accessible React UI library, versioned and documented so other teams could adopt it.',
          'Implemented Google Tag Manager with custom event tracking and built smooth, performant CSS/JavaScript animations.',
          'Improved accessibility following WCAG and worked closely with designers on responsive interfaces.',
          "Did code reviews, debugging and refactoring, and built AWS Lambda functions that detect the user's internet provider IP ranges using geolocation APIs.",
        ],
      },
    ],
  },
  {
    company: 'IDW',
    role: 'Frontend Developer',
    period: 'SEP 2020 — APR 2021',
    summary:
      'I was in charge of the frontend architecture and the AWS deployment of an e-commerce platform built with React and TypeScript.',
    stack:
      'React · TypeScript · Styled Components · Webpack · Vite · Redux · Context API · React Helmet · AWS (EC2, S3, CloudFront, Lambda)',
    bullets: [
      'Defined the frontend architecture with React + TypeScript: folder structure, component patterns, linting rules and typing conventions.',
      'Built responsive components with Styled Components (CSS-in-JS) and consistent design tokens; handled global state combining Redux and Context API.',
      'Brought in TypeScript gradually, replacing JS modules with typed interfaces and generics to catch errors during development.',
      'Migrated the build from Webpack to Vite (esbuild, fast HMR), which cut build and deploy times considerably.',
      'Optimized SEO with React Helmet (titles, meta tags, Open Graph) and preloading of critical assets.',
      'Deployed services on AWS EC2 (PM2, security groups restricted to CloudFront) and built AWS Lambda functions for validation, transformation and process automation.',
    ],
  },
  {
    company: 'Peru Software S.A.C.',
    role: 'Full-Stack Developer',
    period: 'MAR 2017 — SEP 2020',
    summary:
      'My first years as a developer: web systems built from start to finish for different clients, from architecture design to deployment.',
    projects: [
      {
        label: 'PROJECT',
        name: 'Real-time donation platform',
        stack:
          'React · Node.js · Express · MongoDB · WebSockets (Socket.io) · Google Maps API · GCP (Cloud Run, Cloud Build, Cloud Storage)',
        summary: 'A donation platform built end to end and deployed on GCP.',
        bullets: [
          'Designed the full architecture (React frontend, Node.js backend, MongoDB and WebSockets) and implemented real-time donation tracking with Socket.io.',
          'Developed location-based features with the Google Maps API: geocoding, distance calculations and interactive maps.',
          'Optimized MongoDB with efficient document schemas, indexes for the highest-traffic queries and refactoring of complex queries; also implemented structured logging and error-handling middleware.',
          'Designed REST APIs with Express (routing, validation, authentication and consistent response formats).',
          'Deployed the services in containers on GCP Cloud Run, with separate environments and autoscaling; used Cloud Build for CI/CD and Cloud Storage for assets.',
        ],
      },
      {
        label: 'PROJECT',
        name: 'Sales and inventory system for pharmacies',
        stack: 'Vue 2 · Vuex · Laravel · PHP · MySQL · JWT',
        summary:
          'A point-of-sale (POS) and inventory system for pharmacies, with reporting and authentication.',
        bullets: [
          'Designed normalized MySQL schemas with foreign keys and indexing strategies, and implemented the Service and Repository patterns in Laravel.',
          'Optimized MySQL with composite and covering indexes, eager loading to get rid of N+1 queries and more efficient JOINs.',
          'Implemented JWT authentication and built the financial reporting modules: daily sales, revenue breakdowns and inventory valuation.',
        ],
      },
      {
        label: 'PROJECT',
        name: 'Gas delivery tracking',
        stack: 'Vue 2 · Vuex · Laravel REST API · MySQL · QR codes · Geolocation',
        summary:
          'Gas delivery tracking with QR codes and real-time geolocation for a fuel distributor.',
        bullets: [
          'Designed the delivery tracking flow with a unique QR code per order and implemented scanning and validation in Vue 2.',
          'Built secure, high-performance REST APIs in Laravel, with authentication, role-based middleware, throttling and optimized queries.',
          'Integrated geolocation tracking (GPS coordinates stored in MySQL with timestamps) and optimized Vue 2 rendering for unstable networks.',
          'Built monitoring dashboards for supervisors that combine QR validation results with geolocation history.',
        ],
      },
    ],
  },
];

export const EDUCATION = {
  degree: 'Systems Engineering',
  school: 'Universidad Nacional del Centro del Perú',
  detail: 'Background in software architecture, algorithms, databases and distributed systems.',
};

export const COURSES_AND_LANGUAGES: string[] = [
  'Platzi (verified profile)',
  'Frontend Masters',
  'English B2 (ICPNA)',
];
