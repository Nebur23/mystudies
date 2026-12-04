---
name: rr7-security
description: Load when changing React Router loaders, actions, middleware, redirects, cookies, security headers, or code that handles private data or user input.
---

# React Router Security

Pair this with the installed [OWASP security skill](../owasp-security-check/SKILL.md). React Router Framework Mode runs loaders/actions on the server, but loader results are serialized and made available to the route UI. Treat every value returned from a loader as client-visible.

## Route data and server boundaries

- Return only the fields needed by the UI. Select an explicit DTO from database results; never return secrets, password hashes, access tokens, private provider data, or full records just because they are convenient.
- Keep database access, server SDKs, and secrets in server-only modules (`*.server.ts`) and call them from server `loader`/`action` code. Do not import secrets into client modules.
- Validate all values crossing a trust boundary: params, URL search parameters, form data, JSON bodies, and upload metadata. Use the project's Zod schemas where appropriate.
- Enforce authentication and authorization on the server in every relevant loader/action. A hidden button or client-side route guard is not authorization.
- Separate identity verification from permissions: check role, ownership, or tenant scope for each requested resource after authenticating the user.

## Redirects, cookies, and mutations

- Validate redirect targets before redirecting. Allow same-origin relative paths or a small explicit allowlist; reject protocol-relative and external destinations unless the flow explicitly requires them.
- For cookie-based authentication, verify the auth library's cookie attributes (`HttpOnly`, `Secure` in production, and an intentional `SameSite` policy) rather than hand-rolling session cookies.
- Preserve the framework/auth provider's CSRF and origin protections for cookie-authenticated mutations. Do not disable checks as a workaround.
- Rate-limit sensitive authentication and mutation endpoints using the existing auth/provider or server infrastructure; first inspect what is already configured.

## Response and content protections

- Set CSP, HSTS, and other security headers at the server/deployment response boundary. This repository currently has no `client/app/entry.server.tsx`; inspect the active deployment/runtime path before choosing where to configure them.
- Sanitize untrusted HTML before using `dangerouslySetInnerHTML`; prefer rendering text or structured React elements.
- Return friendly production errors without stack traces or private identifiers. Log diagnostic detail only on the server through the project's logging path.
- Do not weaken cache policy for authenticated responses; consult [rr7-http-caching](../rr7-http-caching/SKILL.md).

## Checklist before finishing

- Did you inspect exactly what each loader returns to the browser?
- Are both authentication and resource-specific authorization enforced server-side?
- Are all user-controlled inputs validated and redirect destinations constrained?
- Are cookie, CSRF/origin, rate-limit, and response-header behaviors compatible with the existing auth/deployment setup?
- Can any error, log, HTML, or cache response expose secrets or user-specific data?
