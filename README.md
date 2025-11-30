# DataLuna Fastify Service

Fastify + TypeScript service that exposes:

1. `/api/prices` – lists Skinport items with both tradable and non-tradable minimum prices cached in Redis.
2. `/api/purchases` – completes a purchase for a product stored in Postgres, updates the user balance, and records the purchase.

The project uses strict TypeScript, native validation, runtime schema enforcement with TypeBox, and the low-level `postgres` client.

## Quick Start

```powershell
cp .env.example .env   # or copy manually on Windows
docker compose up -d   # brings up postgres + redis as defined in docker-compose.yml
npm install
npm run db:setup
npm run dev
```

The default `PORT` is `3000`. Once `npm run dev` logs "server listening", hit `http://localhost:3000/health` to confirm Postgres, Redis, and Node resource metrics are healthy before exercising the API routes.

## Prerequisites

- Node.js 20.10+
- Postgres 14+
- Redis 6+

## Environment Variables

Copy `.env.example` to `.env` and adjust the values as needed.

| Variable | Description |
| --- | --- |
| `PORT` | HTTP port (default `3000`). |
| `DATABASE_URL` | Postgres connection string. |
| `REDIS_URL` | Redis connection string for caching Skinport responses. |
| `SKINPORT_API_URL` | Base URL for the Skinport items endpoint. |
| `SKINPORT_APP_ID` | Skinport app id (default `730`). |
| `SKINPORT_CURRENCY` | Currency code (default `EUR`). |
| `SKINPORT_CACHE_SECONDS` | Redis TTL for cached market data. |
| `CORS_ORIGINS` | Comma-delimited origins for CORS (use `*` to allow all). |
| `RATE_LIMIT_MAX` | Maximum requests per IP during the configured window. |
| `RATE_LIMIT_TIME_WINDOW_MS` | Rate-limit window in milliseconds. |
| `RATE_LIMIT_ALLOW_LIST` | Comma-delimited IPs that bypass the limiter. |
| `HEALTHCHECK_ROUTE` | URL mounted by `@fastify/under-pressure` (default `/health`). |
| `HEALTHCHECK_MAX_EVENT_LOOP_DELAY_MS` | Event loop delay threshold before the health check fails. |
| `HEALTHCHECK_MAX_HEAP_USED_BYTES` | Heap threshold enforced by the health plugin. |
| `HEALTHCHECK_MAX_RSS_BYTES` | RSS memory threshold enforced by the health plugin. |

## Running Postgres & Redis Locally

The repo ships with a `docker-compose.yml` that launches Postgres 14 and Redis 7 with persistent named volumes and health checks:

```powershell
docker compose up -d postgres redis
docker compose ps
```

If you already have local instances, skip Docker and point `DATABASE_URL` / `REDIS_URL` to them. The database bootstrap script (`npm run db:setup`) is idempotent, so it can be rerun whenever you need to reset seed data.

## Install & Database Setup

```powershell
npm install
npm run db:setup
```

The setup script runs the SQL statements in `db/schema.sql`, creating `users`, `products`, and `purchases` tables with starter data.

## Development

```powershell
npm run dev
```

The server starts with live reload via `tsx`, automatically connects to Redis/Postgres, and listens on the configured port.

## Build & Start

```powershell
npm run build
npm start
```

Pair `npm run build` with `npm start` for production-like launches (e.g., inside Docker or a PM2/systemd unit). The compiled artifacts live under `dist/` and expect the same environment variables as development.

## Tests

```powershell
npm test
```

Vitest covers the purchase workflow and the Skinport caching service with unit tests and mocks to avoid hitting external systems.

## NPM Scripts Cheat Sheet

| Script | Purpose |
| --- | --- |
| `npm run dev` | Fastify server with live reload plus DI/plugins enabled. |
| `npm run build` | Emits production-ready JS into `dist/`. |
| `npm start` | Executes the compiled server. |
| `npm run lint` | Runs ESLint (Fastify + Node best practices) and a TypeScript project-wide type check. |
| `npm run lint:eslint` | Executes ESLint 9 with the flat config tuned for Fastify/Node patterns. |
| `npm run lint:types` | Performs a `tsc --noEmit` project type check. |
| `npm test` | Runs Vitest in CI-friendly mode. |
| `npm run test:watch` | Interactive Vitest watcher for local development. |
| `npm run db:setup` | Applies `db/schema.sql` and seeds starter data. |
| `npm run logic:check` | Executes the end-to-end sanity script that calls Skinport and performs a rollback-safe purchase. |

## Logic Verification Script

Run the production-safe validation script to exercise the live Skinport integration and purchase flow without relying on Vitest:

```powershell
npm run logic:check
```

The script flushes the Skinport cache, ensures cached reads are returned, performs a purchase with temporary records, and cleans up every artifact so it can be executed safely in production.

## Architecture Overview

- **HTTP layer** – `src/server.ts` wires Fastify with CORS, Helmet, compression, rate limiting, and the `@fastify/under-pressure` health probe.
- **Dependency injection** – `src/plugins/di.ts` registers services (Skinport, Redis cache, Postgres repositories) via Awilix to keep route handlers thin.
- **Routes** – `src/routes/prices` exposes the cached Skinport prices, while `src/routes/purchases` coordinates validation and purchase service calls.
- **Services** – `src/services/skinport-service.ts` handles remote fetch + caching; `src/services/purchase-service.ts` validates balances and persists purchases transactionally.
- **Data persistence** – `src/db/client.ts` wraps the `postgres` driver, and `src/db/repositories.ts` isolates SQL used by the services.
- **Utilities** – `src/utils/errors.ts` defines domain-specific errors, surfaced through the global `error-handler` plugin for consistent HTTP responses.

## API Reference

### `GET /api/prices`

Returns Skinport items with both tradable and non-tradable minimum prices. Results are cached in Redis for the configured TTL. Use the optional `refresh=true` query parameter to bypass the cache for a single request.

**Response 200**

```json
[
  {
    "name": "AK-47 | Redline",
    "currency": "EUR",
    "minPriceTradable": 12.3,
    "minPriceNonTradable": 11.1
  }
]
```

### `POST /api/purchases`

Creates a purchase for an existing user/product pair and returns the updated balance.

**Request Body**

```json
{
  "userId": 1,
  "productId": 2,
  "quantity": 1
}
```

**Responses**

- `201` – purchase confirmed, remaining balance returned.
- `400` – validation failure (non-positive quantity, etc.).
- `402` – insufficient balance.
- `404` – user or product not found.

```json
{
  "userId": 1,
  "productId": 2,
  "quantity": 1,
  "totalPrice": 19.95,
  "remainingBalance": 230.05,
  "productName": "Nebula Gloves"
}
```

## Database Schema

See `db/schema.sql` for the authoritative schema definition (required by the assignment) that creates `users`, `products`, and `purchases` tables with decimal prices.

## Redis Caching

Skinport responses are stored under a single Redis key with a configurable TTL. Set `SKINPORT_CACHE_SECONDS` to control staleness. Use the optional `forceRefresh` query param? (not implemented) -> Instead flush the cache manually with `redis-cli del skinport:min-prices` or restart the server.

## Health & Hardening

- `GET /health` (configurable via `HEALTHCHECK_ROUTE`) is provided by `@fastify/under-pressure` and fails when Postgres, Redis, or Node resource limits are unhealthy.
- `@fastify/helmet`, `@fastify/cors`, `@fastify/compress`, and `@fastify/rate-limit` are pre-configured to match production-ready Fastify templates.

## Operational Tips & Troubleshooting

- **Launching in production** – Build (`npm run build`), configure the environment, then run `npm start` behind your process manager of choice. Confirm `/health` before exposing the service.
- **Resetting data** – Stop traffic, run `npm run db:setup`, and (optionally) `redis-cli FLUSHALL` to clear cached Skinport data.
- **Skinport rate limits** – Keep `SKINPORT_CACHE_SECONDS` high enough to avoid repeated external calls; the cache is bypassed only when the key expires.
- **Common errors** – `ECONNREFUSED` typically means Postgres/Redis is not running (use `docker compose logs`). `FastifyError: FST_ERR_BUILD` usually points to a missing env var—double-check `.env` with `npm run lint` to surface type errors early.
