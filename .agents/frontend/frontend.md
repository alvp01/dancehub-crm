# Frontend development guidelines

Follow these guidelines for frontend changes alongside [AGENTS.md](../../AGENTS.md).

## Approved baseline

The shared frontend stack is React, TypeScript, Vite, Axios, TanStack Query,
and Zustand. The current application uses an Axios service and TanStack Query,
and retries a request after refreshing an expired session. Some errors are
shown inline.

The practices below are development targets, not a claim that the existing
frontend fully implements them. In particular, selective service retries and
graceful degradation are not fully implemented. Some existing screens are not
yet multilingual; new user-facing text must support English and general
Spanish as specified in [AGENTS.md](../../AGENTS.md).

## Required skills

For frontend development, agents must use these skills:

- `frontend-design`
- `vercel-composition-patterns`
- `vercel-react-best-practices`
- `vercel-react-view-transitions`

## Design system

- Use Material UI as the shared design system and the application theme for
  consistent branding and semantic colors.
- Support `success`, `alert`, `info`, and `warning` color schemes for
  notifications. Map `alert` to Material UI's `error` palette.

## Feature-oriented architecture

- Apply screaming architecture: organize new code around business features
  and workflows so the domain is apparent from the directory structure.
  Use descriptive folders under `frontend/src/` and keep each feature's
  components, hooks, services, and tests together instead of growing a flat
  source root.
- Use `frontend/src/api/` for Axios client configuration, external-service
  integrations, and related API services and types.
- Use `frontend/src/components/` for reusable components shared across
  application features. Keep feature-specific components with their feature.
- Use `frontend/src/auth/` for sign-in and authentication UI, including
  sign-up UI only where that flow is explicitly in product scope. Academy
  registration remains operator-only unless a task explicitly changes that
  requirement.
- Use `frontend/src/hooks/` for custom hooks shared across features; keep
  feature-specific hooks with the feature that owns them.
- Add other descriptive folders for distinct features and responsibilities
  as the application grows; do not create empty folders or move unrelated
  code just to match a template.
- If unsure about a folder's naming convention or where a new feature file
  belongs, ask the user for clarification before creating or moving files.
- Place genuinely shared UI, utilities, and infrastructure in shared modules.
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

## User-facing text

- When adding frontend functionality, put user-facing text in the centralized
  language map at `frontend/src/utils/i18n/translations.ts`, grouped by
  language and feature. Reuse existing entries where appropriate.
- Maintain English and general Spanish entries for user-facing text.

## Notifications and verification

- Provide reusable, customizable toast components using the shared notification
  color schemes. Ensure messages are accessible, meaningful, and dismissible
  when appropriate; do not rely on a toast as the only indication of a
  persistent error or a required action.
- Add focused tests for changed behavior, including retry and failure states
  where applicable. Run frontend tests through Docker Compose as described in
  [AGENTS.md](../../AGENTS.md).
