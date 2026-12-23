/**
 * Seed data for jcsoftdev portfolio.
 *
 * Pure data export — no DB awareness, no side effects.
 * Consumed by run.ts (the seed runner) and covered by data.test.ts (shape validation).
 *
 * Data source: Juan Carlos Valencia CV (PDF, 2026-12-18).
 *
 * Structure mirrors the CV exactly: rows are EMPLOYERS, not engagements. The
 * work delivered inside a role is listed as project lines in the summary, so
 * /resume and the homepage render the same breakdown without a schema change.
 *
 * Client and product names are deliberately absent — engagements are described
 * by what they are, never by whose brand they carried.
 *
 * All heroMediaId values are null — media pipeline is deferred.
 */
import type { NewExperience, NewProject } from '../schema/index.js';

export const seedExperiences: NewExperience[] = [
  {
    company: 'GlobalLogic',
    role: 'Senior Software Engineer',
    summary:
      'I worked end to end on several projects for clients and internal teams: backend services in Python, Node.js and Go, LLM integration, microservices, REST/gRPC APIs, event-driven systems and deployments on Azure and AWS.\n\n' +
      '- **Web monitoring platform with AI insights** — LangGraph pipeline on Amazon Bedrock (text + vision) behind a Django REST Framework API, one Postgres schema per tenant, 17 hexagonal/DDD modules, Go and Node.js services, deployed with Terraform on ECS Fargate Spot.\n' +
      '- **Microservices and data platform on Azure** — FastAPI and pandas ETL pipelines that load banking data into Azure SQL and Databricks, Go and NestJS services on AKS with Service Bus and Kafka, and 80%+ coverage gates in CI.\n' +
      '- **Client web apps (Next.js + Nx)** — microfrontends with SSR/SSG, the API logic for an AI chatbot, and Redis caching that cut response times 76% (30s to 7s).\n' +
      '- **Documents and forms portal** — modular NestJS 11 REST API with RBAC, dynamic forms and two-way Google Drive sync, plus an Expo app for iOS, Android and web.',
    startedAt: '2023-10-01',
    endedAt: '2026-06-01',
    location: 'Lima, Peru',
    displayOrder: 1,
  },
  {
    company: 'Globant',
    role: 'Full-Stack Developer',
    summary:
      'I joined as a frontend developer and moved into a full-stack role in 2022, working on web platforms for global brands with different client teams.\n\n' +
      '- **Healthcare web platform** — multi-country React/Next.js sites, Node.js APIs on AWS Lambda, Salesforce and Drupal integrations, and DynamoDB data models for a global healthcare company.\n' +
      '- **Telecom web and UI libraries** — shared web components library built with Lit and server-side rendering, an accessible React UI library, and high-traffic landing pages with island architecture.\n' +
      '- Implemented the privacy requirements of a regulated industry: cookie consent, secure handling of form data and accessibility reviews.\n' +
      '- Set up the CI/CD pipelines for the web apps and Lambda services, with separate dev, staging and production environments.',
    startedAt: '2021-06-01',
    endedAt: '2023-10-01',
    location: 'Lima, Peru',
    displayOrder: 2,
  },
  {
    company: 'IDW',
    role: 'Frontend Developer',
    summary:
      'I was in charge of the frontend architecture and the AWS deployment of an e-commerce platform built with React and TypeScript.\n\n' +
      '- Defined the frontend architecture with React + TypeScript: folder structure, component patterns, linting rules and typing conventions.\n' +
      '- Built responsive components with Styled Components (CSS-in-JS) and consistent design tokens; handled global state combining Redux and Context API.\n' +
      '- Migrated the build from Webpack to Vite (esbuild, fast HMR), which cut build and deploy times considerably.\n' +
      '- Optimized SEO with React Helmet (titles, meta tags, Open Graph) and preloading of critical assets.\n' +
      '- Deployed services on AWS EC2 (PM2, security groups restricted to CloudFront) and built AWS Lambda functions for validation, transformation and process automation.',
    startedAt: '2020-09-01',
    endedAt: '2021-04-01',
    location: 'Lima, Peru',
    displayOrder: 3,
  },
  {
    company: 'Peru Software S.A.C.',
    role: 'Full-Stack Developer',
    summary:
      'My first years as a developer: web systems built from start to finish for different clients, from architecture design to deployment.\n\n' +
      '- **Real-time donation platform** — React, Node.js, MongoDB and Socket.io, with Google Maps features, deployed in containers on GCP Cloud Run.\n' +
      '- **Sales and inventory system for pharmacies** — point of sale, inventory and financial reporting with Vue 2, Laravel and MySQL.\n' +
      '- **Gas delivery tracking** — a unique QR code per order and real-time geolocation for a fuel distributor, tuned for unstable networks.',
    startedAt: '2017-03-01',
    endedAt: '2020-09-01',
    location: 'Lima, Peru',
    displayOrder: 4,
  },
];

export const seedProjects: NewProject[] = [
  {
    slug: 'multi-tenant-monitoring-saas',
    name: 'Web monitoring platform with AI insights',
    summary:
      'A multi-tenant platform that takes snapshots of web pages, detects visual and content changes (pixel-diff and HTML analysis), generates insights with LLMs and notifies users in real time. It includes per-tenant isolation, OAuth, RBAC and a hexagonal architecture with 17 DDD modules.',
    description:
      '- Put together the AI insights pipeline with LangGraph on Amazon Bedrock (multimodal LLM: text + vision). It runs on a worker queue and generates suggestions for each tenant, exposed through a Django REST Framework API.\n' +
      '- Orchestrated the whole flow (snapshot → change detection → AI insight → alert) with background processing (BullMQ and worker pools) and checks scheduled every 30s.\n' +
      '- Designed the multi-tenant model: one PostgreSQL schema per tenant, subdomain-based routing and automatic schema provisioning for every new tenant.\n' +
      '- Defined 17 modules with hexagonal architecture (DDD) and clear dependency rules (domain ← application ← infrastructure); the Go services use Chi (REST) and gRPC to talk to each other.\n' +
      '- Took care of API security: JWT (access + refresh), OAuth 2.0 with Google and GitHub, and a BFF to share cookies securely across subdomains. Real-time notifications go over SSE.\n' +
      '- Moved every service into Docker containers and deployed them to AWS with Terraform: the frontend on Amplify Hosting and the backend on Amazon ECS with Fargate Spot to keep costs down. For local development, Docker Compose with PostgreSQL, LocalStack and hot-reload with Air.',
    repoUrl: null,
    liveUrl: null,
    featuredOrder: 1,
    startedAt: '2026-01-01',
    endedAt: '2026-06-01',
    heroMediaId: null,
  },
  {
    slug: 'enterprise-microservices-platform',
    name: 'Microservices and data platform on Azure',
    summary:
      'A microservices platform on Azure (AKS) with hexagonal architecture and event-driven communication (Service Bus, Kafka): Go and Node.js/NestJS services, cloud-native observability, React and Vue frontends, and solid engineering practices across teams.',
    description:
      '- Developed Python services with FastAPI and pandas: ETL pipelines that ingest, validate and load banking data into Azure SQL and Databricks, and a queue-based microservice that generates bulk CSV/Excel reports and streams them to the frontend in chunks.\n' +
      '- Implemented event-driven communication with Azure Service Bus and Kafka, and improved performance with vectorized operations and query tuning.\n' +
      '- Implemented SSO with Azure AD / MSAL across several applications, plus Elasticsearch search and a real-time microservice with Socket.io.\n' +
      '- Built REST and GraphQL APIs with Apollo Server (resolvers and subscriptions), exposed services over gRPC with protobuf and wrote Databricks SQL queries for reporting.\n' +
      '- Developed a Go microservice (goroutines, channels) on AWS Lambda behind API Gateway, with Provisioned Concurrency, IAM roles and CloudWatch monitoring.\n' +
      '- Looked after quality with Jest, TestContainers and SonarQube quality gates in CI/CD (80%+ coverage), with automated versioning through Semantic Release.',
    repoUrl: null,
    liveUrl: null,
    featuredOrder: 2,
    startedAt: '2024-11-01',
    endedAt: '2025-08-01',
    heroMediaId: null,
  },
  {
    slug: 'microfrontend-web-platform',
    name: 'Client web apps (Next.js + Nx)',
    summary:
      'High-performance full-stack applications organized as microfrontends with Nx, with SSR/SSG for SEO, Redis caching and production deployments on AWS.',
    description:
      '- Built full-stack applications with React/Next.js and Node/NestJS; with SSR and SSG we improved SEO and brought load times under 3 seconds.\n' +
      '- Implemented Redis caching and cut response times by 76% (from 30s to 7s).\n' +
      '- Designed the logic and API flows to integrate an AI chatbot, along with an interactive map-based UI with custom visualizations.\n' +
      '- Organized the frontend into microfrontends with Nx, documented the component library in Storybook and added i18next localization (English) for US clients.\n' +
      '- Replaced Redux with Zustand; handled server state with TanStack Query and SWR, built data grids with TanStack Table and validated schemas with Zod / nestjs-zod.\n' +
      '- Was in charge of production releases on Amazon RDS (RDS Proxy) and EC2, kept the Next.js apps running on CloudFront and integrated S3, SQS and Lambda.',
    repoUrl: null,
    liveUrl: null,
    featuredOrder: 3,
    startedAt: '2023-10-01',
    endedAt: '2024-11-01',
    heroMediaId: null,
  },
  {
    slug: 'cms-google-drive-backend',
    name: 'Documents and forms portal',
    summary:
      'A REST API to manage content and forms with built-in Google Drive storage: modular NestJS with RBAC, hierarchically organized documents and dynamic forms that accept both authenticated and anonymous submissions.',
    description:
      '- Designed a modular NestJS application with 10+ modules: authentication, users, content, dynamic forms, roles and Google Drive integration.\n' +
      '- Implemented authentication and authorization with Passport JWT and RBAC, using junction tables for fine-grained many-to-many permissions.\n' +
      '- Put together a hierarchical CMS with unlimited nesting (parent-child relationships) and two-way sync with Google Drive.\n' +
      '- Designed a dynamic forms system with configurable fields, validation rules and multipart file uploads with Multer, for authenticated and anonymous users.\n' +
      '- Integrated the Google Drive API v3 with a service account and file streaming: metadata lives in PostgreSQL and files in Drive (hybrid storage).\n' +
      '- Set up the CI/CD pipelines to Amazon ECS (Fargate Spot) with Docker and per-environment configuration.',
    repoUrl: null,
    liveUrl: null,
    featuredOrder: 4,
    startedAt: '2025-08-01',
    endedAt: '2026-01-01',
    heroMediaId: null,
  },
  {
    slug: 'companion-mobile-app',
    name: 'Portal mobile app',
    summary:
      'A cross-platform app (iOS, Android and web) with hierarchical content navigation, an offline PDF viewer, dynamic forms and an admin panel with RBAC.',
    description:
      '- Designed the cross-platform architecture with a single TypeScript codebase and per-platform builds with EAS (dev, preview and production).\n' +
      '- Implemented file-based routing with expo-router and a Guardian component that protects routes and restores the session automatically.\n' +
      '- Put together a modular state architecture with Zustand (six domain stores), decoupled from the API layer to avoid circular dependencies.\n' +
      '- Implemented authentication with JWT stored in Expo Secure Store and an advanced PDF viewer (react-native-pdf) with offline caching.\n' +
      '- Developed dynamic forms with a multi-step wizard, validation and file uploads, plus an admin panel with user CRUD and role management.',
    repoUrl: null,
    liveUrl: null,
    featuredOrder: 5,
    startedAt: '2025-08-01',
    endedAt: '2026-01-01',
    heroMediaId: null,
  },
  {
    slug: 'healthcare-web-platform',
    name: 'Healthcare web platform',
    summary:
      'Corporate websites and backend integrations for a global healthcare company: React/Next.js sites, Node.js services and Salesforce and Drupal integrations on AWS.',
    description:
      '- Built REST APIs with Node.js/Express on AWS Lambda and API Gateway to serve content and leads to the web apps.\n' +
      '- Developed integrations that sync web form leads and customer data with Salesforce, with validations, retries and error logging.\n' +
      '- Integrated Salesforce and Drupal through a Node.js middleware deployed on Amazon EC2.\n' +
      '- Designed the DynamoDB data models (partition keys, GSIs, indexed pagination and batch operations).\n' +
      '- Optimized landing page performance with Next.js (SSR, lazy loading and code splitting), improving SEO, organic traffic and keyword rankings.\n' +
      '- Built multi-country, multi-language sites with content managed in Drupal and rendered with Next.js, reusing a shared component library across markets.\n' +
      '- Implemented the privacy requirements of a regulated industry: cookie consent, secure handling of form data and accessibility reviews.',
    repoUrl: null,
    liveUrl: null,
    featuredOrder: null,
    startedAt: '2021-06-01',
    endedAt: '2023-10-01',
    heroMediaId: null,
  },
  {
    slug: 'telecom-ui-libraries',
    name: 'Telecom web and UI libraries',
    summary:
      'UI libraries, web components and high-traffic landing pages for a large telecom company.',
    description:
      '- Developed reusable React components for several landing pages with island architecture: SSR for most of the page and hydration only for the interactive sections.\n' +
      '- Put together a shared web components library with Lit (Custom Elements, Shadow DOM), used across landing pages and teams.\n' +
      '- Added SSR to the web components (Lit SSR, Declarative Shadow DOM) so content shows up before hydration, improving FCP, LCP and SEO.\n' +
      '- Optimized component performance: less layout thrashing and fewer repaints, CSS containment, transform/opacity animations and lazy loading for below-the-fold content.\n' +
      '- Built a themable, accessible React UI library, versioned and documented so other teams could adopt it.\n' +
      '- Improved accessibility following WCAG and worked closely with designers on responsive interfaces.',
    repoUrl: null,
    liveUrl: null,
    featuredOrder: null,
    startedAt: '2021-06-01',
    endedAt: '2023-10-01',
    heroMediaId: null,
  },
  {
    slug: 'jcsoftdev-portfolio',
    name: 'jcsoftdev Portfolio',
    summary:
      'This site: an Astro 5 front end, a Hono API and a React 19 admin in one monorepo, with a planet drawn in plain WebGL2.',
    description:
      'Personal portfolio and engineering blog. Astro renders the public site on the server, a Hono RPC API runs on Bun, and the admin is a React 19 app with TanStack Router. Data lives in Postgres through Drizzle ORM, with Valkey as cache. Articles are sanitized before they are shown, and the planet on the home page is plain WebGL2 that respects reduced motion.',
    repoUrl: null,
    liveUrl: 'https://jcsoftdev.com',
    featuredOrder: null,
    startedAt: '2026-05-01',
    endedAt: null,
    heroMediaId: null,
  },
  {
    slug: 'realtime-donation-platform',
    name: 'Real-time donation platform',
    summary: 'A donation platform built end to end and deployed on GCP.',
    description:
      '- Designed the full architecture (React frontend, Node.js backend, MongoDB and WebSockets) and implemented real-time donation tracking with Socket.io.\n' +
      '- Developed location-based features with the Google Maps API: geocoding, distance calculations and interactive maps.\n' +
      '- Optimized MongoDB with efficient document schemas, indexes for the highest-traffic queries and refactoring of complex queries; also implemented structured logging and error-handling middleware.\n' +
      '- Designed REST APIs with Express (routing, validation, authentication and consistent response formats).\n' +
      '- Deployed the services in containers on GCP Cloud Run, with separate environments and autoscaling; used Cloud Build for CI/CD and Cloud Storage for assets.',
    repoUrl: null,
    liveUrl: null,
    featuredOrder: null,
    startedAt: '2017-03-01',
    endedAt: '2020-09-01',
    heroMediaId: null,
  },
  {
    slug: 'pharmacy-pos-inventory',
    name: 'Sales and inventory system for pharmacies',
    summary:
      'A point-of-sale (POS) and inventory system for pharmacies, with reporting and authentication.',
    description:
      '- Designed normalized MySQL schemas with foreign keys and indexing strategies, and implemented the Service and Repository patterns in Laravel.\n' +
      '- Optimized MySQL with composite and covering indexes, eager loading to get rid of N+1 queries and more efficient JOINs.\n' +
      '- Implemented JWT authentication and built the financial reporting modules: daily sales, revenue breakdowns and inventory valuation.',
    repoUrl: null,
    liveUrl: null,
    featuredOrder: null,
    startedAt: '2017-03-01',
    endedAt: '2020-09-01',
    heroMediaId: null,
  },
  {
    slug: 'gas-delivery-tracking',
    name: 'Gas delivery tracking',
    summary:
      'Gas delivery tracking with QR codes and real-time geolocation for a fuel distributor.',
    description:
      '- Designed the delivery tracking flow with a unique QR code per order and implemented scanning and validation in Vue 2.\n' +
      '- Built secure, high-performance REST APIs in Laravel, with authentication, role-based middleware, throttling and optimized queries.\n' +
      '- Integrated geolocation tracking (GPS coordinates stored in MySQL with timestamps) and optimized Vue 2 rendering for unstable networks.\n' +
      '- Built monitoring dashboards for supervisors that combine QR validation results with geolocation history.',
    repoUrl: null,
    liveUrl: null,
    featuredOrder: null,
    startedAt: '2017-03-01',
    endedAt: '2020-09-01',
    heroMediaId: null,
  },
];
