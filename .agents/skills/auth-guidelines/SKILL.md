---
name: auth-guidelines
description: Load before implementing or changing sign-in, sessions, authorization, roles, ownership checks, account security, or Better Auth configuration.
---

# Authentication and Authorization Guidelines

Keep authentication (who the user is) separate from authorization (what that user may do). These guidelines are intentionally not prescriptive: confirm the feature's access model before choosing one.

## Ask before choosing the access model

Before implementing an auth-related feature, ask the user which checks it needs, such as:

- a signed-in session only;
- a role or RBAC permission;
- ownership of a specific resource;
- organization/tenant membership; or
- a public route with optional sign-in.

Explain the trade-offs briefly and suggest relevant Better Auth capabilities only when useful. Options may include email verification, two-factor authentication, rate limiting, or organizations; do not add a plugin or policy without the user's direction.

## Reuse the configured auth system

- Read the installed `better-auth-best-practices` and `better-auth-security-best-practices` skills before writing custom auth code. Load the email/password, two-factor, or organization skill when that feature is in scope.
- Check the Better Auth MCP server configured in `client/.vscode/mcp.json` and use its documentation tools when available. Verify docs against the installed Better Auth version.
- Inspect the existing integration at `client/app/lib/auth-client.ts` and the API/service boundary before assuming where sessions are created or verified. The visible client wrapper is not proof of the complete server configuration.
- Do not duplicate Better Auth session, cookie, CSRF, or plugin behavior with custom code unless the existing integration cannot meet the confirmed requirement.

## Enforce access on the server

- Enforce the agreed policy in each relevant loader/action or the established server middleware; UI checks are only presentation.
- Validate resource ownership and tenant boundaries using server-verified identifiers, not client-submitted role claims.
- Return only the minimal session/user fields needed by the page. Treat loader data as serialized client-visible data.
- For public routes, decide explicitly whether signed-in state affects the response and set caching accordingly.

## Checklist before finishing

- Did you confirm whether the feature needs a session, role, ownership, tenant, or public-access check?
- Did you inspect the installed Better Auth skill and MCP docs before adding custom auth behavior?
- Is authorization enforced server-side for every protected read and mutation?
- Are optional Better Auth plugins suggested rather than silently imposed?
- Are session fields, redirects, cookies, and caching safe for the actual route?
