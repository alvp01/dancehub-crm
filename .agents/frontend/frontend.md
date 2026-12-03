# Frontend development guidelines

Follow these guidelines for frontend changes alongside [AGENTS.md](../../AGENTS.md).

## Approved baseline

The shared frontend stack is React, TypeScript, Vite, Axios, TanStack Query,
and Zustand. The current application uses an Axios service and TanStack Query,
and retries a request after refreshing an expired session. Some errors are
shown inline.

The practices below are development targets, not a claim that the existing
frontend fully implements them. In particular, its current structure is not
yet feature-oriented, it has no reusable customizable toast components, and
selective service retries and graceful degradation are not fully implemented.
Some existing screens contain English text; user-facing text must be in general
Spanish as specified in [AGENTS.md](../../AGENTS.md).

## Required skills

For frontend development, agents must use these skills:

- `frontend-design`
- `vercel-composition-patterns`
- `vercel-react-best-practices`
- `vercel-react-view-transitions`

## Feature-oriented architecture

- Apply screaming architecture: organize new code around business features
  and workflows so the domain is apparent from the directory structure.
  Keep feature-specific components, hooks, services, and tests together.
- Place genuinely shared UI, utilities, and infrastructure in shared modules.
  Avoid moving unrelated existing code solely to match a directory template.
- Build reusable, composable components with clear typed interfaces. Keep
  feature-specific behavior close to its feature rather than adding unrelated
  options to shared components.

## External services and resilience

- Access external services through an Axios-based service layer, not directly
  from UI components. Centralize shared configuration and map responses and
  errors into useful typed results; use TanStack Query for server state where
  appropriate.
- Provide bounded retry with backoff for transient failures when an operation
  is safe to retry. Do not automatically retry validation or authentication
  errors, or non-idempotent mutations unless duplicate execution is prevented.
  Avoid multiplying retries across Axios and TanStack Query.
- Degrade gracefully when a service is unavailable: preserve usable UI and
  safe existing data where possible, show an actionable error or unavailable
  state, and allow the user to retry. Never present a fallback as a successful
  operation or silently swallow errors.

## Notifications and verification

- Provide reusable, customizable toast components for success and failure
  feedback. Ensure messages are accessible, meaningful, and dismissible when
  appropriate; do not rely on a toast as the only indication of a persistent
  error or a required action.
- Add focused tests for changed behavior, including retry and failure states
  where applicable. Run frontend tests through Docker Compose as described in
  [AGENTS.md](../../AGENTS.md).
