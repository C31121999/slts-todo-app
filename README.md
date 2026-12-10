# Up Next — To-Do Task Manager

SLTS Software Developer take-home assessment: a small To-Do app with a **Laravel** REST API, a **MySQL** database and a **React + TypeScript (Vite)** single-page app. The whole stack can be started with one Docker command.

```
MySQL  →  Laravel API (:8000)  →  React SPA (:3000, nginx proxies /api to Laravel)
```

## Features

- Create a task (title + description).
- Only the **5 most recent incomplete tasks** are shown, newest first.
- Edit the title and description of any task.
- **Done** marks a task completed and removes it from the list (the next older task then takes its place).
- **Delete** removes a task permanently (with an inline confirmation step).

---

## Quick start (Docker — recommended)

**Prerequisites:** Docker with the Compose plugin, on Linux.

```bash
docker compose up --build
```

| What     | URL                              |
|----------|----------------------------------|
| App      | http://localhost:3000            |
| API      | http://localhost:8000/api/tasks  |

The backend container waits for MySQL, runs the migrations automatically, then starts. Stop with `Ctrl+C`; `docker compose down -v` also deletes the database volume.

Optional sample data: `docker compose exec backend php artisan db:seed`

### Run the tests in Docker

```bash
./scripts/test-all.sh                 # backend (PHPUnit) + frontend (Vitest)

# or individually
docker compose run --rm --no-deps backend php artisan test
docker compose --profile test run --rm frontend-tests

# end-to-end (Playwright, needs Node 20+ on the host; starts the stack itself)
./scripts/test-e2e.sh
```

---

## Running locally without Docker

**Prerequisites:** PHP 8.2+ (extensions: `pdo_mysql`, `pdo_sqlite` (tests), `mbstring`, `xml`, `tokenizer`, `ctype`, `fileinfo`, `openssl`, `zip`), Composer 2, Node 20+ and npm, and a running MySQL 8 / MariaDB (PostgreSQL also works: set `DB_CONNECTION=pgsql`).

### 1. Database

```sql
CREATE DATABASE todo CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER 'todo'@'%' IDENTIFIED BY 'secret';
GRANT ALL ON todo.* TO 'todo'@'%';
```

### 2. Backend

```bash
cd backend
composer install
cp .env.example .env          # Windows PowerShell: copy .env.example .env
                              # adjust DB_* if needed (e.g. XAMPP: DB_USERNAME=root, empty DB_PASSWORD)
php artisan key:generate
php artisan migrate
php artisan serve             # http://localhost:8000
```

Run the backend tests with `php artisan test` (or `vendor/bin/phpunit`).

### 3. Frontend (needs a build step)

```bash
cd frontend
npm install
npm run dev                   # http://localhost:5173 — proxies /api to http://localhost:8000
```

Production build (TypeScript type-check + Vite bundle → `frontend/dist/`):

```bash
npm run build
```

To point the dev proxy at a different backend: `VITE_PROXY_TARGET=http://host:port npm run dev`.

---

## Tests

| Suite | Command | Tooling |
|-------|---------|---------|
| Backend unit + integration | `cd backend && php artisan test` | PHPUnit 11, in-memory SQLite (never touches your MySQL) |
| Frontend unit + component + integration | `cd frontend && npm test` | Vitest, React Testing Library |
| End-to-end (bonus) | `cd e2e && npm ci && npx playwright install chromium && npx playwright test` (stack must be running on :3000) | Playwright |

Coverage: `cd frontend && npm run test:coverage`, `cd backend && php artisan test --coverage` (needs Xdebug/PCOV).

---

## API

Base path `/api`. JSON in and out; API-resource responses are wrapped as `{ "data": ... }`.

| Method | Path                        | Description                                         | Success |
|--------|-----------------------------|-----------------------------------------------------|---------|
| GET    | `/api/tasks`                | 5 most recent incomplete tasks, newest first        | 200     |
| POST   | `/api/tasks`                | Create (`title` ≤255, `description` ≤2000, both required) | 201 |
| GET    | `/api/tasks/{id}`           | Fetch one task                                      | 200     |
| PUT/PATCH | `/api/tasks/{id}`        | Edit title and description                          | 200     |
| PATCH  | `/api/tasks/{id}/complete`  | Mark as done (idempotent)                           | 200     |
| DELETE | `/api/tasks/{id}`           | Permanently delete                                  | 204     |
| GET    | `/api/health`               | Liveness check                                      | 200     |

Errors are always JSON: `422 { message, errors: { field: [..] } }` for validation, `404 { message }` for unknown ids.

---

## Design notes

**Backend — layered, depends on abstractions**

```
Route → FormRequest (validation) → Controller (thin, HTTP only)
      → TaskService (business rules, e.g. the "5 most recent" limit)
      → TaskRepositoryInterface ← EloquentTaskRepository (persistence)
      → Task model → `task` table          Response shaping: TaskResource
```

- **SRP / DIP:** controllers only translate HTTP; the service holds the rules and depends on `TaskRepositoryInterface`, bound to the Eloquent implementation in `AppServiceProvider`. The service is unit-tested with a mocked repository.
- **Database (`task` table):** `id`, `title varchar(255)`, `description text`, `is_completed boolean default 0`, `completed_at timestamp null`, `created_at`, `updated_at`. A composite index on `(is_completed, created_at)` serves the only hot query (`WHERE is_completed = 0 ORDER BY created_at DESC, id DESC LIMIT 5`). Completion is a flag, not a delete, so history is preserved while hidden from the UI.
- **Order tie-break:** `id DESC` after `created_at DESC`, so tasks created in the same second order deterministically.
- **Update safety:** only `title`/`description` are mass-assignable and validated, so a client cannot flip `is_completed` through the edit