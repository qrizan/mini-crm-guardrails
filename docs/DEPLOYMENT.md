# Deployment

No cloud deployment exists. This documents the local Docker Compose setup actually used during development.

## Topology

```mermaid
flowchart TB
    subgraph frontend network
        web["web\nnginx-unprivileged\n:8080"]
    end
    subgraph backend network
        api["api\nFastify\n:3000"]
        db["db\nmysql:8.4.11\n:3306"]
    end
    browser[Browser] -->|":8080"| web
    web -->|"/api/*"| api
    api --> db
    web -.->|"no route"| db
```

`web` sits only on `frontend`; `db` sits only on `backend`. `web` cannot reach `db` at the network layer, not just by convention.

## Services (`compose.yaml`)

| Service | Image / build         | Runs as                     | Networks              | Exposed on                  |
| ------- | --------------------- | --------------------------- | --------------------- | --------------------------- |
| `db`    | `mysql:8.4.11`        | mysql                       | `backend`             | `127.0.0.1:3306`            |
| `api`   | `apps/api/Dockerfile` | `node` (non-root)           | `backend`, `frontend` | not exposed (internal only) |
| `web`   | `apps/web/Dockerfile` | nginx (non-root end to end) | `frontend`            | `127.0.0.1:8080`            |

Neither Dockerfile runs a migration on startup. The schema must be migrated from the host before `api` serves real traffic.

## Environment variables (`.env`, from `.env.example`)

| Variable                                  | Notes                                                         |
| ----------------------------------------- | ------------------------------------------------------------- |
| `MYSQL_ROOT_PASSWORD`, `MYSQL_PASSWORD`   | -                                                             |
| `DATABASE_URL`, `DATABASE_URL_TEST`       | needs `allowPublicKeyRetrieval=true`, see `CLAUDE.md` gotchas |
| `SESSION_SECRET`                          | 32+ characters                                                |
| `SEED_ADMIN_EMAIL`, `SEED_ADMIN_PASSWORD` | used once, by `db:seed-admin`                                 |

`.env` is git-ignored; never commit it.

## Commands actually used

Local development: `db` containerized, `apps/api`/`apps/web` run directly. This is how every feature in `docs/changelog.md` was actually built and demoed.

```bash
cp .env.example .env            # edit with real values
docker compose up -d db
pnpm install
pnpm --filter @mini-crm/api db:generate
pnpm --filter @mini-crm/api db:migrate
pnpm --filter @mini-crm/api db:migrate:test
pnpm --filter @mini-crm/api db:seed-admin

pnpm dev                              # apps/api
pnpm --filter @mini-crm/web dev       # apps/web, separate terminal
```

Full containerized stack, added in `docs/specs/0015-docker-and-security.md` to prove the Dockerfiles work together. Not the day-to-day workflow:

```bash
cp .env.example .env
docker compose up -d db
pnpm install
pnpm --filter @mini-crm/api db:generate
pnpm --filter @mini-crm/api db:migrate
pnpm --filter @mini-crm/api db:seed-admin

docker compose up -d --build api web
# -> http://127.0.0.1:8080
```

## Known limitations

- Single host only: never designed for multiple nodes.
- MySQL's auth cache lives in the running `mysqld` process; any restart clears it, and the next connection needs `allowPublicKeyRetrieval=true` or it hangs.
- No TLS anywhere: nginx serves plain HTTP on `127.0.0.1:8080`.
- No automated migration on container startup (see Topology above).
