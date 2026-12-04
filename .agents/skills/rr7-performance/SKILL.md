---
name: rr7-performance
description: Load when optimizing React Router route loading, page navigation, images/fonts, bundle delivery, Core Web Vitals, or cache behavior.
---

# React Router Performance

Use the installed [React Router best-practices](../frontend-react-router-best-practices/SKILL.md), [React best-practices](../frontend-react-best-practices/SKILL.md), and [async best-practices](../frontend-async-best-practices/SKILL.md) for their detailed loader, streaming, prefetch, and bundle rules. This skill records the app-specific performance constraints.

## Prioritize user-visible work

- Preserve route-level code splitting; React Router Framework Mode route modules are automatically code-split. Avoid pulling heavy browser-only libraries into the root route or shared entry path.
- Use route prefetching for likely navigation intent, not every link. Follow the installed React Router skill and current version docs for supported `Link` options.
- Give images intrinsic dimensions to reduce layout shift. Lazy-load below-the-fold media, but do not lazy-load the likely LCP/hero image.
- Keep fonts deliberate: `client/app/root.tsx` currently preconnects to Google Fonts and loads Inter; the package also includes `@fontsource-variable/inter`. Avoid adding competing font sources without checking the existing setup and performance impact.
- Measure Core Web Vitals and bundle cost before broad optimization. Prefer a specific route/asset bottleneck over speculative memoization or new dependencies.

## Data and cache layers

- Await only loader data needed for authorization, metadata, or the initial above-the-fold UI; stream genuinely non-critical work with an isolated fallback and error state. Use the installed async/React Router skills for the exact streaming pattern.
- Run independent loader queries in parallel, but keep dependent operations ordered and failures explicit.
- Treat HTTP headers, browser cache, CDN cache, and Workbox runtime caching as separate layers. Before changing caching, load [rr7-http-caching](../rr7-http-caching/SKILL.md) and inspect `client/vite.config.ts`.
- The current Workbox rules include authenticated library PDF caching and general API `NetworkOnly`; verify route matcher ordering, authorization, logout behavior, and response headers before changing them.

## Checklist before finishing

- Did you identify a measured bottleneck or concrete user-visible regression?
- Are route chunks, heavy browser-only code, fonts, and images delivered intentionally?
- Are critical route data and metadata available when needed, with independent queries parallelized?
- Did you review every affected cache layer and preserve authenticated-data isolation?
- Were Core Web Vitals or bundle claims verified rather than assumed?
