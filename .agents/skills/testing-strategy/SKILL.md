---
name: testing-strategy
description: Load when adding or changing tests for React Router routes, client components, loaders/actions, or critical browser workflows.
---

# Testing Strategy

Follow the installed [frontend testing best-practices](../frontend-testing-best-practices/SKILL.md) for behavior-focused tests and minimal mocking. This app currently has no client Vitest, Testing Library, or Playwright setup in `client/package.json`; do not assume those packages or scripts exist.

## Match the test to the behavior

- Prefer end-to-end browser tests for critical user journeys (authentication, enrollment, uploads, downloads, quiz submission) once a Playwright setup exists.
- Use `createRoutesStub` from the installed `react-router` package with React Testing Library for route components that need router context, once the client test runner and Testing Library are configured. It is not a substitute for testing the full route config or server behavior.
- Test loaders/actions at an appropriate integration boundary when their validation, authorization, or response behavior is important. Keep mocks narrow; avoid tests that merely restate implementation details.
- Unit-test pure utilities and schemas independently. Test user-visible outcomes for interactive components rather than internal state or hook call counts.
- Before adding test dependencies, inspect the current package scripts and repository/API test conventions; introduce a client test stack only when the task requires it.
- The API has controller/service `*.spec.ts` files; use its established test runner for API changes rather than assuming it is the client test setup.

## Framework-specific checks

- Use generated route types and realistic loader/action data in route tests. Avoid manually duplicating a route's inferred types.
- Exercise pending, validation-error, authorization, not-found, and successful mutation states where they affect the user journey.
- Verify that actions called by forms/fetchers produce the intended loader revalidation and navigation behavior.
- Keep browser tests resilient by selecting controls through accessible roles and labels.

## Checklist before finishing

- Did you choose the smallest test layer that verifies the requirement, and test observable behavior?
- Did you check which runner and libraries are actually installed before writing test imports or scripts?
- Are route stubs limited to route-component context, with critical full flows covered at browser level when configured?
- Do tests cover meaningful success and failure states without excessive mocks?
- Did you run the relevant existing test command, or report clearly that no matching client test setup exists?
