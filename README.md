# hh-andromeda

A minimal Telegram bot built with [GramIO](https://gramio.dev/) and [Hono](https://hono.dev/), deployed on Vercel.

## Behavior

- `/start` — responds with `<ok />`
- `/status` — shows current credits, daily credit limit, and weekly credit limit

## Environment Variables

- `TELEGRAM_TOKEN` — Telegram Bot API token from [@BotFather](https://t.me/BotFather)
- `CREDITS_BALANCE` *(optional, default `0`)* — current plan credit balance
- `DAILY_CREDIT_LIMIT` *(optional, default `0`)* — daily credit limit
- `WEEKLY_CREDIT_LIMIT` *(optional, default `0`)* — weekly credit limit

## Endpoints

- `GET /` and `GET /api/webhook` — health check
- `POST /api/webhook` — Telegram webhook endpoint (powered by `webhookHandler(bot, "hono", { shouldWait: true })`)

## Set Webhook

```bash
curl -X POST "https://api.telegram.org/bot<TELEGRAM_TOKEN>/setWebhook" \
  -H "Content-Type: application/json" \
  -d '{"url":"https://<YOUR_VERCEL_DOMAIN>/api/webhook"}'
```
