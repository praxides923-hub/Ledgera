# Ledgera AI Gateway (Phase 1)

This is the secure server-side starting point for Ledgera's AI Eyes / Brain / Hands architecture.

## What this phase does
- Provides a health endpoint at `GET /health`.
- Accepts instructions at `POST /v1/command`.
- Validates a Supabase access token before processing a command.
- Sends the instruction to an AI model from the server, keeping the model key off the public website.
- Returns a structured task plan and identifies missing integrations / approval needs.

## What it does NOT do yet
- It does not execute actions in Canva, Google Drive, spreadsheets, email, or other websites.
- It does not read customer files yet.
- It does not provide customer sign-in UI or database-backed task history.
- It must not be described as a fully autonomous agent until the execution connectors are implemented and tested.

## Deploy target
Cloudflare Workers is a suitable low-cost serverless host for this JavaScript gateway. Create a Worker and deploy `worker.js` as its entry file.

## Required configuration
Set these as Worker secrets (not in this repository):
- `SUPABASE_URL`
- `SUPABASE_ANON_KEY`
- `OPENAI_API_KEY`

Set these as Worker variables:
- `ALLOWED_ORIGIN` = `https://praxides923-hub.github.io`
- `OPENAI_MODEL` = a model available to the connected API account (optional; default is `gpt-4o-mini`)

## API
### Health
`GET /health`

### Plan a command
`POST /v1/command`
Headers:
- `Authorization: Bearer <Supabase access token>`
- `Content-Type: application/json`

Body:
```json
{ "prompt": "Create a promotional poster for my hardware shop." }
```

The endpoint returns a task ID, structured plan, status and any missing connections. It does not execute the plan.

## Next implementation phases
1. Connect Supabase project, authentication and per-user data isolation (RLS).
2. Add the Ledgera command-centre UI and authenticated API client.
3. Add read-only Eyes connectors (uploaded files, spreadsheets, design previews).
4. Add narrow Hands tools with explicit schemas, per-user authorization, audit logs, and approval gates.
5. Add task status/history, retries, rollback where the underlying service supports it, and quality checks.

Never put provider keys or service-role keys in frontend JavaScript or GitHub Pages.

## Automated tests
Run the backend tests locally with Node.js 20 or newer:

```sh
npm test
```

GitHub Actions runs these tests automatically when backend files change. The tests use mocked authentication and AI-provider responses; they do not contact real customer accounts or prove a live deployment.

## Deploy the Worker (owner action still required)
1. Create or sign in to a Cloudflare account and install Wrangler locally.
2. From this `backend/` directory, run `npx wrangler login` and then `npx wrangler deploy`.
3. Add the required Worker secrets using `npx wrangler secret put SUPABASE_URL`, `SUPABASE_ANON_KEY`, and `OPENAI_API_KEY`. Enter each value only in the secure Wrangler prompt, never in GitHub files or chat.
4. Set the Worker variable `ALLOWED_ORIGIN` to `https://praxides923-hub.github.io` in the Cloudflare dashboard (or Wrangler configuration).
5. Visit the deployed `/health` URL. A successful health response confirms the gateway is reachable, not that sign-in or AI planning is fully configured.

Do not deploy until a Supabase project exists and its authentication settings are configured. The current gateway remains planning-only; it does not execute external actions.
