# Repository Agent Instructions

This repository is a React Router v7 Framework Mode SSR app in `client/`, with TypeScript, Better Auth, Drizzle, and shadcn/ui. Before beginning a task, scan the table below and load every matching skill; after finishing, run each loaded skill's checklist. Use only the skills relevant to the task.

## Non-negotiables

- Keep route modules thin: route data and actions belong in route exports; keep reusable UI and domain logic in appropriate modules.
- Keep secrets and server-only data access out of client code. Use server-only modules for secrets and database helpers.
- Enforce authorization in loaders/actions or established server middleware, never only in the UI.
- Await critical data; defer genuinely non-critical work behind a section-specific fallback and error state.
- Split large or mixed-responsibility components. When changing a component that is already large, propose a responsibility-based split before expanding it.

## Skill routing

| When doing X | Load skill(s) |
| --- | --- |
| Any React Router Framework Mode route/config/data task; verify version-sensitive APIs | [react-router](.agents/skills/react-router/SKILL.md) and [frontend-react-router-best-practices](.agents/skills/frontend-react-router-best-practices/SKILL.md). `skills-lock.json` also names `react-router-framework-mode`, but its `SKILL.md` is not present; use the installed skills above until it is restored. |
| HTTP `Cache-Control`, route `headers`, loader/action caching, PWA, or Workbox | [rr7-http-caching](.agents/skills/rr7-http-caching/SKILL.md) |
| Loader/action streaming, `<Suspense>`, `<Await>`, or parallel async work | [frontend-async-best-practices](.agents/skills/frontend-async-best-practices/SKILL.md) and [frontend-react-router-best-practices](.agents/skills/frontend-react-router-best-practices/SKILL.md); use [rr7-performance](.agents/skills/rr7-performance/SKILL.md) for page-level performance |
| Route actions, `<Form>`, `useFetcher`, validation, or revalidation | [frontend-react-router-best-practices](.agents/skills/frontend-react-router-best-practices/SKILL.md) and [frontend-async-best-practices](.agents/skills/frontend-async-best-practices/SKILL.md) |
| Route/component boundaries, large components, or feature colocation | [component-architecture](.agents/skills/component-architecture/SKILL.md), [frontend-react-best-practices](.agents/skills/frontend-react-best-practices/SKILL.md), and [vercel-composition-patterns](.agents/skills/vercel-composition-patterns/SKILL.md) |
| React state, hooks, effects, reducers, URL-backed search/filter state | [react-hooks-and-state](.agents/skills/react-hooks-and-state/SKILL.md), [frontend-react-best-practices](.agents/skills/frontend-react-best-practices/SKILL.md), and [vercel-react-best-practices](.agents/skills/vercel-react-best-practices/SKILL.md) |
| Authentication, sessions, authorization, roles, ownership, or Better Auth | Ask the user which access model is needed, then load [auth-guidelines](.agents/skills/auth-guidelines/SKILL.md), [better-auth-best-practices](.agents/skills/better-auth-best-practices/SKILL.md), and [better-auth-security-best-practices](.agents/skills/better-auth-security-best-practices/SKILL.md). Check the Better Auth MCP. For account creation load [create-auth](.agents/skills/create-auth/SKILL.md); for email/password load [email-and-password-best-practices](.agents/skills/email-and-password-best-practices/SKILL.md); for 2FA load [two-factor-authentication-best-practices](.agents/skills/two-factor-authentication-best-practices/SKILL.md); for organizations load [organization-best-practices](.agents/skills/organization-best-practices/SKILL.md). |
| Security review, private data, redirects, CSRF, secrets, or security headers | [rr7-security](.agents/skills/rr7-security/SKILL.md) and [owasp-security-check](.agents/skills/owasp-security-check/SKILL.md); include the relevant Better Auth security skill when auth is involved |
| Route errors, root/route boundaries, or expected 403/404 behavior | [frontend-react-router-best-practices](.agents/skills/frontend-react-router-best-practices/SKILL.md) and [frontend-react-best-practices](.agents/skills/frontend-react-best-practices/SKILL.md) |
| Titles, canonical links, Open Graph, JSON-LD, sitemap/robots, or pre-rendering | [rr7-seo-meta](.agents/skills/rr7-seo-meta/SKILL.md) and [frontend-react-router-best-practices](.agents/skills/frontend-react-router-best-practices/SKILL.md) |
| Route splitting, navigation prefetch, image/font delivery, bundle performance, or Core Web Vitals | [rr7-performance](.agents/skills/rr7-performance/SKILL.md), [frontend-react-best-practices](.agents/skills/frontend-react-best-practices/SKILL.md), [vercel-react-best-practices](.agents/skills/vercel-react-best-practices/SKILL.md), and [frontend-react-router-best-practices](.agents/skills/frontend-react-router-best-practices/SKILL.md). For Vercel metric-backed cost/performance work, also load [vercel-optimize](.agents/skills/vercel-optimize/SKILL.md). |
| Building or reviewing accessible UI | [frontend-accessibility-best-practices](.agents/skills/frontend-accessibility-best-practices/SKILL.md); use the shadcn MCP for shadcn-provided primitives |
| Client, route, integration, or browser tests | [testing-strategy](.agents/skills/testing-strategy/SKILL.md) and [frontend-testing-best-practices](.agents/skills/frontend-testing-best-practices/SKILL.md) |
| TypeScript route types, contracts, or runtime validation | [typescript-conventions](.agents/skills/typescript-conventions/SKILL.md) and [frontend-react-router-best-practices](.agents/skills/frontend-react-router-best-practices/SKILL.md) |
| Adding, composing, styling, or searching shadcn components | Load [shadcn](.agents/skills/shadcn/SKILL.md) and use the configured shadcn MCP before hand-writing a component; also load [frontend-tailwind-best-practices](.agents/skills/frontend-tailwind-best-practices/SKILL.md) for Tailwind changes. |
| New UI visual direction or design review | [frontend-design](.agents/skills/frontend-design/SKILL.md); for a Web Interface Guidelines audit also load [web-design-guidelines](.agents/skills/web-design-guidelines/SKILL.md) |
| JavaScript data structures, loops, or general JS optimization | [frontend-js-best-practices](.agents/skills/frontend-js-best-practices/SKILL.md) |
| Localization, locale routing, or translated route content | [frontend-internationalization-best-practices](.agents/skills/frontend-internationalization-best-practices/SKILL.md) |
| Adding React page/route transitions | [vercel-react-view-transitions](.agents/skills/vercel-react-view-transitions/SKILL.md); verify APIs against the installed React version |
| Radix-to-Base UI migration | [migrate-radix-to-base](.agents/skills/migrate-radix-to-base/SKILL.md) |
| Vercel deployment or token-based Vercel CLI tasks | [deploy-to-vercel](.agents/skills/deploy-to-vercel/SKILL.md); use [vercel-cli-with-tokens](.agents/skills/vercel-cli-with-tokens/SKILL.md) when authenticating with a token |
| React Native/Expo work, if introduced | [vercel-react-native-skills](.agents/skills/vercel-react-native-skills/SKILL.md) |
| Rails work, if introduced | [ruby-on-rails-best-practices](.agents/skills/ruby-on-rails-best-practices/SKILL.md) |
| Writing or reviewing prose/docs | [writing-guidelines](.agents/skills/writing-guidelines/SKILL.md) |
| Creating or updating agent skills | [skill-writing-best-practices](.agents/skills/skill-writing-best-practices/SKILL.md) |

## Configured MCP servers

`client/.vscode/mcp.json` configures the shadcn MCP (`npx shadcn@latest mcp`) and Better Auth MCP (`https://mcp.better-auth.com/mcp`). Use them for matching UI/auth work; do not duplicate their documentation in project skills. No browser/Chrome DevTools MCP is configured there.

## Framework and project facts

- The client uses React Router `7.14.0`, Framework Mode, SSR, and manual route configuration in `client/app/routes.ts`.
- The npm package does not include `node_modules/react-router/docs`. When local docs are absent, use documentation versioned to the installed package and check installed declarations/generated `Route.*` types. Do not guess APIs or copy examples for a different version.
- `skills-lock.json` lists `react-router-framework-mode`, but this checkout has no corresponding skill file. The separately installed `react-router` skill is available and is the current framework-mode reference.
- The client currently has no `entry.server.tsx`, `app/features/` directory, or configured Vitest/Testing Library/Playwright test stack. Check before relying on any of them.
- Existing UI domains are under `client/app/components/<domain>/`; shared hooks are under `client/app/hooks/`; server-only helpers include `client/app/lib/*.server.ts`.

## Maintenance

When a convention changes or a new recurring pattern appears, propose an update to the relevant skill and this routing table. Keep guidance concise and avoid duplicating installed community skill or MCP documentation.
