---
name: react-hooks-and-state
description: Load when adding React state, custom hooks, effects, reducers, or URL-backed filters, tabs, search, and pagination in the client app.
---

# React Hooks and State

Use [frontend React best practices](../frontend-react-best-practices/SKILL.md) for general effect, rendering, and rerender rules. This skill captures state ownership patterns specific to this React Router app.

## Choose the state source

- Put shareable, bookmarkable, navigable state (filters, search, sorting, tabs, and pagination) in URL search parameters. Read route data from the request URL in the loader and update the URL with React Router's `useSearchParams` when the UI changes it.
- Keep ephemeral interaction state local: open dialogs, an unsaved input draft, hover state, or an animation toggle.
- Do not mirror loader data or URL state into component state unless the user is actively editing a draft. If a draft is necessary, define when it is committed or reset.
- Derive display values and filtered collections during render. Do not copy props or loader data into state and synchronize it with an effect.
- Use `useReducer` when several values represent one coordinated state transition (for example, a quiz's active question, answers, and result state); use separate state for independent concerns.

## Extract hooks deliberately

- Extract a custom hook when behavior is stateful, has a meaningful name, and is reused or makes a component's responsibilities clearer.
- Keep app-wide reusable hooks in `client/app/hooks/`; keep a feature-specific hook beside its domain UI when that makes ownership clearer.
- A hook should own one coherent behavior and expose a small typed interface. Avoid wrapper hooks that only rename a built-in hook or hide important state transitions.
- Use effects to synchronize with external systems (browser APIs, subscriptions, timers), not to fetch route data or derive React state. For route data, use the route loader/action patterns.

## Existing examples to follow

- `client/app/routes/courses/courses.tsx` and `client/app/routes/profile/discover.tsx` use search parameters for URL-backed filters.
- `client/app/hooks/` contains the current shared-hook convention.
- `client/app/routes/practice/practice.$paperId.tsx` has coordinated quiz state; consider a reducer if changing that state model substantially.

## Checklist before finishing

- Is each value owned by the URL, loader data, local component state, or a reducer for a clear reason?
- Can derived values be calculated instead of synchronized with `useEffect`?
- Are effects limited to external synchronization, and is route data loaded through React Router?
- Does any new hook encapsulate coherent reusable behavior with an explicit type?
- Do URL-backed controls preserve unrelated search parameters and behave correctly with back/forward navigation?
