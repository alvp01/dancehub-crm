# DanceHub CRM agent context

## Development guidelines

- For backend work, follow [backend.md](.agents/backend/backend.md) and its
  [architecture reference](.agents/backend/backend_architecture.md).
- For frontend work, follow [frontend.md](.agents/frontend/frontend.md).
- Use [Conventional Commits](https://www.conventionalcommits.org/) for commit
  messages, for example `docs: add development guidelines`.
- When creating Trello cards on the DanceHub board, prefix each title with the
  next board-wide number (for example, `#12`). Continue after the highest
  number already used, including archived cards, and never reuse a number.

## Language and frontend scope

- Communicate with the user in English.
- All user-facing text displayed in the frontend must be multilingual (general spanish and english); keep code in English.
- When refactoring the frontend, align existing components and organization with
  [.agents/frontend/frontend.md](.agents/frontend/frontend.md).

## Product

DanceHub CRM is a dance academy CRM. An academy can have multiple individual administrators.
For now, protected account creation is operated manually by the product operator. Registering an
academy creates the academy and its first administrator together.

Academy attributes:

- UUID v7 id
- Name unique case-insensitively
- Unique phone

Administrator attributes:

- Unique email
- Name
- Password of at least 12 characters with an uppercase letter, a digit, and one of `-`, `!`, `#`, `=`, or `?`

Sign-in uses email and password.

## Technology stack

- Frontend: React, TypeScript, Axios, Zustand, TanStack Query
- Backend: FastAPI
- Database: PostgreSQL
- Containers: Docker Compose with PostgreSQL 18 Alpine, Python 3.11, and Node 24
- Backend startup waits for database readiness and runs migrations/schema updates before serving

## WSL and Docker development

- Use the repository checkout in WSL for local development.
- Run the application, tests, builds, and dependency installation through Docker Compose from the
  WSL repository root. Do not install Python, Node.js, or project dependencies on the host.
- Start the application with `docker compose up --build`.
- Run backend tests with `docker compose run --build --no-deps --entrypoint python backend -m pytest -q`.
- Run frontend tests with `docker compose run --build --no-deps --entrypoint npm frontend test`.
- Stop the application with `docker compose down`.

## Registration scope

Academy registration is operator-only. Do not add public self-service registration or login unless
a task explicitly asks for it.
