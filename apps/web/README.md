# @jcsoftdev/web

Public-facing site and blog built with Astro 5, React 19 islands, and Tailwind v4.

## Development

```bash
# From repo root
pnpm --filter @jcsoftdev/web dev

# Or directly
cd apps/web && pnpm dev
```

Site starts on `http://localhost:4321`.

## Architecture

- **Output mode**: SSR (`output: 'server'`) with Node adapter (standalone)
- **Islands**: one React island, the hero planet; everything else is server-rendered HTML with small vanilla scripts
- **Transitions**: Astro View Transitions via `<ClientRouter />`
- **Speculation Rules**: Prerendering for all non-admin routes
- **Styling**: Tailwind v4 via `@tailwindcss/vite` plugin
- **Motion**: CSS only. The figure traces draw with `animation-timeline: view()` and stay drawn where it is unsupported or motion is reduced

## Pages

| Path | Mode | Description |
|---|---|---|
| `/` | SSR | Home / landing page with hero island |
| `/blog` | SSR | Public blog list |
| `/blog/[slug]` | SSR | Individual blog post (MDX rendered) |

## Islands (React components with hydration)

| Island | Directive | Description |
|---|---|---|
| `HeroIsland.tsx` | `client:media` | Decides whether the device gets the planet (`webgl-gate`) and mounts it once the page has loaded and is idle |
| `HeroMesh.tsx` | lazy import | The living circuit planet in raw WebGL2 (planet, inhabitants and satellite), in its own chunk |
| `PlanetStory.tsx` | with `HeroMesh.tsx` | Tells the planet's story and lets the visitor send a signal or pause it |

The hero copy is static HTML in `Hero.astro`. Devices that skip the planet keep the drawn traces of `HeroTraces.astro`.

## Design

- **Tokens** live in `src/styles/global.css`. `--color-accent` (electric blue) is the same in both themes because the hero and the footer stay on the dark board ground; use `--color-link` and `--color-trace` on the page ground. `.on-board` remaps the text tokens for the dark ground.
- **Type** is Schibsted Grotesk (variable, latin subset, OFL), the only preloaded font. Geist Mono loads only where code appears.
- **Figures** in `src/components/figures/` draw how each lead project works. Their numbers must exist in the project record; `case-studies.test.ts` checks the copy.
- **Apps** on the home page live in `src/lib/apps.ts`. To add one, add an entry there and its screenshot (16:10) at 640 and 1120 px wide in `public/apps/`; `apps.test.ts` fails if either is missing.
- **Case study copy** lives in `src/lib/case-studies.ts`, keyed by project slug. A project without copy there appears in the index.

## Testing

```bash
pnpm --filter @jcsoftdev/web test
```

## Build

```bash
pnpm --filter @jcsoftdev/web build
# Output: apps/web/dist/ (Node standalone server)
```

## Docker

Build from repo root:

```bash
docker build -f apps/web/Dockerfile -t jcsoftdev-web .
docker run -p 4321:4321 -e PUBLIC_API_URL=http://localhost:3000 jcsoftdev-web
```

## Environment Variables

| Variable | Description |
|---|---|
| `PUBLIC_API_URL` | URL of the API server (exposed to browser) |
| `PORT` | HTTP port (default: 4321) |
| `HOST` | Bind address (default: 0.0.0.0) |
