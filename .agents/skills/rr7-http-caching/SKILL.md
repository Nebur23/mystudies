---
name: rr7-http-caching
description: Load when editing React Router route headers, loader/action cache policies, Cache-Control, or Workbox/PWA runtime caching.
---

# React Router v7 HTTP caching (SSR / Framework Mode)

Apply these rules whenever creating or editing route modules, loaders, actions, or PWA/Workbox caching configuration. Inspect each route's loader and action, including authentication, cookies, user-specific fields, and mutation behavior, before choosing a cache policy. If the route's audience or data sensitivity is uncertain, do not make it public-cacheable.

## Official documentation

- [MDN: Cache-Control](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Cache-Control)
- [React Router v7: HTTP Headers](https://reactrouter.com/how-to/headers)
- [React Router v7: Route Module `headers`](https://reactrouter.com/start/framework/route-module#headers)
- [React Router v7: Network Concurrency and Revalidation](https://reactrouter.com/explanation/concurrency)

## Route response headers

- Every route that sets `Cache-Control` must export a route-module `headers` function. Headers returned by `data(value, { headers })` in a loader or action are not automatically included in the final HTTP response; explicitly return them from `headers`.
- For a policy supplied by a loader, use the route's generated `Route.HeadersArgs` type and forward the header:

  ```ts
  export function headers({ loaderHeaders }: Route.HeadersArgs) {
    return {
      "Cache-Control": loaderHeaders.get("Cache-Control") ?? "",
    };
  }
  ```

- When the policy is static, `headers()` may return the `Cache-Control` object directly.
- If an action can set `Cache-Control`, account for `actionHeaders` too (for example, prefer its `Cache-Control` when present). Do not accidentally drop an action's `no-store` policy by forwarding only loader headers.
- Nested child routes override parent route headers by default. Keep cache policy on leaf routes where practical. If a parent layout sets headers that must be retained, explicitly merge `parentHeaders` in the child `headers` function. Ensure the final `Cache-Control` policy is intentional; never let a child replace a restrictive policy with a less restrictive one.

## Route classification and policy matrix

Choose a policy based on the actual data returned and request behavior, not only the URL. Set the response header in the route's loader/action response and expose it via `headers()`.

| Route/data classification | Cache-Control policy |
| --- | --- |
| Authentication, payment, webhook, and API routes/mutations (including `/login`, `/signup`, `/api/*`, and `/billing`) | `no-store` |
| User-specific or frequently mutated pages (dashboard, bookmarks, download history, profile) | `private, max-age=30` or `private, no-cache`; favor `no-cache` when every visit must revalidate |
| Authenticated catalog/detail content (for example, study-material listings and resource details) | `private, max-age=300, stale-while-revalidate=3600` only when the response is not personalized; use `private, no-cache` or `no-store` when it contains user-specific flags or frequently mutated state |
| Truly public pages (landing, about, pricing) that neither inspect session/cookies nor vary by visitor | `public, max-age=300, stale-while-revalidate=86400` |
| Hashed, versioned static assets (JS/CSS chunks, fonts, versioned media) | `public, max-age=31536000, immutable` |

Security requirements:

- If a loader calls `requireAuth(request)` or returns any user-specific state (such as `isBookmarked`, `hasDownloaded`, or `user`), never use `public`. Use `private` or `no-store` so shared caches cannot expose one user's data to another.
- Public pages that inspect authentication state, redirect signed-in users, or render user-specific UI must use `private, no-cache` or `no-store`, not a public `max-age`.
- Never cache sensitive auth/payment flows or mutation responses. For unclear or sensitive API behavior, use `no-store`.
- Do not add a cache policy to a response until the loader/action and all user-specific data it can return have been checked.

## Mutations and revalidation

- Perform mutations through React Router `<Form>`, `useFetcher`, or `useSubmit` targeting a route `action`, so React Router can revalidate affected loaders after the action completes.
- If a mutation is performed through an external `fetch()`, call `useRevalidator().revalidate()` after it succeeds when route loader data must refresh.
- React Router loader revalidation is not the same as purging the browser HTTP cache, a CDN, or a service-worker cache. Use appropriate response policies for each cache layer; never assume a mutation automatically invalidates every cached HTTP response.
- Avoid overriding `shouldRevalidate` in a way that prevents fresh user-specific data from appearing after a mutation.

## PWA / Workbox safety

- Never configure `CacheFirst` runtime caching for React Router Single Fetch `*.data` endpoints, authentication routes, or general `/api/*` responses.
- Keep `*.data`, authenticated page responses, auth routes, and API responses on `NetworkOnly`; do not allow an offline/stale fallback to expose or revive user-specific state.
- Narrow exception: an immutable document-content endpoint (such as a PDF proxy keyed by immutable file ID) may use a bounded, explicit service-worker cache when offline document access is an intentional feature. Keep the response `private`, vary the cache by the authenticated session (for example, `Vary: Cookie`), and ensure no shared CDN can cache it. Do not apply this exception to document metadata, bookmarks, downloads, entitlements, or other user-specific API responses. Revisit the policy before adding per-user/premium access rules, and verify logout/account-switch behavior.
- Review runtime route matchers for overlap and ordering: a broad page or API matcher must not cache a sensitive route before its restrictive rule can apply.
- Only use cache-first behavior for immutable, content-addressed assets or other data proven to be public and versioned. Workbox caching is a separate layer from HTTP `Cache-Control`.

## Loader performance

- In loaders, run independent database queries concurrently with `Promise.all()` (for example, bookmark status, download status, and related items) to reduce cold-cache latency.
- Do not parallelize dependent queries; await prerequisites first, and keep each query's error behavior explicit.

## Checklist before finishing

- Re-check loader and action data for session-specific fields and mutation behavior.
- Confirm each cache policy is exposed in the final route response and preserves restrictive parent/action headers where required.
- Check browser, shared/CDN, and Workbox policies separately, including logout/account-switch behavior for any intentional offline content.
- Confirm any `shouldRevalidate` change still refreshes data affected by mutations.
