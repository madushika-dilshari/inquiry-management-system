![CI](https://github.com/madushika-dilshari/inquiry-management-system/actions/workflows/ci.yml/badge.svg)

# Customer Inquiry Management System

A small full-stack app for tracking customer inquiries. A staff member signs in, records an inquiry, finds it later and moves it through its lifecycle (**New → In Progress → Resolved**).

**Stack:** React (Vite) · Node.js + Express · PostgreSQL · Docker / Docker Compose

See [DECISIONS.md](./DECISIONS.md) for assumptions, design choices and trade-offs.

---

## Prerequisites

- **Docker Desktop** (make sure it is open and the engine is running)
- **Node.js 18+** and npm (only needed if you run the app without Docker, or run the tests)

## Option A: Run everything with Docker (one command)

This starts PostgreSQL, the Express API and the React app (served by Nginx).

```bash
git clone https://github.com/madushika-dilshari/inquiry-management-system.git
cd inquiry-management-system

cp .env.example .env        # Windows (PowerShell/cmd): copy .env.example .env
# open .env and set JWT_SECRET to a long random value (e.g. openssl rand -hex 32)

docker compose up -d --build
docker compose exec backend npm run seed     # creates test accounts and sample inquiries
```

Open **http://localhost:8080** and sign in with a test account (see below).

| Service  | URL / port                  |
|----------|-----------------------------|
| Web app  | http://localhost:8080       |
| API      | http://localhost:4000/api/health |
| Database | localhost:5433              |

How it fits together: the browser talks only to Nginx. Nginx serves the built React files and forwards every `/api/...` request to the backend container, which talks to PostgreSQL over the Docker network. Because the app and the API share one origin, the httpOnly login cookie works without extra CORS setup.

Useful commands:

```bash
docker compose logs -f backend     # follow the API logs
docker compose down                # stop everything (data is kept)
docker compose down -v             # stop and DELETE the database data
```

> The tables are created from `backend/migrations/` the first time the database volume is created. The seed command is safe to run again.

## Option B: Run locally for development (database in Docker)

### 1. Clone and start the database

```bash
git clone https://github.com/madushika-dilshari/inquiry-management-system.git
cd inquiry-management-system
cp .env.example .env        # Windows (PowerShell/cmd): copy .env.example .env
docker compose up -d db
```

This starts only PostgreSQL on **port 5433** and creates the tables from `backend/migrations/` on first run.

### 2. Backend (API on http://localhost:4000)

```bash
cd backend
npm install
cp .env.example .env        # Windows (PowerShell/cmd): copy .env.example .env
npm run seed                # creates test accounts and sample inquiries
npm run dev
```

> If `npm run seed` fails right after `docker compose up`, wait ~10 seconds for the database to finish starting and run it again.

### 3. Frontend (app on http://localhost:5173)

In a second terminal:

```bash
cd frontend
npm install
npm run dev
```

Open **http://localhost:5173** and sign in with a test account.

## Test accounts

| Role  | Email                | Password  | Can see                                  |
|-------|----------------------|-----------|------------------------------------------|
| Admin | admin@example.com    | Admin@123 | All inquiries                            |
| Staff | staff1@example.com   | Staff@123 | Inquiries they created or are assigned to |
| Staff | staff2@example.com   | Staff@123 | Inquiries they created or are assigned to |

Seed data gives **staff1** two inquiries and **staff2** one, so the access rule can be checked by signing in as each user.

## Running tests

Backend (needs the database running and seeded, see Option B):

```bash
cd backend
npm test
```

Frontend (no backend needed, the API is mocked):

```bash
cd frontend
npm test
```

`backend/api.http` contains manual API requests (VS Code REST Client extension) covering validation, access, invalid transitions and stale updates.

## API overview

All inquiry endpoints require a signed-in user (JWT in an httpOnly cookie).

| Method | Endpoint                      | Description                                   |
|--------|-------------------------------|-----------------------------------------------|
| GET    | `/api/health`                 | API and database health check                 |
| POST   | `/api/auth/login`             | Sign in                                       |
| POST   | `/api/auth/logout`            | Sign out                                      |
| GET    | `/api/auth/me`                | Current user                                  |
| GET    | `/api/inquiries`              | List (`?status=NEW&search=text`)              |
| POST   | `/api/inquiries`              | Create                                        |
| GET    | `/api/inquiries/:id`          | Get one                                       |
| PATCH  | `/api/inquiries/:id/status`   | Change status (body: `{ status, version }`)   |

Errors always use the same shape:

```json
{ "error": { "code": "VALIDATION_ERROR", "message": "Some fields are invalid", "details": [] } }
```

## Project structure

```
docker-compose.yml   db + backend + frontend
.env.example         Variables for Docker Compose (copy to .env)
backend/
  Dockerfile       API image (Node.js)
  migrations/      SQL schema (run automatically by Docker on first start)
  seeds/           Test users and sample data
  src/
    routes/        URL → middleware → controller
    controllers/   Read the request, send the response
    services/      Business rules (access, status transitions, duplicates, locking)
    middleware/    Auth, validation, error handling
    validation/    Zod schemas
  tests/           Jest + Supertest
frontend/
  Dockerfile       Multi-stage build: Vite build, then Nginx
  nginx.conf       Serves the app and proxies /api to the backend
  src/
    api/           Fetch wrapper and API functions
    auth/          Auth context (current user)
    hooks/         Data-loading hooks
    pages/         Login, list, new inquiry, detail
    components/    Shared UI pieces
```

## Troubleshooting

| Problem | Fix |
|---|---|
| `JWT_SECRET` error when running `docker compose` | Create the `.env` file in the project root (`cp .env.example .env`) and set `JWT_SECRET`. |
| Sign in shows "Something went wrong" | The database or API isn't running. Run `docker compose ps` and check that `inquiry_db` and `inquiry_backend` are healthy. |
| `failed to connect to the docker API` | Open Docker Desktop and wait until the engine is running. |
| "The server is not responding" in the app | The backend isn't running. Check `docker compose logs backend` (Option A) or start `npm run dev` in `backend/` (Option B). |
| Port 8080, 4000 or 5433 already in use | Stop the other program, or change `FRONTEND_PORT` in `.env` (and the ports in `docker-compose.yml`). |
| Want a clean database | `docker compose down -v`, then `docker compose up -d` and run the seed again (**deletes all data**). |
| Changed the database password in `.env` and the API can't connect | The old password is stored in the database volume. Run `docker compose down -v` once, then start again. |