# Backend development guidelines

Follow these guidelines for backend changes. They adapt the
[FastAPI best-practices guide](https://dev.to/devasservice/fastapi-best-practices-a-condensed-guide-with-examples-3pa5)
to DanceHub CRM. See [backend_architecture.md](backend_architecture.md) for the
project layout and responsibilities.

## API design and structure

- Version API routes under `/api/v1`. Introduce a new version for breaking
  contract changes; preserve existing clients and document any migration.
- Keep routers focused on HTTP concerns and delegate business rules to
  services. Keep schemas, persistence models, configuration, and database
  lifecycle concerns in their respective modules.
- Use typed request and response schemas to validate inputs and control
  serialization. Do not expose passwords, secrets, or internal model fields.
- Use appropriate HTTP methods and status codes, and keep OpenAPI documentation
  accurate for each endpoint.

## Database models

- For one-to-many (or X belongs to Y) relationships, place the foreign key on the dependent model.
  For example, a book belongs to an author through its `author_id` column; an
  author can have many books.

## Reliability and security

- Handle expected errors explicitly with appropriate status codes and useful,
  safe messages. Do not hide failures or expose internal details to clients.
- Use FastAPI dependencies and centralized handlers or middleware for shared
  concerns where appropriate. Log useful diagnostic information without
  credentials, tokens, or sensitive request data.
- Configure CORS with explicit trusted origins and only the methods,
  headers, and credentials needed by the frontend.
- Never hardcode credentials, settings, or configuration values. Load them
  from external configuration such as environment variables, and keep secrets
  out of source control. Preserve operator-only registration and existing
  authentication boundaries.
- Use asynchronous operations only with compatible non-blocking dependencies;
  do not block the event loop with synchronous I/O.
- Preserve the separate liveness and database readiness behavior, including
  explicit service-unavailable responses while the database is unavailable.
  Apply schema changes through migrations.

## Verification and deployment

- Add focused tests for changed behavior, validation, authorization, and error
  paths as applicable. Run backend tests through Docker Compose as described in
  [AGENTS.md](../../AGENTS.md).
- Use development reload and debugging only in development. For deployment,
  use an ASGI-capable server, secure configuration, and appropriate process
  management and TLS termination. Add caching or scaling only when needed.
