# hh-andromeda

A Telegram bot built with GramIO and Hono, deployed on Vercel.

## Commands

- `/start` checks the current session without extending its expiry.
- `/login` creates a session or refreshes its expiry to 30 days from the command.
- `/status` displays credits, limits, and session status without extending expiry.

Sessions expire 30 days after the most recent successful `/login`. Activity through `/start` or `/status` does not extend that deadline.

## Environment variables

- `TELEGRAM_TOKEN`: Telegram Bot API token.
- `TELEGRAM_WEBHOOK_SECRET`: secret configured with Telegram's `setWebhook` `secret_token` parameter. The webhook rejects requests when this value or the matching Telegram header is absent.
- `SUPABASE_URL`: Supabase project URL.
- `SUPABASE_SERVICE_ROLE_KEY`: server-side Supabase service-role key (or `SUPABASE_SECRET_KEY`). Never expose it client-side.

## Deployment

1. Apply the SQL migration in `supabase/migrations` to the target Supabase project.
2. Add `TELEGRAM_WEBHOOK_SECRET` to the Vercel Preview environment (and later Production) using a securely generated value.
3. Deploy Preview and verify the health endpoints, unauthorized webhook rejection, valid Telegram webhook delivery, and session behavior.
4. Configure Telegram's webhook with the same secret using the Bot API `setWebhook` `secret_token` parameter.
5. Promote to Production only after Preview validation. Do not commit real secrets.

The migration backfills null expirations from `logged_in_at`, deactivates expired sessions, restricts table access to `service_role`, and installs an atomic login RPC. Apply it only after reviewing it against the target database schema.

## Agent foundation (mock mode)

The Telegram bot now routes ordinary text messages through a deterministic mock orchestrator:

- **Accounts**: login and session questions.
- **Credits and billing**: credits, limits, and payment questions.
- **General**: everything else.

Use `/help` to see the commands. Log in with `/login` first; only users with an active session can send plain-text messages to the agent router. Existing `/start`, `/login`, and `/status` behavior remains connected to Supabase.

The mock router makes no model calls and needs no AI SDK or AI Gateway API key. It is deliberately deterministic: it demonstrates routing and response boundaries, not generative intelligence.

The `agent/` directory contains concise Eve-ready instructions for the orchestrator and its specialists. Agent access is guarded in application code by an active, unexpired Supabase session; prompt instructions are not used as the security boundary. This is the first architectural step, **not yet an active Eve runtime**. Eve's agent execution still needs a configured model provider; once credentials are available, the mock boundary can be replaced with Eve's runtime/client without changing the Telegram session commands.

To enable a future model-backed rollout, configure the provider credentials in Vercel environment variables. Do not commit API keys or paste them into chat.

## Development tooling

- `npm run typecheck`: TypeScript validation.
- `npm run lint` / `npm run lint:fix`: Oxlint.
- `npm run format` / `npm run format:check`: Oxfmt.

GramIO AI skills and framework references: [GramIO AI Skills](https://gramio.dev/guides/ai-skills). To install the project skill locally, run `npx skills add gramiojs/documentation/skills --skill gramio`.

## Agent access

All ordinary text messages are gated by the active Supabase session. Without a valid, unexpired login session, the bot responds with `Please log in first with /login.` The `/start`, `/login`, `/status`, and `/help` commands remain available without an agent session so users can establish or inspect access.
