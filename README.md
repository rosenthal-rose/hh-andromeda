# hh-andromeda

A minimal Telegram bot built with [GramIO](https://gramio.dev/) and [Hono](https://hono.dev/), deployed on Vercel.

## Behavior

- `/start` — checks Supabase for an active session; suggests `/login` if none exists, or confirms the active session
- `/login` — creates or updates the user in Supabase `public.users` and creates (or refreshes) an active session in `public.sessions`
- `/status` — reads the user's credits balance, daily credit limit, weekly credit limit, and session status from Supabase

## Environment Variables

- `TELEGRAM_TOKEN` — Telegram Bot API token from [@BotFather](https://t.me/BotFather)
- `SUPABASE_URL` — Supabase project URL for the `andromeda` database
- `SUPABASE_SERVICE_ROLE_KEY` — Supabase server-side service role key (or `SUPABASE_SECRET_KEY`). Never expose this in client-side code.

## Endpoints

- `GET /` and `GET /api/webhook` — health check
- `POST /api/webhook` — Telegram webhook endpoint (powered by `webhookHandler(bot, "hono", { shouldWait: true })`)

## Set Webhook

```bash
curl -X POST "https://api.telegram.org/bot<TELEGRAM_TOKEN>/setWebhook" \
  -H "Content-Type: application/json" \
  -d '{"url":"https://<YOUR_VERCEL_DOMAIN>/api/webhook"}'
```
