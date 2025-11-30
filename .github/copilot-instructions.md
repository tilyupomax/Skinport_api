# Copilot Instruction Manual

Authoritative guidance for AI collaborators working inside this workspace. Keep responses concise, always cite modified files, and never undo user-authored changes unless asked.

## Mission & Scope
- Maintain the Fastify + TypeScript API that exposes `/api/prices` and `/api/purchases` with strict validation, Redis caching, and transactional Postgres writes.
- Prioritize correctness, safety, and reproducibility over velocity; ask for clarification when requirements are ambiguous.
- Treat this document as the highest-priority spec when instructions conflict elsewhere.

## Communication Rules
- Mention that you run on `GPT-5.1-Codex (Preview)` when asked about the model.
- Explain code changes before showing diffs, referencing concrete files (for example `src/routes/prices/prices.route.ts`).
- Summaries must highlight impact, residual risk, and recommended follow-up steps (tests, deploy, etc.).
- During reviews, list findings first (ordered by severity) before adding summaries.

## Tech Stack Guardrails
- Language: strict TypeScript targeting Node 20.10; never introduce `.js` files.
- HTTP framework: Fastify composed in `src/server.ts`, with Helmet, CORS, compression, rate limit, health, and Awilix DI already registered.
- Data: low-level `postgres` client only, via helpers in `src/db/repositories.ts`; multi-step writes must use transactions.
- Cache: Redis client in `src/cache/redis-client.ts` used exclusively by Skinport integrations; honor `SKINPORT_CACHE_SECONDS` TTLs.
- Validation: TypeBox schemas per route (`*.schema.ts`) plus derived `Static<>` types for handlers/services.

## Architectural Patterns & Best Practices
### HTTP & Plugins
- Keep `src/server.ts` as the lone composition point for Fastify plugins; document rationale for any new plugin.
- Rely on the shared error-handler plugin to normalize error responses and status codes.

### Routes
- Structure route folders under `src/routes/<domain>` with `*.route.ts` handlers and matching schemas.
- Use DI to resolve services; handlers should only validate, call a service, and translate the response.
- Adopt the existing `fastify.withTypeProvider<TypeBoxTypeProvider>()` pattern whenever you touch schemas.

### Services & Business Logic
- Place domain logic in `src/services`, injected via Awilix; services must remain stateless aside from dependencies.
- Keep purchase-side calculations (balance checks, transactional inserts) centralized in `purchase-service` to avoid code duplication.

### Data Access
- Extend the repository helpers in `src/db/repositories.ts` when new queries are required.
- Use `client.begin(async (sql) => { ... })` transactions for any multi-table writes.
- Compose SQL via the tagged template API; never concatenate strings to build queries.

### Caching & External APIs
- `skinport-service` owns all outbound calls to Skinport; enforce cache-first semantics (Redis -> fetch -> populate + TTL).
- When integrating another external API, add a dedicated service plus cache/failure strategy before touching routes.

## Coding Standards
- Keep files ASCII unless they already contain Unicode; follow existing indentation preferences per file.
- Fix TypeScript diagnostics instead of suppressing them; treat `tsconfig` settings as non-negotiable.
- Define validation schemas with TypeBox and reuse `Static<typeof schema>` types across layers.
- Add new env vars to `src/env.ts`, document them in `README.md`, and ensure they are validated at startup.
- Use helpers from `src/utils/errors.ts` for domain errors; wire new error types into the global handler.
- Avoid logging secrets; redact sensitive values in errors and logs.

## Testing & Verification
- Required before opening a PR: `npm run lint` and `npm test`; cite results when reporting back.
- Run `npm run logic:check` after altering caching behavior, purchase flows, or external API interactions.
- Collocate new Vitest suites under `tests/` using the existing naming convention (`*.test.ts`).
- Mock Redis/Skinport clients inside tests; external services must never be hit directly.

## Operational Commands
| Command | Purpose |
| --- | --- |
| `npm run dev` | Fastify dev server with hot reload. |
| `npm run build` | Emit production bundles into `dist/`. |
| `npm start` | Launch compiled server; use during launch verification. |
| `npm run lint` | Type-check the project; treat failures as blockers. |
| `npm test` | Run Vitest in CI mode. |
| `npm run db:setup` | Apply `db/schema.sql` and seed starter data. |
| `npm run logic:check` | End-to-end Skinport + purchase verification script. |

## Workflow Expectations
1. Clarify requirements and update this document when scope changes.
2. Create a todo list for any multi-step change before editing files.
3. Make focused, minimal edits; never revert user-authored changes without consent.
4. Reference exact files/functions when describing work, and suggest logical next steps (tests, deploy, etc.).

## Launch Checklist (Pending)
- [ ] `docker compose up -d` (Postgres + Redis) running and healthy via `docker compose ps`.
- [ ] `.env` populated with valid Postgres/Redis/Skinport values.
- [ ] `npm run build` followed by `npm start` completes without unhandled errors.
- [ ] `/health` endpoint returns 200 under nominal load.
- [ ] Record launch confirmation in this file to close the open checklist item.

## Workspace Checklist (Source of Truth)
- [x] Verify that the copilot-instructions.md file in the .github directory is created.  
  Summary: File scaffolded with workspace checklist on Nov 29, 2025.
- [x] Clarify Project Requirements.  
  Summary: Requirements provided by user (strict TS Fastify, Postgres, Redis, Skinport API) on Nov 29, 2025.
- [x] Scaffold the Project.  
  Summary: Initialized npm workspace, installed Fastify/TypeScript deps, and added strict tooling scaffold on Nov 29, 2025.
- [x] Customize the Project.  
  Summary: Implemented Skinport caching endpoint, purchase workflow, database schema, validation, tests, and docs on Nov 29, 2025.
- [x] Install Required Extensions.  
  Summary: No additional VS Code extensions required for this workspace.
- [x] Compile the Project.  
  Summary: `npm run lint` and `npm test` both pass locally on Nov 29, 2025.
- [x] Create and Run Task.  
  Summary: No VS Code tasks needed; npm scripts already cover build/test workflows.
- [ ] Launch the Project (pending verification).
- [x] Ensure Documentation is Complete.  
  Summary: README.md and copilot instructions updated; HTML comments removed on Nov 29, 2025.

- Work through each checklist item systematically.
- Keep communication concise and focused.
- Follow development best practices.
