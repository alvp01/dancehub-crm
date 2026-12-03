# Backend architecture

The diagram below adapts the structure described in the
[FastAPI best-practices guide](https://dev.to/devasservice/fastapi-best-practices-a-condensed-guide-with-examples-3pa5)
to the existing DanceHub backend. It is an orientation, not a requirement to
reorganize unrelated code.

```text
backend/
|-- app/
|   |-- main.py            Application setup and router mounting
|   |-- start.py           Application startup
|   |-- routers/           Versioned HTTP endpoints
|   |-- services/          Business operations
|   |-- schemas/           Request and response validation
|   |-- models/            Persistence models
|   |-- db/                Database access and availability lifecycle
|   `-- core/              Configuration and security
|-- migrations/            Alembic schema changes
|-- tests/                 Backend tests
|-- requirements.txt       Python dependencies
`-- Dockerfile             Backend container
```

Requests enter versioned routers, which validate the HTTP contract and call
services. Services coordinate business rules and persistence; database modules
manage connections and availability. Keep response schemas separate from
database models so the API exposes only intended fields.
