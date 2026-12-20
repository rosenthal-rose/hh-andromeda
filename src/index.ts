import { timingSafeEqual } from "node:crypto";
import { Hono } from "hono";
import { webhookHandler } from "gramio";
import { getInitializedBot } from "./bot.js";

const app = new Hono();

app.get("/", (c) => c.json({ ok: true, message: "hh-andromeda GramIO + Hono Telegram bot is running" }));
app.get("/api/webhook", (c) => c.json({ ok: true, message: "GramIO Telegram bot webhook is running" }));

app.post("/api/webhook", async (c) => {
  const expected = process.env.TELEGRAM_WEBHOOK_SECRET;
  const received = c.req.header("x-telegram-bot-api-secret-token");
  if (!expected || !received) return c.json({ ok: false, error: "Unauthorized" }, 401);

  const expectedBuffer = Buffer.from(expected);
  const receivedBuffer = Buffer.from(received);
  if (expectedBuffer.length !== receivedBuffer.length || !timingSafeEqual(expectedBuffer, receivedBuffer)) {
    return c.json({ ok: false, error: "Unauthorized" }, 401);
  }

  const bot = await getInitializedBot();
  const handle = webhookHandler(bot, "hono", { shouldWait: true });
  return handle(c);
});

// Authenticated one-time setup endpoint. The webhook secret is also the setup credential.
app.post("/api/admin/set-webhook", async (c) => {
  const expected = process.env.TELEGRAM_WEBHOOK_SECRET;
  const received = c.req.header("x-telegram-bot-api-secret-token");
  const token = process.env.TELEGRAM_TOKEN;

  if (!expected || !received || !token) {
    return c.json({ ok: false, error: "Webhook setup is not configured" }, 503);
  }

  const expectedBuffer = Buffer.from(expected);
  const receivedBuffer = Buffer.from(received);
  if (expectedBuffer.length !== receivedBuffer.length || !timingSafeEqual(expectedBuffer, receivedBuffer)) {
    return c.json({ ok: false, error: "Unauthorized" }, 401);
  }

  const webhookUrl = new URL("/api/webhook", c.req.url).toString();
  const telegramResponse = await fetch(`https://api.telegram.org/bot${token}/setWebhook`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ url: webhookUrl, secret_token: expected }),
  });

  const result = await telegramResponse.json() as { ok?: boolean; description?: string };
  if (!telegramResponse.ok || !result.ok) {
    console.error("Telegram setWebhook failed", {
      status: telegramResponse.status,
      description: result.description,
    });
    return c.json({ ok: false, error: "Telegram rejected webhook configuration" }, 502);
  }

  return c.json({ ok: true, webhookUrl });
});

app.onError((error, c) => {
  console.error("Unhandled request error", error);
  return c.json({ ok: false, error: "Internal server error" }, 500);
});

export default app;
