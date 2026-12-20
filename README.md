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
