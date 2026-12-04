---
name: component-architecture
description: Load when adding or refactoring React Router route modules, React components, feature folders, or components whose responsibilities or size are growing.
---

# Component Architecture

Keep route modules focused on route concerns and compose UI from the existing domain folders. Use [Vercel composition patterns](../vercel-composition-patterns/SKILL.md) and [React best practices](../frontend-react-best-practices/SKILL.md) for general composition and rendering patterns; this skill adds MyStudies-specific boundaries.

## Repository layout

- Route configuration lives in `client/app/routes.ts`; route modules live under `client/app/routes/`.
- Shared and domain UI lives in `client/app/components/`, with existing folders such as `courses/`, `library/`, `practice/`, `feed/`, and `connections/`.
- Shared hooks currently live in `client/app/hooks/`. Small general utilities live in `client/app/utils/`; server-only data helpers use `client/app/lib/*.server.ts`.
- There is no `client/app/features/` convention today. Keep new work consistent with the existing domain folders; introduce a new feature directory only when it creates a clear boundary, not just to move files.

## Keep responsibilities clear

- Let route modules own route exports (`loader`, `action`, `meta`, `headers`, route error UI) and the thin composition of the page.
- Move reusable presentation into `client/app/components/<domain>/`; move reusable stateful behavior into a custom hook; move pure transformations into `client/app/utils/`.
- Put server-only database or secret-dependent helpers in `.server.ts` modules. Keep client-rendered components free of database access and secret-bearing configuration.
- Keep a query near its owning route or feature. Extract a module when the query is reused or its complexity obscures the loader/action.
- Prefer a few components with clear props over a large route component that mixes data mapping, interactive state, validation, and deeply nested markup.

## Size and split signals

Treat these as review prompts, not hard limits:

- Aim for components around 150 lines or fewer and functions around 50 lines or fewer.
- When a component already exceeds that size and you need to change it, propose a responsibility-based split before expanding it. Do not perform a broad refactor unless the task calls for it.
- Consider splitting when a component has three or more independent `useState` values, fetches route data in `useEffect`, nests conditional JSX several levels deep, or combines distinct workflows.
- Split by responsibility (route/container, presentational UI, hooks, utilities, and types), not by arbitrary line ranges.
- Do not split small components or create one-use abstractions that make the data flow harder to follow.

## Example boundary

```text
client/app/routes/practice/practice.$paperId.tsx  # route exports and page composition
client/app/components/practice/                   # quiz-specific UI
client/app/lib/practice-papers.server.ts          # server-only persistence
client/app/utils/paperId.ts                       # pure parsing/formatting
```

## Checklist before finishing

- Does the route module primarily coordinate route data and page composition?
- Are UI, stateful behavior, pure logic, and server-only access in appropriate existing folders?
- If a touched component is large or has a split signal, did you tell the user what split is advisable before broadening scope?
- Did the change avoid unrelated moves or a new folder convention without a concrete reason?
