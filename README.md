![CI](https://github.com/madushika-dilshari/inquiry-management-system/actions/workflows/ci.yml/badge.svg)

# Customer Inquiry Management System

A small full-stack app for tracking customer inquiries. A staff member signs in, records an inquiry, finds it later and moves it through its lifecycle (**New → In Progress → Resolved**).

**Stack:** React (Vite) · Node.js + Express · PostgreSQL · Docker / Docker Compose · Kubernetes · GitHub Actions

See [DECISIONS.md](./DECISIONS.md) for assumptions, design choices and trade-offs.

---

## Prerequisites

- **Docker Desktop** (make sure it is open and the engine is running)
- **Node.js 18+** and npm (only needed if you run the app without Docker, or run the tests)
- **kubectl** and a local Kubernetes cluster (only for Option C)

## Option A: Run everything with Docker Compose (one command)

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

## Option C: Run on Kubernetes (local cluster)

Runs the same app on a local Kubernetes cluster, using the images that CI publishes to GitHub Container Registry. The manifests are in [`k8s/`](./k8s).

| Piece | Kubernetes objects |
|---|---|
| PostgreSQL | Deployment (1 replica) + PersistentVolumeClaim + Service `postgres` |
| API | Deployment + Service `backend` (the Nginx config in the frontend image calls `http://backend:4000`) |
| Web app | Deployment + Service `frontend` |
| Passwords and JWT secret | Secret `inquiry-secrets`, created with a command and never stored in git |
| Database tables | ConfigMap `inquiry-migrations`, created from `backend/migrations/` |

**Prerequisites:** a local cluster (in Docker Desktop: **Settings → Kubernetes → Enable Kubernetes**, or minikube) and `kubectl`. Check it with `kubectl get nodes`, which should show a node in `Ready` state. Stop the Docker Compose stack first (`docker compose down`), because both use port 8080.

Run these from the project root:

```bash
# 1. Namespace
kubectl apply -f k8s/00-namespace.yaml

# 2. Secret (use your own password with letters and numbers only, and a long random JWT secret)
kubectl create secret generic inquiry-secrets -n inquiry --from-literal=POSTGRES_USER=inquiry_user --from-literal=POSTGRES_PASSWORD=CHOOSE_A_PASSWORD --from-literal=POSTGRES_DB=inquiry_db --from-literal=JWT_SECRET=PASTE_A_LONG_RANDOM_VALUE

# 3. Database tables (the SQL files become a ConfigMap that Postgres runs on first start)
kubectl create configmap inquiry-migrations -n inquiry --from-file=backend/migrations

# 4. Everything else
kubectl apply -f k8s/

# 5. Wait until all pods show Running and 1/1 Ready (Ctrl+C to stop watching)
kubectl get pods -n inquiry -w

# 6. Demo data
kubectl exec -n inquiry deploy/backend -- npm run seed

# 7. Open the app on http://localhost:8080 (keep this terminal open)
kubectl port-forward -n inquiry svc/frontend 8080:80
```

To make a random JWT secret on Windows PowerShell: `[guid]::NewGuid().ToString("N") + [guid]::NewGuid().ToString("N")`. On macOS, Linux or Git Bash: `openssl rand -hex 32`.

Useful commands:

```bash
kubectl get all -n inquiry                          # everything in the namespace
kubectl logs -n inquiry deploy/backend              # API logs
kubectl describe pod -n inquiry <pod-name>          # why a pod is not starting
kubectl rollout restart deploy/backend -n inquiry   # pull the latest image and restart
kubectl delete namespace inquiry                    # remove everything (the database data too)
```

## CI/CD

The workflow in `.github/workflows/ci.yml` runs on every pull request and on every push to `main`:

| Job | What it does |
|---|---|
| Backend tests | Starts a PostgreSQL service, applies the migrations, seeds the data and runs the Jest tests |
| Frontend lint, test and build | `npm run lint`, `npm test` and `npm run build` |
| Docker Compose smoke test | Builds and starts all three services with Docker Compose, then checks `/api/health` through Nginx |
| Validate Kubernetes manifests | Checks the files in `k8s/` against the Kubernetes schema with kubeconform |
| Publish images to GHCR | On `main` only, after the checks pass: pushes the backend and frontend images to GitHub Container Registry |

Published images:

```bash
docker pull ghcr.io/madushika-dilshari/inquiry-management-system-backend:latest
docker pull ghcr.io/madushika-dilshari/inquiry-management-system-frontend:latest
```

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
.github/workflows/ci.yml   CI/CD pipeline
docker-compose.yml         db + backend + frontend (builds the images)
docker-compose.prod.yml    same stack, using the published images
.env.example               Variables for Docker Compose (copy to .env)
k8s/                       Kubernetes manifests (namespace, PostgreSQL, API, web app)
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
| "The server is not responding" in the app | The backend isn't running. Check `docker compose logs backend` (Option A), start `npm run dev` in `backend/` (Option B) or check `kubectl get pods -n inquiry` (Option C). |
| Port 8080, 4000 or 5433 already in use | Stop the other program, or change `FRONTEND_PORT` in `.env` (and the ports in `docker-compose.yml`). |
| Want a clean database | `docker compose down -v`, then `docker compose up -d` and run the seed again (**deletes all data**). |
| Changed the database password in `.env` and the API can't connect | The old password is stored in the database volume. Run `docker compose down -v` once, then start again. |
| Kubernetes pod shows `ImagePullBackOff` | The GHCR packages must be **Public**, and the machine needs internet access to `ghcr.io`. |
| Kubernetes pod shows `CreateContainerConfigError` | The secret `inquiry-secrets` or the ConfigMap is missing. Re-run steps 2 and 3. |