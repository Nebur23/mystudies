---
name: typescript-conventions
description: Load when changing TypeScript route modules, data contracts, validation schemas, shared types, or type-check configuration.
---

# TypeScript Conventions

The client TypeScript configuration is strict and includes React Router's generated `.react-router/types`. Keep route contracts inferred from their implementation and validate runtime data at trust boundaries.

## Route and application types

- Import route types from the generated sibling module, for example `import type { Route } from "./+types/courses"`. Type loader/action arguments with `Route.LoaderArgs` and `Route.ActionArgs`; use generated component props or `useLoaderData<typeof loader>` consistently with the surrounding route.
- Never edit generated `.react-router/types` files. Run the existing `typecheck` script so React Router type generation runs before TypeScript (`bun run typecheck` in `client/`).
- Preserve `strict: true`; do not add `any`, non-null assertions, or casts to silence uncertainty. Narrow unknown values with guards or schema validation.
- Derive schema-backed input types with `z.infer<typeof schema>` instead of maintaining a second handwritten shape.
- Treat TypeScript types as compile-time contracts only. Parse and validate URL params, search parameters, form values, JSON bodies, and other runtime input before using them.
- Return explicit, minimal data shapes from loaders/actions; avoid leaking database records or relying on implicit serialization details.
- Use `import type` for type-only imports, consistent with `verbatimModuleSyntax`.

## Checklist before finishing

- Are route exports typed with the generated route-specific types?
- Are runtime inputs validated and inferred types reused from their schemas?
- Did the change avoid `any`, unsafe casts, and edits to generated output?
- Does the existing typecheck command pass after route type generation?
