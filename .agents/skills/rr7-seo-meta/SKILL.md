---
name: rr7-seo-meta
description: Load when adding or changing React Router route metadata, canonical URLs, Open Graph tags, structured data, sitemap/robots routes, or pre-rendering.
---

# React Router SEO and Metadata

The root document in `client/app/root.tsx` renders React Router's `<Meta />` and `<Links />`; route metadata belongs in the route module. Use the installed `frontend-react-router-best-practices` skill for its general metadata guidance, then verify APIs against the installed React Router version.

## Route metadata

- Export route `meta` and `links` where needed; keep page-specific title and description close to the route.
- React Router 7.14 metadata receives `loaderData`, not the older `data` property. Read the versioned [meta docs](https://reactrouter.com/7.14.0/how-to/meta) before editing a `meta` function; do not copy older community examples blindly.
- Generate canonical URLs from the configured public origin and the intended canonical path. Do not trust an arbitrary request `Host` header to construct canonical links.
- Add Open Graph and Twitter metadata only when it accurately describes the page and its shareable URL.
- Add structured data only when the page content genuinely matches the chosen schema. Keep JSON-LD serializable and ensure its values are escaped/encoded safely.
- Put static asset links (icons, stylesheets, preconnects) in `links`; use the metadata export for page metadata and canonical link descriptors as supported by the installed version.

## Crawlability and rendering

- Provide sitemap and robots responses as explicit routes when the public content needs them. Include only public, canonical URLs; exclude private, authenticated, and user-specific pages.
- Keep route metadata dependencies critical: if title, description, or structured data depends on loader data, await that data rather than streaming it as non-critical content.
- Pre-render only stable, public URLs that can be enumerated at build time. This app currently enables SSR in `client/react-router.config.ts`; verify rendering and deployment behavior before changing it.
- Keep authenticated routes out of public metadata feeds and static output. Do not expose private titles or user state in a canonical URL, sitemap, or structured data.

## Checklist before finishing

- Does the route have a useful unique title and description where appropriate?
- Are canonical, Open Graph, and structured-data URLs stable, public, and derived from trusted configuration?
- Does metadata use the current route's `loaderData` type and avoid depending on deferred values?
- Do sitemap/robots or pre-render changes exclude private routes and match the actual SSR configuration?
- Did you verify metadata descriptor APIs against React Router 7.14 docs?
